import crypto from 'crypto';
import {
  BookingEmailStatus,
  getMeetingConfig,
  MeetingEmailBooking,
  sanitizeHttpUrl,
  sendBookingCancelledEmail,
  sendBookingConfirmedEmail,
  sendBookingCreatedEmails,
  sendBookingRejectedEmail,
} from '../src/lib/meetingMailer';

interface BookingRow {
  id: string;
  token: string;
  name: string;
  email: string;
  topic: string;
  slot_utc: string;
  duration_minutes: number;
  timezone: string;
  status: BookingEmailStatus;
  meeting_link: string | null;
  reject_reason: string | null;
  last_email_status: string | null;
  last_email_error: string | null;
  last_email_at: string | null;
  created_at: string;
  updated_at: string;
}

const BOOKING_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const BOOKING_RATE_LIMIT_MAX = 5;
const PIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const PIN_RATE_LIMIT_MAX_FAILURES = 5;
const ADMIN_SESSION_COOKIE = 'admin_booking_session';
const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_REGEX = /^[a-f0-9]{32,128}$/i;
const PIN_REGEX = /^[0-9]{4,12}$/;

const bookingIpHits = new Map<string, number[]>();
const pinFailHits = new Map<string, number[]>();
let d1SchemaReady = false;

function getD1Config() {
  const accountId = (process.env.CF_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const databaseId = (process.env.CF_D1_DATABASE_ID || process.env.CLOUDFLARE_D1_DATABASE_ID || '').trim();
  const apiToken = (process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || '').trim();
  if (!accountId || !databaseId || !apiToken) return null;
  return { accountId, databaseId, apiToken };
}

async function d1Query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const cfg = getD1Config();
  if (!cfg) {
    throw new Error('D1_NOT_CONFIGURED');
  }
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfg.accountId)}/d1/database/${encodeURIComponent(cfg.databaseId)}/query`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  });

  const payload = (await resp.json().catch(() => ({}))) as {
    success?: boolean;
    errors?: Array<{ message?: string }>;
    result?: Array<{ success?: boolean; results?: T[]; error?: string }>;
  };

  if (!resp.ok || !payload.success) {
    const errMsg =
      payload.errors?.map((e) => e.message).filter(Boolean).join('; ') ||
      payload.result?.[0]?.error ||
      `D1 HTTP ${resp.status}`;
    throw new Error(errMsg);
  }

  return Array.isArray(payload.result?.[0]?.results) ? payload.result[0].results : [];
}

async function d1QueryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await d1Query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

async function ensureD1Schema() {
  if (d1SchemaReady) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS meeting_bookings (
      id TEXT PRIMARY KEY,
      token TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      slot_utc TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled')),
      meeting_link TEXT DEFAULT '',
      reject_reason TEXT DEFAULT '',
      last_email_status TEXT DEFAULT 'pending',
      last_email_error TEXT DEFAULT '',
      last_email_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_meeting_active_slot
      ON meeting_bookings(slot_utc)
      WHERE status IN ('pending', 'confirmed')`,
    `CREATE INDEX IF NOT EXISTS idx_meeting_bookings_status_slot
      ON meeting_bookings(status, slot_utc)`,
    `CREATE TABLE IF NOT EXISTS admin_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
  ];

  for (const sql of statements) {
    await d1Query(sql);
  }
  d1SchemaReady = true;
}

function getClientIp(req: any): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function parseCookieValue(req: any, name: string): string {
  const header = req.headers?.cookie;
  if (typeof header !== 'string' || !header) return '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

function isSecureRequest(req: any): boolean {
  const proto = req.headers?.['x-forwarded-proto'];
  return typeof proto === 'string' && proto.split(',')[0].trim() === 'https';
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function getLocalParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hour: map.hour === '24' ? 0 : Number(map.hour),
    minute: Number(map.minute),
    weekday: map.weekday,
  };
}

function validateAndNormalizeSlot(rawSlotUtc: string, timezone: string) {
  const parsed = new Date(rawSlotUtc);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: 'Format tanggal dan jam tidak valid.' };
  }
  const normalized = new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      parsed.getUTCHours(),
      parsed.getUTCMinutes(),
      0,
      0
    )
  );
  if (normalized.getTime() <= Date.now()) {
    return { ok: false, error: 'Jadwal yang sudah lewat tidak bisa dipilih.' };
  }
  const local = getLocalParts(normalized, timezone);
  if (local.weekday === 'Sat' || local.weekday === 'Sun') {
    return { ok: false, error: 'Meeting hanya tersedia hari Senin sampai Jumat.' };
  }
  if (local.minute !== 0 && local.minute !== 30) {
    return { ok: false, error: 'Pilih jam dalam interval 30 menit.' };
  }
  const totalMinutes = local.hour * 60 + local.minute;
  if (totalMinutes < 6 * 60 || totalMinutes > 21 * 60) {
    return { ok: false, error: 'Jadwal meeting hanya tersedia pukul 06:00 hingga 21:00.' };
  }
  return { ok: true, slotUtc: normalized.toISOString() };
}

function rowToBooking(row: BookingRow): MeetingEmailBooking {
  return {
    id: row.id,
    token: row.token,
    name: row.name,
    email: row.email,
    topic: row.topic,
    slotUtc: row.slot_utc,
    durationMinutes: Number(row.duration_minutes) || 30,
    timezone: row.timezone || 'Asia/Jakarta',
    status: row.status,
    meetingLink: row.meeting_link || '',
    rejectReason: row.reject_reason || '',
    updatedAt: row.updated_at,
  };
}

function rowToAdminView(row: BookingRow) {
  return {
    ...rowToBooking(row),
    lastEmailStatus: row.last_email_status || 'pending',
    lastEmailError: row.last_email_error || '',
    lastEmailAt: row.last_email_at || null,
    createdAt: row.created_at,
  };
}

function rowToPublicView(row: BookingRow) {
  return {
    id: row.id,
    name: row.name,
    topic: row.topic,
    slotUtc: row.slot_utc,
    durationMinutes: Number(row.duration_minutes) || 30,
    timezone: row.timezone || 'Asia/Jakarta',
    status: row.status,
    meetingLink: row.status === 'confirmed' ? sanitizeHttpUrl(row.meeting_link || '') : '',
    rejectReason: row.status === 'rejected' ? row.reject_reason || '' : '',
    updatedAt: row.updated_at,
    createdAt: row.created_at,
  };
}

async function recordEmailResult(bookingId: string, ok: boolean, error?: string) {
  const now = new Date().toISOString();
  await d1Query(
    `UPDATE meeting_bookings
     SET last_email_status = ?, last_email_error = ?, last_email_at = ?, updated_at = ?
     WHERE id = ?`,
    [ok ? 'sent' : 'failed', ok ? '' : String(error || 'Gagal mengirim email.').slice(0, 400), now, now, bookingId]
  );
}

async function verifyAdminPin(candidatePin: string): Promise<{ ok: boolean; configured: boolean }> {
  const saltRow = await d1QueryOne<{ value: string }>(
    `SELECT value FROM admin_settings WHERE key = 'admin_pin_salt'`
  );
  const hashRow = await d1QueryOne<{ value: string }>(
    `SELECT value FROM admin_settings WHERE key = 'admin_pin_hash'`
  );
  if (!saltRow?.value || !hashRow?.value) {
    return { ok: false, configured: false };
  }
  try {
    const expected = Buffer.from(hashRow.value, 'hex');
    const derived = crypto.scryptSync(candidatePin, saltRow.value, expected.length);
    if (derived.length !== expected.length) return { ok: false, configured: true };
    return { ok: crypto.timingSafeEqual(derived, expected), configured: true };
  } catch {
    return { ok: false, configured: true };
  }
}

async function isValidAdminSession(req: any): Promise<boolean> {
  const expectedApiToken = (process.env.ADMIN_API_TOKEN || '').trim();
  const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization.trim() : '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers?.['x-admin-token'] === 'string' ? req.headers['x-admin-token'].trim() : '';
  const candidateApiToken = headerToken || bearerToken;

  if (expectedApiToken && candidateApiToken) {
    const a = crypto.createHash('sha256').update(expectedApiToken).digest();
    const b = crypto.createHash('sha256').update(candidateApiToken).digest();
    if (crypto.timingSafeEqual(a, b)) return true;
  }

  const sessionToken = parseCookieValue(req, ADMIN_SESSION_COOKIE) || bearerToken;
  if (!sessionToken || sessionToken.length < 32) return false;

  const tokenHash = hashSessionToken(sessionToken);
  const row = await d1QueryOne<{ expires_at: string }>(
    `SELECT expires_at FROM admin_sessions WHERE token_hash = ?`,
    [tokenHash]
  );
  if (!row?.expires_at) return false;
  const expiresMs = Date.parse(row.expires_at);
  if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
    await d1Query(`DELETE FROM admin_sessions WHERE token_hash = ?`, [tokenHash]).catch(() => {});
    return false;
  }
  return true;
}

function getRoutePath(req: any): string {
  const rawRoute = req.query?.__route;
  if (typeof rawRoute === 'string' && rawRoute.trim()) {
    return rawRoute.split('?')[0].replace(/\/+$/, '') || '/';
  }
  const rawUrl = String(req.url || '/');
  return rawUrl.split('?')[0].replace(/\/+$/, '') || '/';
}

function parseJsonBody(req: any): Record<string, any> {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(String(req.body));
  } catch {
    return {};
  }
}

export default async function handler(req: any, res: any) {
  const method = String(req.method || 'GET').toUpperCase();
  const route = getRoutePath(req);
  const body = parseJsonBody(req);
  const config = getMeetingConfig();

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (route.startsWith('/api/admin/bookings') || /^\/api\/bookings\/[a-f0-9]{32,128}/i.test(route)) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  // Graceful non-404 response for /api/bookings/slots if D1 env vars aren't set yet on Vercel
  if (!getD1Config()) {
    if (route === '/api/bookings/slots' && method === 'GET') {
      return res.status(200).json({
        ok: true,
        configured: false,
        durationMinutes: config.durationMinutes,
        timezone: config.timezone,
        bookedTimes: [],
        bookedSlotsUtc: [],
      });
    }
    if (route === '/api/admin/bookings/session' && method === 'GET') {
      return res.status(200).json({ ok: true, authenticated: false, configured: false });
    }
    return res.status(503).json({
      ok: false,
      code: 'D1_NOT_CONFIGURED',
      error:
        'Database booking belum dikonfigurasi di Vercel. Tambahkan env CF_ACCOUNT_ID, CF_D1_DATABASE_ID, dan CF_API_TOKEN (Cloudflare D1), atau jalankan backend Node.js (server.ts).',
    });
  }

  try {
    await ensureD1Schema();

    // 1. GET /api/bookings/slots
    if (route === '/api/bookings/slots' && method === 'GET') {
      const dateKey = String(req.query?.date || '').trim();
      if (!dateKey) {
        return res.status(200).json({
          ok: true,
          durationMinutes: config.durationMinutes,
          timezone: config.timezone,
          bookedTimes: [],
          bookedSlotsUtc: [],
        });
      }
      if (!DATE_KEY_REGEX.test(dateKey)) {
        return res.status(400).json({ ok: false, error: 'Format tanggal harus YYYY-MM-DD.' });
      }
      const rows = await d1Query<{ slot_utc: string }>(
        `SELECT slot_utc FROM meeting_bookings WHERE status IN ('pending', 'confirmed')`
      );
      const bookedTimes: string[] = [];
      const bookedSlotsUtc: string[] = [];
      for (const row of rows) {
        const parsed = new Date(row.slot_utc);
        if (Number.isNaN(parsed.getTime())) continue;
        const local = getLocalParts(parsed, config.timezone);
        if (local.dateKey === dateKey) {
          bookedTimes.push(
            `${String(local.hour).padStart(2, '0')}:${String(local.minute).padStart(2, '0')}`
          );
          bookedSlotsUtc.push(row.slot_utc);
        }
      }
      return res.status(200).json({
        ok: true,
        durationMinutes: config.durationMinutes,
        timezone: config.timezone,
        bookedTimes,
        bookedSlotsUtc,
      });
    }

    // 2. POST /api/bookings
    if (route === '/api/bookings' && method === 'POST') {
      const ip = getClientIp(req);
      const nowMs = Date.now();
      const recent = (bookingIpHits.get(ip) || []).filter((ts) => nowMs - ts < BOOKING_RATE_LIMIT_WINDOW_MS);
      if (recent.length >= BOOKING_RATE_LIMIT_MAX) {
        return res.status(429).json({
          ok: false,
          error: 'Terlalu banyak permintaan booking dalam waktu singkat. Coba lagi beberapa menit lagi.',
        });
      }

      const honeypot = String(body.honeypot || body.website_url_hp || body._gotcha || '').trim();
      if (honeypot.length > 0) {
        return res.status(200).json({ ok: true, bookingUrl: '' });
      }

      const name = String(body.name || '').trim().slice(0, 120);
      const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
      const topic = String(body.topic || '').trim().slice(0, 1000);
      const rawSlotUtc = String(body.slotUtc || '').trim();

      if (name.length < 2) return res.status(400).json({ ok: false, error: 'Nama minimal 2 karakter.' });
      if (!EMAIL_REGEX.test(email)) return res.status(400).json({ ok: false, error: 'Format email tidak valid.' });
      if (topic.length < 3) return res.status(400).json({ ok: false, error: 'Topik meeting minimal 3 karakter.' });

      const slotCheck = validateAndNormalizeSlot(rawSlotUtc, config.timezone);
      if (!slotCheck.ok || !slotCheck.slotUtc) {
        return res.status(400).json({ ok: false, error: slotCheck.error || 'Jadwal tidak valid.' });
      }

      recent.push(nowMs);
      bookingIpHits.set(ip, recent);

      const id = `bk_${crypto.randomBytes(10).toString('hex')}`;
      const token = crypto.randomBytes(24).toString('hex');
      const nowIso = new Date().toISOString();

      try {
        await d1Query(
          `INSERT INTO meeting_bookings (
            id, token, name, email, topic, slot_utc, duration_minutes, timezone,
            status, meeting_link, reject_reason, last_email_status, last_email_error,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', '', 'pending', '', ?, ?)`,
          [id, token, name, email, topic, slotCheck.slotUtc, config.durationMinutes, config.timezone, nowIso, nowIso]
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('unique constraint')) {
          return res.status(409).json({
            ok: false,
            code: 'SLOT_TAKEN',
            error: 'Maaf, jadwal tersebut baru saja dibooking orang lain. Silakan pilih jam lain.',
          });
        }
        throw err;
      }

      const booking: MeetingEmailBooking = {
        id,
        token,
        name,
        email,
        topic,
        slotUtc: slotCheck.slotUtc,
        durationMinutes: config.durationMinutes,
        timezone: config.timezone,
        status: 'pending',
        meetingLink: '',
        rejectReason: '',
        updatedAt: nowIso,
      };

      const { userResult, adminResult } = await sendBookingCreatedEmails(booking);
      const emailOk = userResult.ok && adminResult.ok;
      const emailErr = [
        userResult.ok ? '' : `User: ${userResult.error || 'gagal'}`,
        adminResult.ok ? '' : `Admin: ${adminResult.error || 'gagal'}`,
      ]
        .filter(Boolean)
        .join(' | ');
      await recordEmailResult(id, emailOk, emailErr);

      return res.status(201).json({
        ok: true,
        bookingUrl: `/book/${token}`,
        booking: {
          id,
          name,
          topic,
          slotUtc: slotCheck.slotUtc,
          durationMinutes: config.durationMinutes,
          timezone: config.timezone,
          status: 'pending',
        },
        emailSent: userResult.ok,
        emailError: userResult.ok ? undefined : userResult.error,
      });
    }

    // 3. POST /api/admin/bookings/login
    if (route === '/api/admin/bookings/login' && method === 'POST') {
      const ip = getClientIp(req);
      const nowMs = Date.now();
      const recentFails = (pinFailHits.get(ip) || []).filter((ts) => nowMs - ts < PIN_RATE_LIMIT_WINDOW_MS);
      if (recentFails.length >= PIN_RATE_LIMIT_MAX_FAILURES) {
        return res.status(429).json({
          ok: false,
          error: 'Terlalu banyak percobaan PIN salah. Coba lagi 15 menit lagi.',
        });
      }

      const rawPin = typeof body.pin === 'string' ? body.pin.trim() : '';
      if (!PIN_REGEX.test(rawPin)) {
        return res.status(400).json({ ok: false, error: 'PIN harus berupa angka 4–12 digit.' });
      }

      const check = await verifyAdminPin(rawPin);
      if (!check.configured) {
        return res.status(503).json({ ok: false, error: 'PIN admin belum dikonfigurasi di database D1.' });
      }
      if (!check.ok) {
        recentFails.push(nowMs);
        pinFailHits.set(ip, recentFails);
        return res.status(401).json({ ok: false, error: 'PIN salah.' });
      }

      pinFailHits.delete(ip);
      await d1Query(`DELETE FROM admin_sessions WHERE expires_at <= ?`, [new Date(nowMs).toISOString()]).catch(() => {});

      const rawSessionToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashSessionToken(rawSessionToken);
      const expiresAt = new Date(nowMs + ADMIN_SESSION_TTL_MS).toISOString();
      await d1Query(
        `INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)`,
        [tokenHash, expiresAt, new Date(nowMs).toISOString()]
      );

      const flags = [
        `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(rawSessionToken)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${Math.floor(ADMIN_SESSION_TTL_MS / 1000)}`,
      ];
      if (isSecureRequest(req)) flags.push('Secure');
      res.setHeader('Set-Cookie', flags.join('; '));
      return res.status(200).json({ ok: true, authenticated: true });
    }

    // 4. GET /api/admin/bookings/session
    if (route === '/api/admin/bookings/session' && method === 'GET') {
      const authenticated = await isValidAdminSession(req);
      return res.status(200).json({ ok: true, authenticated });
    }

    // 5. POST /api/admin/bookings/logout
    if (route === '/api/admin/bookings/logout' && method === 'POST') {
      const cookieToken = parseCookieValue(req, ADMIN_SESSION_COOKIE);
      const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization.trim() : '';
      const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
      const sessionToken = cookieToken || bearerToken;
      if (sessionToken) {
        await d1Query(`DELETE FROM admin_sessions WHERE token_hash = ?`, [hashSessionToken(sessionToken)]).catch(
          () => {}
        );
      }
      const clearFlags = [
        `${ADMIN_SESSION_COOKIE}=`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=0',
      ];
      if (isSecureRequest(req)) clearFlags.push('Secure');
      res.setHeader('Set-Cookie', clearFlags.join('; '));
      return res.status(200).json({ ok: true, authenticated: false });
    }

    // 6. GET /api/bookings/:token
    const tokenGetMatch = route.match(/^\/api\/bookings\/([^/]+)$/);
    if (tokenGetMatch && method === 'GET') {
      const token = tokenGetMatch[1];
      if (!TOKEN_REGEX.test(token)) {
        return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
      }
      const row = await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE token = ?`, [token]);
      if (!row) return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
      return res.status(200).json({ ok: true, booking: rowToPublicView(row) });
    }

    // 7. POST /api/bookings/:token/cancel
    const tokenCancelMatch = route.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (tokenCancelMatch && method === 'POST') {
      const token = tokenCancelMatch[1];
      if (!TOKEN_REGEX.test(token)) {
        return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
      }
      const row = await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE token = ?`, [token]);
      if (!row) return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
      if (row.status === 'cancelled' || row.status === 'rejected') {
        return res.status(400).json({ ok: false, error: 'Booking ini sudah tidak aktif.' });
      }

      const nowIso = new Date().toISOString();
      await d1Query(`UPDATE meeting_bookings SET status = 'cancelled', updated_at = ? WHERE id = ?`, [
        nowIso,
        row.id,
      ]);
      const updated: BookingRow = { ...row, status: 'cancelled', updated_at: nowIso };
      const { userResult, adminResult } = await sendBookingCancelledEmail(rowToBooking(updated), 'user');
      await recordEmailResult(
        row.id,
        userResult.ok && (!adminResult || adminResult.ok),
        [userResult.ok ? '' : userResult.error || 'user gagal', adminResult && !adminResult.ok ? adminResult.error || 'admin gagal' : '']
          .filter(Boolean)
          .join(' | ')
      );
      return res.status(200).json({ ok: true, booking: rowToPublicView(updated), emailSent: userResult.ok });
    }

    // 8. Admin Protected Routes
    if (route === '/api/admin/bookings' || route.startsWith('/api/admin/bookings/')) {
      const authed = await isValidAdminSession(req);
      if (!authed) {
        return res.status(401).json({ ok: false, error: 'Silakan login admin dengan PIN terlebih dahulu.' });
      }

      if (route === '/api/admin/bookings' && method === 'GET') {
        const statusFilter = String(req.query?.status || '').trim();
        const allowed = ['pending', 'confirmed', 'rejected', 'cancelled'];
        const rows = allowed.includes(statusFilter)
          ? await d1Query<BookingRow>(
              `SELECT * FROM meeting_bookings WHERE status = ? ORDER BY slot_utc DESC`,
              [statusFilter]
            )
          : await d1Query<BookingRow>(`SELECT * FROM meeting_bookings ORDER BY slot_utc DESC`);
        return res.status(200).json({ ok: true, bookings: rows.map(rowToAdminView) });
      }

      const adminActionMatch = route.match(/^\/api\/admin\/bookings\/([^/]+)\/(confirm|update-link|reject|cancel|resend-email)$/);
      if (adminActionMatch && method === 'POST') {
        const [, id, action] = adminActionMatch;
        const row = await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE id = ?`, [id]);
        if (!row) return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
        const nowIso = new Date().toISOString();

        if (action === 'confirm' || action === 'update-link') {
          const safeLink = sanitizeHttpUrl(String(body.meetingLink || ''));
          if (!safeLink) {
            return res.status(400).json({ ok: false, error: 'Link meeting wajib diisi dengan URL http/https yang valid.' });
          }
          if (action === 'confirm' && row.status !== 'pending') {
            return res.status(400).json({ ok: false, error: 'Hanya booking berstatus pending yang dapat diterima.' });
          }
          if (action === 'update-link' && row.status !== 'confirmed') {
            return res.status(400).json({ ok: false, error: 'Link hanya dapat diubah pada booking yang sudah confirmed.' });
          }
          await d1Query(
            `UPDATE meeting_bookings SET status = 'confirmed', meeting_link = ?, updated_at = ? WHERE id = ?`,
            [safeLink, nowIso, id]
          );
          const updated: BookingRow = { ...row, status: 'confirmed', meeting_link: safeLink, updated_at: nowIso };
          const emailRes = await sendBookingConfirmedEmail(rowToBooking(updated), action === 'update-link');
          await recordEmailResult(id, emailRes.ok, emailRes.error);
          const fresh = (await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE id = ?`, [id])) || updated;
          return res.status(200).json({
            ok: true,
            booking: rowToAdminView(fresh),
            emailSent: emailRes.ok,
            emailError: emailRes.error,
          });
        }

        if (action === 'reject') {
          if (row.status !== 'pending') {
            return res.status(400).json({ ok: false, error: 'Hanya booking pending yang dapat ditolak.' });
          }
          const reason = String(body.reason || '').trim().slice(0, 500);
          await d1Query(
            `UPDATE meeting_bookings SET status = 'rejected', reject_reason = ?, updated_at = ? WHERE id = ?`,
            [reason, nowIso, id]
          );
          const updated: BookingRow = { ...row, status: 'rejected', reject_reason: reason, updated_at: nowIso };
          const emailRes = await sendBookingRejectedEmail(rowToBooking(updated));
          await recordEmailResult(id, emailRes.ok, emailRes.error);
          const fresh = (await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE id = ?`, [id])) || updated;
          return res.status(200).json({
            ok: true,
            booking: rowToAdminView(fresh),
            emailSent: emailRes.ok,
            emailError: emailRes.error,
          });
        }

        if (action === 'cancel') {
          if (row.status === 'cancelled' || row.status === 'rejected') {
            return res.status(400).json({ ok: false, error: 'Booking ini sudah tidak aktif.' });
          }
          await d1Query(`UPDATE meeting_bookings SET status = 'cancelled', updated_at = ? WHERE id = ?`, [
            nowIso,
            id,
          ]);
          const updated: BookingRow = { ...row, status: 'cancelled', updated_at: nowIso };
          const { userResult } = await sendBookingCancelledEmail(rowToBooking(updated), 'admin');
          await recordEmailResult(id, userResult.ok, userResult.error);
          const fresh = (await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE id = ?`, [id])) || updated;
          return res.status(200).json({
            ok: true,
            booking: rowToAdminView(fresh),
            emailSent: userResult.ok,
            emailError: userResult.error,
          });
        }

        if (action === 'resend-email') {
          const booking = rowToBooking(row);
          let emailOk = false;
          let emailError: string | undefined;
          if (row.status === 'pending') {
            const { userResult, adminResult } = await sendBookingCreatedEmails(booking);
            emailOk = userResult.ok && adminResult.ok;
            emailError = [
              userResult.ok ? '' : `User: ${userResult.error || 'gagal'}`,
              adminResult.ok ? '' : `Admin: ${adminResult.error || 'gagal'}`,
            ]
              .filter(Boolean)
              .join(' | ');
          } else if (row.status === 'confirmed') {
            const r = await sendBookingConfirmedEmail(booking, false);
            emailOk = r.ok;
            emailError = r.error;
          } else if (row.status === 'rejected') {
            const r = await sendBookingRejectedEmail(booking);
            emailOk = r.ok;
            emailError = r.error;
          } else {
            const { userResult } = await sendBookingCancelledEmail(booking, 'admin');
            emailOk = userResult.ok;
            emailError = userResult.error;
          }
          await recordEmailResult(id, emailOk, emailError);
          const fresh = (await d1QueryOne<BookingRow>(`SELECT * FROM meeting_bookings WHERE id = ?`, [id])) || row;
          return res.status(200).json({
            ok: true,
            booking: rowToAdminView(fresh),
            emailSent: emailOk,
            emailError,
          });
        }
      }
    }

    return res.status(404).json({ ok: false, error: 'Route booking tidak ditemukan.' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[BookingsHandler Error]:', msg);
    return res.status(500).json({ ok: false, error: 'Terjadi kesalahan saat memproses booking.' });
  }
}
