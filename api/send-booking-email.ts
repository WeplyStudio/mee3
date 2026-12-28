/**
 * Self-contained Vercel Serverless Function for sending meeting booking emails via Nodemailer.
 * Stores NO database state (all bookings live in Firebase Firestore) and requires NO firebase-admin bundle.
 *
 * Gmail env vars:
 * - SMTP_USER (e.g. yourname@gmail.com)
 * - SMTP_PASS (16-char Google App Password)
 * - ADMIN_EMAIL
 * - APP_URL
 * Optional:
 * - SMTP_HOST (auto-defaults to smtp.gmail.com for @gmail.com)
 * - SMTP_PORT (auto-defaults to 465 for Gmail, 587 otherwise)
 * - MAIL_FROM (auto-defaults to SMTP_USER / ADMIN_EMAIL)
 */

import crypto from 'node:crypto';

const FIREBASE_PROJECT_ID = 'caramel-bonfire-pt3g1';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ADMIN_EMAILS = new Set(['matchboxdevelopment@gmail.com', 'weply.my.id@gmail.com']);
const TOKEN_REGEX = /^[a-f0-9]{48}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_PUBLIC = 12;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

type EmailAction =
  | 'created'
  | 'user-confirmed-request'
  | 'cancelled-by-user'
  | 'confirmed'
  | 'link-updated'
  | 'rejected'
  | 'cancelled-by-admin';

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const cur = rateBuckets.get(key);
  if (!cur || now > cur.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (cur.count >= RATE_MAX_PUBLIC) return false;
  cur.count += 1;
  return true;
}

function getClientIp(req: any): string {
  const raw = req?.headers?.['x-forwarded-for'];
  const first = Array.isArray(raw) ? raw[0] : raw;
  const xf = String(first || '').split(',')[0].trim();
  return xf || String(req?.socket?.remoteAddress || 'unknown');
}

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeHttpUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 500) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function getMailConfig() {
  const appUrl = (process.env.APP_URL || 'https://jayss.id').trim().replace(/\/+$/, '');
  const adminEmail = (process.env.ADMIN_EMAIL || 'hello@itsjason.my.id').trim();
  const rawFrom = (process.env.MAIL_FROM || process.env.SMTP_USER || adminEmail).trim();
  const emailMatch = rawFrom.match(/<([^>]+)>/);
  const fromEmail = (emailMatch ? emailMatch[1] : rawFrom).trim();
  const mailFrom = `"Jayss" <${fromEmail}>`;
  return { appUrl, adminEmail, mailFrom, fromEmail };
}

async function getSmtpTransporter() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const isGmailUser = user.toLowerCase().endsWith('@gmail.com');
  const host = (process.env.SMTP_HOST || (isGmailUser ? 'smtp.gmail.com' : '')).trim();
  const defaultPort = isGmailUser && !process.env.SMTP_HOST ? '465' : '587';
  const port = Number(process.env.SMTP_PORT || defaultPort);

  if (!host || !user || !pass || !Number.isFinite(port)) {
    return {
      transporter: null,
      error: 'Konfigurasi SMTP belum lengkap (SMTP_USER, SMTP_PASS, ADMIN_EMAIL, APP_URL).',
    };
  }

  try {
    const nmMod: any = await import('nodemailer');
    const nm = nmMod?.default || nmMod;
    if (!nm || typeof nm.createTransport !== 'function') {
      return { transporter: null, error: 'Nodemailer createTransport tidak tersedia.' };
    }
    return {
      transporter: nm.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      }),
      error: null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { transporter: null, error: `Gagal memuat Nodemailer: ${msg.slice(0, 250)}` };
  }
}

function formatScheduleLabel(slotUtc: string, durationMinutes: number, timezone: string): string {
  const start = new Date(slotUtc);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  let tz = 'Asia/Jakarta';
  try {
    Intl.DateTimeFormat('id-ID', { timeZone: timezone });
    tz = timezone;
  } catch {
    tz = 'Asia/Jakarta';
  }
  const datePart = start.toLocaleDateString('id-ID', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const startTime = start
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  const endTime = end
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  const tzLabel = tz === 'Asia/Jakarta' ? 'WIB (Asia/Jakarta)' : tz;
  return `${datePart}, ${startTime}–${endTime} ${tzLabel}`;
}

function formatIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function buildIcs(
  opts: {
    token: string;
    name: string;
    email: string;
    topic: string;
    slotUtc: string;
    durationMinutes: number;
    timezone: string;
    meetingLink: string;
    mailFrom: string;
  },
  mode: 'REQUEST' | 'CANCEL',
  sequence: number
): string {
  const start = new Date(opts.slotUtc);
  const end = new Date(start.getTime() + opts.durationMinutes * 60_000);
  const safeOrganizer = opts.mailFrom.match(/<([^>]+)>/)?.[1] || opts.mailFrom;
  const safeLink = sanitizeHttpUrl(opts.meetingLink);

  const desc = [
    `Topik: ${opts.topic}`,
    safeLink && mode === 'REQUEST' ? `Link Meeting: ${safeLink}` : '',
    `Zona waktu: ${opts.timezone}`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//jayss.id//Meeting Booking//ID',
    'CALSCALE:GREGORIAN',
    `METHOD:${mode}`,
    'BEGIN:VEVENT',
    `UID:${opts.token}@jayss.id`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${mode === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'}`,
    `SUMMARY:${escapeIcsText(`Meeting: ${opts.topic.slice(0, 80)}`)}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    safeLink && mode === 'REQUEST' ? `LOCATION:${escapeIcsText(safeLink)}` : '',
    `ORGANIZER;CN=Jayss:mailto:${escapeIcsText(safeOrganizer)}`,
    `ATTENDEE;CN=${escapeIcsText(opts.name)};RSVP=TRUE:mailto:${escapeIcsText(opts.email)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return `${lines.join('\r\n')}\r\n`;
}

function renderShell(title: string, badge: string, bodyHtml: string, footerNote: string): string {
  return `<!doctype html>
<html lang="id">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
        <tr><td style="padding:28px 28px 20px;border-bottom:1px solid #f4f4f5;">
          <div style="font-size:12px;letter-spacing:0.06em;color:#71717a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;margin-bottom:8px;">[${escapeHtml(badge)}]</div>
          <h1 style="margin:0;font-size:20px;font-weight:600;line-height:1.35;color:#09090b;">${escapeHtml(title)}</h1>
        </td></tr>
        <tr><td style="padding:24px 28px;font-size:14px;line-height:1.65;color:#27272a;">${bodyHtml}</td></tr>
        <tr><td style="padding:18px 28px;background-color:#fafafa;border-top:1px solid #f4f4f5;font-size:12px;color:#71717a;line-height:1.5;">${escapeHtml(footerNote)}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function renderCard(scheduleLabel: string, durationMinutes: number, topic: string): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:8px;">
    <tr><td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#27272a;">
      <div><strong>Jadwal:</strong> ${escapeHtml(scheduleLabel)}</div>
      <div><strong>Durasi:</strong> ${escapeHtml(String(durationMinutes))} menit</div>
      <div><strong>Topik:</strong> ${escapeHtml(topic)}</div>
    </td></tr>
  </table>`;
}

function renderBtn(label: string, href: string, primary = true): string {
  const safeHref = sanitizeHttpUrl(href);
  if (!safeHref) return '';
  const bg = primary ? '#18181b' : '#f4f4f5';
  const color = primary ? '#ffffff' : '#18181b';
  const border = primary ? '#18181b' : '#d4d4d8';
  return `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:10px 18px;background-color:${bg};color:${color};border:1px solid ${border};border-radius:6px;text-decoration:none;font-size:13px;font-weight:500;margin-right:8px;margin-top:8px;">${escapeHtml(label)}</a>`;
}

async function sendMailRaw(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  ical?: { filename: string; content: string; method: 'REQUEST' | 'CANCEL' };
}): Promise<{ ok: boolean; error?: string }> {
  const { transporter, error: cfgErr } = await getSmtpTransporter();
  if (!transporter) {
    return { ok: false, error: cfgErr || 'SMTP belum dikonfigurasi.' };
  }
  const { mailFrom, fromEmail } = getMailConfig();
  try {
    await transporter.sendMail({
      from: {
        name: 'Jayss',
        address: fromEmail,
      },
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: options.ical
        ? [
            {
              filename: options.ical.filename,
              content: Buffer.from(options.ical.content, 'utf-8'),
              contentType: `text/calendar; charset=utf-8; method=${options.ical.method}`,
            },
          ]
        : undefined,
    });
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg.slice(0, 400) };
  }
}

function decodeBase64UrlJson<T = Record<string, any>>(segment: string): T | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const jsonStr = Buffer.from(normalized + pad, 'base64').toString('utf8');
    return JSON.parse(jsonStr) as T;
  } catch {
    return null;
  }
}

function decodeBase64UrlBuffer(segment: string): Buffer | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    return Buffer.from(normalized + pad, 'base64');
  } catch {
    return null;
  }
}

async function getFirebasePublicCerts(): Promise<Record<string, string> | null> {
  const now = Date.now();
  if (cachedCerts && now < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  try {
    const resp = await fetch(FIREBASE_CERTS_URL);
    if (!resp.ok) return null;
    const certs = (await resp.json()) as Record<string, string>;
    const cc = resp.headers.get('cache-control') || '';
    const match = cc.match(/max-age=(\d+)/i);
    const maxAgeSec = match ? Math.max(60, Number(match[1])) : 3600;
    cachedCerts = { certs, expiresAt: now + maxAgeSec * 1000 };
    return certs;
  } catch {
    return null;
  }
}

async function verifyAdminBearerToken(req: any): Promise<boolean> {
  const authHeader = String(req?.headers?.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return false;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return false;

  const parts = idToken.split('.');
  if (parts.length !== 3) return false;
  const [headerB64, payloadB64, sigB64] = parts;

  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);
  const sigBuf = decodeBase64UrlBuffer(sigB64);

  if (!header || !payload || !sigBuf) return false;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) return false;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return false;
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) return false;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return false;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 60) return false;
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 60) return false;
  if (payload.email_verified !== true || typeof payload.email !== 'string') return false;
  if (!ADMIN_EMAILS.has(payload.email.toLowerCase())) return false;

  const certs = await getFirebasePublicCerts();
  const certPem = certs?.[header.kid];
  if (!certPem) return false;

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    return verifier.verify(certPem, sigBuf);
  } catch {
    return false;
  }
}

async function readParsedJsonBody(req: any): Promise<Record<string, any>> {
  const existing = req?.body;
  if (existing !== undefined && existing !== null) {
    if (Buffer.isBuffer(existing)) {
      return JSON.parse(existing.toString('utf8') || '{}');
    }
    if (typeof existing === 'string') {
      return JSON.parse(existing || '{}');
    }
    if (typeof existing === 'object') {
      return existing as Record<string, any>;
    }
  }

  if (req && typeof req.on === 'function' && req.readable) {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    return raw ? JSON.parse(raw) : {};
  }

  return {};
}

export default async function handler(req: any, res: any) {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    }

    let body: Record<string, any> = {};
    try {
      body = await readParsedJsonBody(req);
    } catch {
      return res.status(400).json({ ok: false, error: 'Format JSON tidak valid.' });
    }

    const action = String(body.action || '') as EmailAction;
    const allowedActions = new Set<EmailAction>([
      'created',
      'user-confirmed-request',
      'cancelled-by-user',
      'confirmed',
      'link-updated',
      'rejected',
      'cancelled-by-admin',
    ]);
    if (!allowedActions.has(action)) {
      return res.status(400).json({ ok: false, error: 'Aksi email tidak valid.' });
    }

    const isAdminAction =
      action === 'confirmed' ||
      action === 'link-updated' ||
      action === 'rejected' ||
      action === 'cancelled-by-admin';

    if (isAdminAction) {
      const isAdmin = await verifyAdminBearerToken(req);
      if (!isAdmin) {
        return res.status(401).json({ ok: false, error: 'Akses admin diperlukan untuk mengirim email ini.' });
      }
    } else {
      if (String(body.honeypot || '').trim()) {
        return res.status(200).json({ ok: true, emailSent: true });
      }
      if (!checkRateLimit(getClientIp(req))) {
        return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
      }
    }

    const token = String(body.token || '').trim().toLowerCase();
    const name = String(body.name || '').trim().slice(0, 100);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const topic = String(body.topic || '').trim().slice(0, 1000);
    const slotUtc = String(body.slotUtc || '').trim();
    const durationRaw = Number(body.durationMinutes || 30);
    const durationMinutes =
      Number.isFinite(durationRaw) && durationRaw >= 15 && durationRaw <= 240
        ? Math.round(durationRaw)
        : 30;
    const timezone = String(body.timezone || 'Asia/Jakarta').trim().slice(0, 64) || 'Asia/Jakarta';
    const meetingLink = sanitizeHttpUrl(String(body.meetingLink || ''));
    const rejectReason = String(body.rejectReason || '').trim().slice(0, 500);

    if (!TOKEN_REGEX.test(token)) {
      return res.status(400).json({ ok: false, error: 'Token booking tidak valid.' });
    }
    if (name.length < 2 || topic.length < 3 || Number.isNaN(new Date(slotUtc).getTime())) {
      return res.status(400).json({ ok: false, error: 'Data booking tidak lengkap.' });
    }

    const requiresUserEmail =
      action !== 'cancelled-by-user' && action !== 'user-confirmed-request';
    if (requiresUserEmail && !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ ok: false, error: 'Alamat email tidak valid.' });
    }

    const { appUrl, adminEmail, mailFrom } = getMailConfig();
    const bookingUrl = `${appUrl}/book/${token}`;
    const adminUrl = `${appUrl}/admin/bookings`;
    const rebookUrl = `${appUrl}/contact`;
    const scheduleLabel = formatScheduleLabel(slotUtc, durationMinutes, timezone);

    if (action === 'created') {
      const [userRes, adminRes] = await Promise.all([
        sendMailRaw({
          to: email,
          replyTo: adminEmail,
          subject: `Konfirmasi Permintaan Meeting — ${scheduleLabel}`,
          html: renderShell(
            'Konfirmasi permintaan meeting kamu',
            'konfirmasi',
            `<p style="margin:0 0 12px;">Halo ${escapeHtml(name)},</p>
             <p style="margin:0 0 12px;">Permintaan booking meeting kamu sudah kami catat. Buka halaman di bawah ini untuk mengonfirmasi ketersediaanmu agar segera ditinjau oleh Jason:</p>
             ${renderCard(scheduleLabel, durationMinutes, topic)}
             <div>${renderBtn('Konfirmasi & Pantau Status', bookingUrl, true)}</div>
             <p style="margin:14px 0 0;font-size:12px;color:#71717a;word-break:break-all;">Atau buka: ${escapeHtml(bookingUrl)}</p>`,
            'Email ini dikirim otomatis dari jayss.id. Simpan link halaman bookingmu secara privat.'
          ),
          text: `Halo ${name},\n\nPermintaan booking meeting kamu sudah dicatat.\nJadwal: ${scheduleLabel}\nDurasi: ${durationMinutes} menit\nTopik: ${topic}\n\nBuka link berikut untuk konfirmasi & memantau status: ${bookingUrl}`,
        }),
        sendMailRaw({
          to: adminEmail,
          replyTo: email,
          subject: `[Booking Baru] ${name} — ${scheduleLabel}`,
          html: renderShell(
            `Booking baru dari ${name}`,
            'notifikasi admin',
            `<p style="margin:0 0 12px;">Ada permintaan meeting baru:</p>
             ${renderCard(scheduleLabel, durationMinutes, topic)}
             <p style="margin:0 0 12px;"><strong>Nama:</strong> ${escapeHtml(name)}<br/><strong>Email:</strong> ${escapeHtml(email)}</p>
             <div>${renderBtn('Buka Dashboard Admin', adminUrl, true)} ${renderBtn('Lihat Halaman User', bookingUrl, false)}</div>`,
            'Notifikasi internal dashboard booking jayss.id.'
          ),
          text: `Booking baru dari ${name} (${email})\nJadwal: ${scheduleLabel}\nTopik: ${topic}\nAdmin: ${adminUrl}`,
        }),
      ]);

      return res.status(200).json({
        ok: true,
        emailSent: userRes.ok,
        adminEmailSent: adminRes.ok,
        emailError: userRes.ok ? '' : userRes.error || 'Gagal mengirim email user.',
      });
    }

    if (action === 'user-confirmed-request') {
      const adminRes = await sendMailRaw({
        to: adminEmail,
        subject: `[Siap Review] ${name} mengonfirmasi booking — ${scheduleLabel}`,
        html: renderShell(
          `${name} siap mengikuti meeting`,
          'siap review',
          `<p style="margin:0 0 12px;">User telah mengonfirmasi permintaannya di halaman booking ("yes, i'll be there") dan sekarang berstatus <strong>in review</strong>:</p>
           ${renderCard(scheduleLabel, durationMinutes, topic)}
           <div>${renderBtn('Tinjau & Kirim Link Meet', adminUrl, true)} ${renderBtn('Lihat Halaman User', bookingUrl, false)}</div>`,
          'Notifikasi internal dashboard booking jayss.id.'
        ),
        text: `${name} sudah mengonfirmasi permintaannya dan siap direview.\nJadwal: ${scheduleLabel}\nTopik: ${topic}\nDashboard: ${adminUrl}`,
      });
      return res.status(200).json({
        ok: true,
        emailSent: adminRes.ok,
        emailError: adminRes.ok ? '' : adminRes.error || '',
      });
    }

    if (action === 'cancelled-by-user') {
      const adminRes = await sendMailRaw({
        to: adminEmail,
        subject: `[Dibatalkan] ${name} — ${scheduleLabel}`,
        html: renderShell(
          `${name} membatalkan meeting`,
          'dibatalkan user',
          `<p style="margin:0 0 12px;">Booking berikut telah dibatalkan oleh user. Buka dashboard admin untuk melepas slot waktu agar tersedia kembali:</p>
           ${renderCard(scheduleLabel, durationMinutes, topic)}
           <div>${renderBtn('Buka Dashboard Admin', adminUrl, true)}</div>`,
          'Notifikasi internal dashboard booking jayss.id.'
        ),
        text: `${name} membatalkan jadwal meeting.\nJadwal: ${scheduleLabel}\nTopik: ${topic}\nBuka dashboard admin untuk melepas slot: ${adminUrl}`,
      });
      return res.status(200).json({
        ok: true,
        emailSent: adminRes.ok,
        emailError: adminRes.ok ? '' : adminRes.error || '',
      });
    }

    if (action === 'confirmed' || action === 'link-updated') {
      const isUpdate = action === 'link-updated';
      const seq = isUpdate ? Math.max(1, Math.floor(Date.now() / 1000) % 10000) : 0;
      const intro = isUpdate
        ? 'Link meeting untuk jadwal kamu sudah diperbarui. Gunakan tautan terbaru di bawah ini.'
        : 'Permintaan meeting kamu sudah dikonfirmasi! File kalender (.ics) terlampir agar bisa langsung disimpan ke kalender.';
      const mailRes = await sendMailRaw({
        to: email,
        replyTo: adminEmail,
        subject: `${isUpdate ? 'Link Meeting Diperbarui' : 'Meeting Dikonfirmasi'} — ${scheduleLabel}`,
        html: renderShell(
          isUpdate ? 'Link meeting diperbarui' : 'Meeting kamu sudah dikonfirmasi',
          isUpdate ? 'update link' : 'dikonfirmasi',
          `<p style="margin:0 0 12px;">Halo ${escapeHtml(name)},</p>
           <p style="margin:0 0 12px;">${escapeHtml(intro)}</p>
           ${renderCard(scheduleLabel, durationMinutes, topic)}
           ${meetingLink ? `<p style="margin:0 0 8px;"><strong>Link Meeting:</strong> <a href="${escapeHtml(meetingLink)}" style="color:#09090b;word-break:break-all;">${escapeHtml(meetingLink)}</a></p>` : ''}
           <div>${meetingLink ? renderBtn('Join Meeting', meetingLink, true) : ''}${renderBtn('Detail Booking', bookingUrl, !meetingLink)}</div>`,
          'Gunakan tombol Detail Booking kapan saja jika perlu mengecek ulang jadwal.'
        ),
        text: `Halo ${name},\n\n${intro}\nJadwal: ${scheduleLabel}\nDurasi: ${durationMinutes} menit\nTopik: ${topic}\n${meetingLink ? `Link Meeting: ${meetingLink}\n` : ''}\nDetail booking: ${bookingUrl}`,
        ical: {
          filename: isUpdate ? 'meeting-updated.ics' : 'meeting-invite.ics',
          content: buildIcs(
            { token, name, email, topic, slotUtc, durationMinutes, timezone, meetingLink, mailFrom },
            'REQUEST',
            seq
          ),
          method: 'REQUEST',
        },
      });
      return res.status(200).json({
        ok: true,
        emailSent: mailRes.ok,
        emailError: mailRes.ok ? '' : mailRes.error || 'Gagal mengirim email.',
      });
    }

    if (action === 'rejected') {
      const reasonBlock = rejectReason
        ? `<p style="margin:12px 0;padding:12px 14px;background-color:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b;font-size:13px;"><strong>Alasan:</strong> ${escapeHtml(rejectReason)}</p>`
        : '';
      const mailRes = await sendMailRaw({
        to: email,
        replyTo: adminEmail,
        subject: `Permintaan Meeting Ditolak — ${scheduleLabel}`,
        html: renderShell(
          'Permintaan meeting belum bisa diterima',
          'ditolak',
          `<p style="margin:0 0 12px;">Halo ${escapeHtml(name)},</p>
           <p style="margin:0 0 12px;">Maaf, permintaan meeting pada jadwal berikut belum dapat diterima saat ini.</p>
           ${renderCard(scheduleLabel, durationMinutes, topic)}
           ${reasonBlock}
           <p style="margin:12px 0 8px;">Kamu tetap bisa memilih jadwal lain yang tersedia:</p>
           <div>${renderBtn('Pilih Jadwal Lain', rebookUrl, true)} ${renderBtn('Lihat Detail', bookingUrl, false)}</div>`,
          'Terima kasih sudah menghubungi Jason.'
        ),
        text: `Halo ${name},\n\nMaaf, permintaan meeting belum dapat diterima.\nJadwal: ${scheduleLabel}\nTopik: ${topic}\n${rejectReason ? `Alasan: ${rejectReason}\n` : ''}\nPilih jadwal lain: ${rebookUrl}`,
      });
      return res.status(200).json({
        ok: true,
        emailSent: mailRes.ok,
        emailError: mailRes.ok ? '' : mailRes.error || 'Gagal mengirim email.',
      });
    }

    // cancelled-by-admin
    const mailRes = await sendMailRaw({
      to: email,
      replyTo: adminEmail,
      subject: `Meeting Dibatalkan — ${scheduleLabel}`,
      html: renderShell(
        'Meeting dibatalkan',
        'dibatalkan',
        `<p style="margin:0 0 12px;">Halo ${escapeHtml(name)},</p>
         <p style="margin:0 0 12px;">Mohon maaf, jadwal meeting berikut harus dibatalkan oleh Jason.</p>
         ${renderCard(scheduleLabel, durationMinutes, topic)}
         <p style="margin:0 0 8px;">File pembatalan kalender (.ics) terlampir agar event di kalendermu otomatis diperbarui.</p>
         <div>${renderBtn('Pilih Jadwal Baru', rebookUrl, true)}</div>`,
        'Email ini dikirim otomatis dari jayss.id.'
      ),
      text: `Halo ${name},\n\nMohon maaf, jadwal meeting harus dibatalkan oleh Jason.\nJadwal: ${scheduleLabel}\nTopik: ${topic}\n\nJadwalkan ulang: ${rebookUrl}`,
      ical: {
        filename: 'meeting-cancelled.ics',
        content: buildIcs(
          { token, name, email, topic, slotUtc, durationMinutes, timezone, meetingLink, mailFrom },
          'CANCEL',
          Math.max(2, Math.floor(Date.now() / 1000) % 10000)
        ),
        method: 'CANCEL',
      },
    });
    return res.status(200).json({
      ok: true,
      emailSent: mailRes.ok,
      emailError: mailRes.ok ? '' : mailRes.error || 'Gagal mengirim email.',
    });
  } catch (err) {
    console.error('[send-booking-email unhandled]:', err);
    return res.status(200).json({
      ok: true,
      emailSent: false,
      emailError: err instanceof Error ? err.message.slice(0, 300) : 'Email endpoint runtime error.',
    });
  }
}
