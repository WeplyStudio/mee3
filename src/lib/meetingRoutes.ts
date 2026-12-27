import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import {
  getMeetingConfig,
  MeetingEmailBooking,
  sanitizeHttpUrl,
  sendBookingCancelledEmail,
  sendBookingConfirmedEmail,
  sendBookingCreatedEmails,
  sendBookingRejectedEmail,
  BookingEmailStatus,
} from './meetingMailer';

export interface MeetingDbAdapter {
  queryAll: <T = Record<string, unknown>>(sql: string, params?: unknown[]) => T[];
  queryOne: <T = Record<string, unknown>>(sql: string, params?: unknown[]) => T | null;
  runSqlStrict: (sql: string, params?: unknown[]) => void;
}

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

const rateLimitCleanupTimer = setInterval(() => {
  const cutoff = Date.now() - BOOKING_RATE_LIMIT_WINDOW_MS;
  for (const [ip, hits] of bookingIpHits.entries()) {
    const filtered = hits.filter((ts) => ts > cutoff);
    if (filtered.length === 0) bookingIpHits.delete(ip);
    else bookingIpHits.set(ip, filtered);
  }
  const pinCutoff = Date.now() - PIN_RATE_LIMIT_WINDOW_MS;
  for (const [ip, hits] of pinFailHits.entries()) {
    const filtered = hits.filter((ts) => ts > pinCutoff);
    if (filtered.length === 0) pinFailHits.delete(ip);
    else pinFailHits.set(ip, filtered);
  }
}, 10 * 60 * 1000);
rateLimitCleanupTimer.unref?.();

function parseCookieValue(req: Request, name: string): string {
  const header = req.headers.cookie;
  if (!header) return '';
  const parts = header.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function isSecureRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return false;
}

function verifyAdminPin(db: MeetingDbAdapter, candidatePin: string): { ok: boolean; configured: boolean } {
  const saltRow = db.queryOne<{ value: string }>(
    `SELECT value FROM admin_settings WHERE key = 'admin_pin_salt'`
  );
  const hashRow = db.queryOne<{ value: string }>(
    `SELECT value FROM admin_settings WHERE key = 'admin_pin_hash'`
  );
  if (!saltRow?.value || !hashRow?.value) {
    return { ok: false, configured: false };
  }
  try {
    const expected = Buffer.from(hashRow.value, 'hex');
    const derived = crypto.scryptSync(candidatePin, saltRow.value, expected.length);
    if (derived.length !== expected.length) {
      return { ok: false, configured: true };
    }
    return { ok: crypto.timingSafeEqual(derived, expected), configured: true };
  } catch {
    return { ok: false, configured: true };
  }
}

function isValidAdminSession(db: MeetingDbAdapter, req: Request): boolean {
  // Optional server API token support for automation
  const expectedApiToken = process.env.ADMIN_API_TOKEN?.trim();
  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization.trim() : '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const headerToken = typeof req.headers['x-admin-token'] === 'string' ? req.headers['x-admin-token'].trim() : '';
  const candidateApiToken = headerToken || bearerToken;

  if (expectedApiToken && candidateApiToken) {
    const a = crypto.createHash('sha256').update(expectedApiToken).digest();
    const b = crypto.createHash('sha256').update(candidateApiToken).digest();
    if (crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  // Primary auth: DB-backed opaque admin session token via HttpOnly cookie or Bearer header
  const sessionToken = parseCookieValue(req, ADMIN_SESSION_COOKIE) || bearerToken;
  if (!sessionToken || sessionToken.length < 32) {
    return false;
  }

  const tokenHash = hashSessionToken(sessionToken);
  const row = db.queryOne<{ expires_at: string }>(
    `SELECT expires_at FROM admin_sessions WHERE token_hash = ?`,
    [tokenHash]
  );
  if (!row?.expires_at) return false;

  const expiresMs = Date.parse(row.expires_at);
  if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
    try {
      db.runSqlStrict(`DELETE FROM admin_sessions WHERE token_hash = ?`, [tokenHash]);
    } catch {}
    return false;
  }

  return true;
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

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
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
  for (const part of parts) {
    map[part.type] = part.value;
  }
  const hour = map.hour === '24' ? 0 : Number(map.hour);
  const minute = Number(map.minute);
  const dateKey = `${map.year}-${map.month}-${map.day}`;
  const weekday = map.weekday; // Mon, Tue, Wed, Thu, Fri, Sat, Sun
  return { dateKey, hour, minute, weekday };
}

function validateAndNormalizeSlot(rawSlotUtc: string, timezone: string): {
  ok: boolean;
  slotUtc?: string;
  error?: string;
} {
  const parsed = new Date(rawSlotUtc);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, error: 'Format tanggal dan jam tidak valid.' };
  }

  // Zero out seconds & ms for deterministic UTC key matching in UNIQUE INDEX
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

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.toLowerCase().includes('unique constraint');
}

function recordEmailResult(
  db: MeetingDbAdapter,
  bookingId: string,
  ok: boolean,
  error?: string
) {
  const now = new Date().toISOString();
  db.runSqlStrict(
    `UPDATE meeting_bookings
     SET last_email_status = ?, last_email_error = ?, last_email_at = ?, updated_at = ?
     WHERE id = ?`,
    [ok ? 'sent' : 'failed', ok ? '' : String(error || 'Gagal mengirim email.').slice(0, 400), now, now, bookingId]
  );
}

function createRequireMeetingAdmin(db: MeetingDbAdapter) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!isValidAdminSession(db, req)) {
      return res.status(401).json({ ok: false, error: 'Silakan login admin dengan PIN terlebih dahulu.' });
    }
    return next();
  };
}

export function initMeetingBookingsSchema(runSqlStrict: (sql: string, params?: unknown[]) => void) {
  runSqlStrict(`
    CREATE TABLE IF NOT EXISTS meeting_bookings (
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
    );
  `);

  runSqlStrict(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_meeting_active_slot
      ON meeting_bookings(slot_utc)
      WHERE status IN ('pending', 'confirmed');
  `);

  runSqlStrict(`
    CREATE INDEX IF NOT EXISTS idx_meeting_bookings_status_slot
      ON meeting_bookings(status, slot_utc);
  `);

  runSqlStrict(`
    CREATE TABLE IF NOT EXISTS admin_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  runSqlStrict(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function createMeetingRouter(db: MeetingDbAdapter): express.Router {
  const router = express.Router();
  const requireMeetingAdmin = createRequireMeetingAdmin(db);

  // Admin PIN login (POST only, scrypt-verified against DB hash, brute-force rate limited)
  router.post('/admin/bookings/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const recentFails = (pinFailHits.get(ip) || []).filter((ts) => now - ts < PIN_RATE_LIMIT_WINDOW_MS);
    if (recentFails.length >= PIN_RATE_LIMIT_MAX_FAILURES) {
      return res.status(429).json({
        ok: false,
        error: 'Terlalu banyak percobaan PIN salah. Coba lagi 15 menit lagi.',
      });
    }

    const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!PIN_REGEX.test(rawPin)) {
      return res.status(400).json({ ok: false, error: 'PIN harus berupa angka 4–12 digit.' });
    }

    const check = verifyAdminPin(db, rawPin);
    if (!check.configured) {
      return res.status(503).json({ ok: false, error: 'PIN admin belum dikonfigurasi di database.' });
    }

    if (!check.ok) {
      recentFails.push(now);
      pinFailHits.set(ip, recentFails);
      return res.status(401).json({ ok: false, error: 'PIN salah.' });
    }

    pinFailHits.delete(ip);

    // Clean up expired sessions opportunistically
    try {
      db.runSqlStrict(`DELETE FROM admin_sessions WHERE expires_at <= ?`, [new Date(now).toISOString()]);
    } catch {}

    const rawSessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(rawSessionToken);
    const expiresAt = new Date(now + ADMIN_SESSION_TTL_MS).toISOString();
    const createdAt = new Date(now).toISOString();

    db.runSqlStrict(
      `INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)`,
      [tokenHash, expiresAt, createdAt]
    );

    const cookieFlags = [
      `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(rawSessionToken)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${Math.floor(ADMIN_SESSION_TTL_MS / 1000)}`,
    ];
    if (isSecureRequest(req)) {
      cookieFlags.push('Secure');
    }

    res.setHeader('Set-Cookie', cookieFlags.join('; '));
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, authenticated: true });
  });

  // Check current admin session status
  router.get('/admin/bookings/session', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.json({ ok: true, authenticated: isValidAdminSession(db, req) });
  });

  // Logout admin session (POST only, revokes token in DB and clears cookie)
  router.post('/admin/bookings/logout', (req: Request, res: Response) => {
    const cookieToken = parseCookieValue(req, ADMIN_SESSION_COOKIE);
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization.trim() : '';
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    const sessionToken = cookieToken || bearerToken;

    if (sessionToken) {
      try {
        db.runSqlStrict(`DELETE FROM admin_sessions WHERE token_hash = ?`, [hashSessionToken(sessionToken)]);
      } catch {}
    }

    const clearFlags = [
      `${ADMIN_SESSION_COOKIE}=`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      'Max-Age=0',
    ];
    if (isSecureRequest(req)) {
      clearFlags.push('Secure');
    }

    res.setHeader('Set-Cookie', clearFlags.join('; '));
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, authenticated: false });
  });

  // Public non-PII config + booked slots for a given date (YYYY-MM-DD in booking timezone)
  router.get('/bookings/slots', (req: Request, res: Response) => {
    const config = getMeetingConfig();
    const dateKey = String(req.query.date || '').trim();
    res.setHeader('Cache-Control', 'no-store');

    if (!dateKey) {
      return res.json({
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

    const rows = db.queryAll<{ slot_utc: string }>(
      `SELECT slot_utc FROM meeting_bookings WHERE status IN ('pending', 'confirmed')`
    );

    const bookedTimes: string[] = [];
    const bookedSlotsUtc: string[] = [];

    for (const row of rows) {
      const parsed = new Date(row.slot_utc);
      if (Number.isNaN(parsed.getTime())) continue;
      const local = getLocalParts(parsed, config.timezone);
      if (local.dateKey === dateKey) {
        const hh = String(local.hour).padStart(2, '0');
        const mm = String(local.minute).padStart(2, '0');
        bookedTimes.push(`${hh}:${mm}`);
        bookedSlotsUtc.push(row.slot_utc);
      }
    }

    return res.json({
      ok: true,
      durationMinutes: config.durationMinutes,
      timezone: config.timezone,
      bookedTimes,
      bookedSlotsUtc,
    });
  });

  // Create a new booking (POST only, rate limited, honeypot checked, unique active slot enforced in DB)
  router.post('/bookings', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const recent = (bookingIpHits.get(ip) || []).filter((ts) => now - ts < BOOKING_RATE_LIMIT_WINDOW_MS);
    if (recent.length >= BOOKING_RATE_LIMIT_MAX) {
      return res.status(429).json({
        ok: false,
        error: 'Terlalu banyak permintaan booking dalam waktu singkat. Coba lagi beberapa menit lagi.',
      });
    }

    // Honeypot check (silent success for bots)
    const honeypot = req.body?.honeypot ?? req.body?.website ?? req.body?._gotcha ?? '';
    if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
      return res.status(200).json({ ok: true, bookingUrl: '' });
    }

    const config = getMeetingConfig();
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 180);
    const topic = String(req.body?.topic || '').trim().slice(0, 1000);
    const rawSlotUtc = String(req.body?.slotUtc || '').trim();

    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: 'Nama minimal 2 karakter.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ ok: false, error: 'Format email tidak valid.' });
    }
    if (topic.length < 3) {
      return res.status(400).json({ ok: false, error: 'Topik meeting minimal 3 karakter.' });
    }

    const slotCheck = validateAndNormalizeSlot(rawSlotUtc, config.timezone);
    if (!slotCheck.ok || !slotCheck.slotUtc) {
      return res.status(400).json({ ok: false, error: slotCheck.error || 'Jadwal tidak valid.' });
    }

    recent.push(now);
    bookingIpHits.set(ip, recent);

    const id = `mtg_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
    const token = crypto.randomBytes(24).toString('hex'); // 24 bytes >= 16 bytes
    const nowIso = new Date().toISOString();

    try {
      db.runSqlStrict(
        `INSERT INTO meeting_bookings (
          id, token, name, email, topic, slot_utc, duration_minutes, timezone,
          status, meeting_link, reject_reason, last_email_status, last_email_error,
          last_email_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', '', 'pending', '', NULL, ?, ?)`,
        [id, token, name, email, topic, slotCheck.slotUtc, config.durationMinutes, config.timezone, nowIso, nowIso]
      );
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return res.status(409).json({
          ok: false,
          code: 'SLOT_TAKEN',
          error: 'Maaf, jadwal tersebut baru saja dibooking orang lain. Silakan pilih jam lain.',
        });
      }
      console.error('[MeetingBooking] Insert error:', err);
      return res.status(500).json({ ok: false, error: 'Gagal menyimpan booking ke database.' });
    }

    const saved = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (saved) {
      const bookingObj = rowToBooking(saved);
      const { userResult, adminResult } = await sendBookingCreatedEmails(bookingObj);
      const combinedOk = userResult.ok && adminResult.ok;
      const errors = [
        !userResult.ok ? `User: ${userResult.error}` : '',
        !adminResult.ok ? `Admin: ${adminResult.error}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      recordEmailResult(db, id, combinedOk, errors);
    }

    const bookingUrl = `/book/${token}`;
    return res.status(201).json({
      ok: true,
      token,
      bookingUrl,
      status: 'pending',
      slotUtc: slotCheck.slotUtc,
      durationMinutes: config.durationMinutes,
      timezone: config.timezone,
    });
  });

  // Public booking detail lookup by secret token (GET is strictly read-only, no state changes)
  router.get('/bookings/:token', (req: Request, res: Response) => {
    const token = String(req.params.token || '').trim();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    if (!TOKEN_REGEX.test(token)) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }

    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE token = ?', [token]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }

    return res.json({ ok: true, booking: rowToPublicView(row) });
  });

  // User cancellation by token (POST only)
  router.post('/bookings/:token/cancel', async (req: Request, res: Response) => {
    const token = String(req.params.token || '').trim();
    if (!TOKEN_REGEX.test(token)) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }

    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE token = ?', [token]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }

    if (row.status !== 'pending' && row.status !== 'confirmed') {
      return res.status(400).json({ ok: false, error: 'Booking ini tidak dapat dibatalkan.' });
    }

    const nowIso = new Date().toISOString();
    db.runSqlStrict(
      `UPDATE meeting_bookings SET status = 'cancelled', updated_at = ? WHERE id = ?`,
      [nowIso, row.id]
    );

    const updated = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id]);
    if (updated) {
      const { userResult, adminResult } = await sendBookingCancelledEmail(rowToBooking(updated), 'user');
      const combinedOk = userResult.ok && (!adminResult || adminResult.ok);
      const errors = [
        !userResult.ok ? `User: ${userResult.error}` : '',
        adminResult && !adminResult.ok ? `Admin: ${adminResult.error}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      recordEmailResult(db, row.id, combinedOk, errors);
      return res.json({ ok: true, booking: rowToPublicView(updated) });
    }

    return res.json({ ok: true });
  });

  // ==========================================
  // ADMIN ROUTES (strict server-side auth check)
  // ==========================================
  router.get('/admin/bookings', requireMeetingAdmin, (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const statusFilter = String(req.query.status || '').trim().toLowerCase();
    const allowedStatuses = new Set(['pending', 'confirmed', 'rejected', 'cancelled']);

    const rows = allowedStatuses.has(statusFilter)
      ? db.queryAll<BookingRow>(
          `SELECT * FROM meeting_bookings WHERE status = ? ORDER BY slot_utc ASC`,
          [statusFilter]
        )
      : db.queryAll<BookingRow>(`SELECT * FROM meeting_bookings ORDER BY created_at DESC`);

    return res.json({ ok: true, bookings: rows.map(rowToAdminView) });
  });

  router.post('/admin/bookings/:id/confirm', requireMeetingAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const safeLink = sanitizeHttpUrl(String(req.body?.meetingLink || ''));
    if (!safeLink) {
      return res.status(400).json({ ok: false, error: 'Link meeting wajib diisi dan harus berupa URL http/https yang valid.' });
    }

    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }
    if (row.status !== 'pending' && row.status !== 'confirmed') {
      return res.status(400).json({ ok: false, error: 'Hanya booking berstatus pending yang bisa dikonfirmasi.' });
    }

    const isUpdate = row.status === 'confirmed';
    const nowIso = new Date().toISOString();
    db.runSqlStrict(
      `UPDATE meeting_bookings SET status = 'confirmed', meeting_link = ?, reject_reason = '', updated_at = ? WHERE id = ?`,
      [safeLink, nowIso, row.id]
    );

    const updated = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    const emailRes = await sendBookingConfirmedEmail(rowToBooking(updated), isUpdate);
    recordEmailResult(db, row.id, emailRes.ok, emailRes.error);

    const finalRow = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    return res.json({
      ok: true,
      booking: rowToAdminView(finalRow),
      emailSent: emailRes.ok,
      emailError: emailRes.error || '',
    });
  });

  router.post('/admin/bookings/:id/update-link', requireMeetingAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const safeLink = sanitizeHttpUrl(String(req.body?.meetingLink || ''));
    if (!safeLink) {
      return res.status(400).json({ ok: false, error: 'Link meeting harus berupa URL http/https yang valid.' });
    }

    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }
    if (row.status !== 'confirmed') {
      return res.status(400).json({ ok: false, error: 'Hanya booking confirmed yang bisa diubah link meeting-nya.' });
    }

    const nowIso = new Date().toISOString();
    db.runSqlStrict(
      `UPDATE meeting_bookings SET meeting_link = ?, updated_at = ? WHERE id = ?`,
      [safeLink, nowIso, row.id]
    );

    const updated = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    const emailRes = await sendBookingConfirmedEmail(rowToBooking(updated), true);
    recordEmailResult(db, row.id, emailRes.ok, emailRes.error);

    const finalRow = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    return res.json({
      ok: true,
      booking: rowToAdminView(finalRow),
      emailSent: emailRes.ok,
      emailError: emailRes.error || '',
    });
  });

  router.post('/admin/bookings/:id/reject', requireMeetingAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const reason = String(req.body?.reason || '').trim().slice(0, 500);

    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }
    if (row.status !== 'pending') {
      return res.status(400).json({ ok: false, error: 'Hanya booking pending yang bisa ditolak.' });
    }

    const nowIso = new Date().toISOString();
    db.runSqlStrict(
      `UPDATE meeting_bookings SET status = 'rejected', reject_reason = ?, meeting_link = '', updated_at = ? WHERE id = ?`,
      [reason, nowIso, row.id]
    );

    const updated = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    const emailRes = await sendBookingRejectedEmail(rowToBooking(updated));
    recordEmailResult(db, row.id, emailRes.ok, emailRes.error);

    const finalRow = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    return res.json({
      ok: true,
      booking: rowToAdminView(finalRow),
      emailSent: emailRes.ok,
      emailError: emailRes.error || '',
    });
  });

  router.post('/admin/bookings/:id/cancel', requireMeetingAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }
    if (row.status !== 'pending' && row.status !== 'confirmed') {
      return res.status(400).json({ ok: false, error: 'Booking ini sudah tidak aktif.' });
    }

    const nowIso = new Date().toISOString();
    db.runSqlStrict(
      `UPDATE meeting_bookings SET status = 'cancelled', updated_at = ? WHERE id = ?`,
      [nowIso, row.id]
    );

    const updated = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    const { userResult } = await sendBookingCancelledEmail(rowToBooking(updated), 'admin');
    recordEmailResult(db, row.id, userResult.ok, userResult.error);

    const finalRow = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    return res.json({
      ok: true,
      booking: rowToAdminView(finalRow),
      emailSent: userResult.ok,
      emailError: userResult.error || '',
    });
  });

  router.post('/admin/bookings/:id/resend-email', requireMeetingAdmin, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const row = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ ok: false, error: 'Booking tidak ditemukan.' });
    }

    const bookingObj = rowToBooking(row);
    let ok = false;
    let errText = '';

    if (row.status === 'pending') {
      const { userResult, adminResult } = await sendBookingCreatedEmails(bookingObj);
      ok = userResult.ok && adminResult.ok;
      errText = [
        !userResult.ok ? `User: ${userResult.error}` : '',
        !adminResult.ok ? `Admin: ${adminResult.error}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
    } else if (row.status === 'confirmed') {
      const resEmail = await sendBookingConfirmedEmail(bookingObj, false);
      ok = resEmail.ok;
      errText = resEmail.error || '';
    } else if (row.status === 'rejected') {
      const resEmail = await sendBookingRejectedEmail(bookingObj);
      ok = resEmail.ok;
      errText = resEmail.error || '';
    } else {
      const { userResult } = await sendBookingCancelledEmail(bookingObj, 'admin');
      ok = userResult.ok;
      errText = userResult.error || '';
    }

    recordEmailResult(db, row.id, ok, errText);
    const finalRow = db.queryOne<BookingRow>('SELECT * FROM meeting_bookings WHERE id = ?', [row.id])!;
    return res.json({
      ok: true,
      booking: rowToAdminView(finalRow),
      emailSent: ok,
      emailError: errText,
    });
  });

  return router;
}
