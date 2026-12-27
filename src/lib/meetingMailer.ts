import nodemailer from 'nodemailer';

export type BookingEmailStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

export interface MeetingEmailBooking {
  id: string;
  token: string;
  name: string;
  email: string;
  topic: string;
  slotUtc: string;
  durationMinutes: number;
  timezone: string;
  status: BookingEmailStatus;
  meetingLink: string;
  rejectReason: string;
  updatedAt: string;
}

export interface EmailSendResult {
  ok: boolean;
  error?: string;
}

export function getMeetingConfig() {
  const durationRaw = Number(process.env.MEETING_DURATION_MINUTES || '30');
  const durationMinutes =
    Number.isFinite(durationRaw) && durationRaw >= 15 && durationRaw <= 240
      ? Math.round(durationRaw)
      : 30;
  const rawTz = (process.env.BOOKING_TIMEZONE || 'Asia/Jakarta').trim() || 'Asia/Jakarta';
  let timezone = 'Asia/Jakarta';
  try {
    Intl.DateTimeFormat('id-ID', { timeZone: rawTz });
    timezone = rawTz;
  } catch {
    timezone = 'Asia/Jakarta';
  }
  const appUrl = (process.env.APP_URL || 'https://jayss.id').trim().replace(/\/+$/, '');
  const adminEmail = (process.env.ADMIN_EMAIL || 'hello@itsjason.my.id').trim();
  const mailFrom = (process.env.MAIL_FROM || process.env.SMTP_USER || adminEmail).trim();

  return { durationMinutes, timezone, appUrl, adminEmail, mailFrom };
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function sanitizeHttpUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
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

export function formatScheduleLabel(slotUtc: string, durationMinutes: number, timezone: string): string {
  const start = new Date(slotUtc);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const datePart = start.toLocaleDateString('id-ID', {
    timeZone: timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const startTime = start.toLocaleTimeString('id-ID', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).replace('.', ':');
  const endTime = end.toLocaleTimeString('id-ID', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).replace('.', ':');
  const tzLabel = timezone === 'Asia/Jakarta' ? 'WIB (Asia/Jakarta)' : timezone;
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

export function buildMeetingIcs(
  booking: MeetingEmailBooking,
  mode: 'REQUEST' | 'CANCEL',
  sequence = 0
): string {
  const start = new Date(booking.slotUtc);
  const end = new Date(start.getTime() + booking.durationMinutes * 60_000);
  const { mailFrom } = getMeetingConfig();
  const safeOrganizer = mailFrom.match(/<([^>]+)>/)?.[1] || mailFrom;
  const safeLink = sanitizeHttpUrl(booking.meetingLink);

  const descriptionLines = [
    `Topik: ${booking.topic}`,
    safeLink && mode === 'REQUEST' ? `Link Meeting: ${safeLink}` : '',
    `Zona waktu: ${booking.timezone}`,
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
    `UID:${booking.id}@jayss.id`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${mode === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'}`,
    `SUMMARY:${escapeIcsText(`Meeting: ${booking.topic.slice(0, 80)}`)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines)}`,
    safeLink && mode === 'REQUEST' ? `LOCATION:${escapeIcsText(safeLink)}` : '',
    `ORGANIZER;CN=Jason:mailto:${escapeIcsText(safeOrganizer)}`,
    `ATTENDEE;CN=${escapeIcsText(booking.name)};RSVP=TRUE:mailto:${escapeIcsText(booking.email)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return `${lines.join('\r\n')}\r\n`;
}

function getSmtpTransporter() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const isGmailUser = user.toLowerCase().endsWith('@gmail.com');
  const host = (process.env.SMTP_HOST || (isGmailUser ? 'smtp.gmail.com' : '')).trim();
  const defaultPort = isGmailUser && !process.env.SMTP_HOST ? '465' : '587';
  const port = Number(process.env.SMTP_PORT || defaultPort);

  if (!host || !user || !pass || !Number.isFinite(port)) {
    return {
      transporter: null,
      error: 'Konfigurasi SMTP belum lengkap (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS).',
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  return { transporter, error: null };
}

function renderEmailShell(title: string, badge: string, bodyHtml: string, footerNote: string): string {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:28px 28px 20px;border-bottom:1px solid #f4f4f5;">
              <div style="font-size:12px;letter-spacing:0.06em;color:#71717a;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;margin-bottom:8px;">[${escapeHtml(badge)}]</div>
              <h1 style="margin:0;font-size:20px;font-weight:600;line-height:1.35;color:#09090b;">${escapeHtml(title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;font-size:14px;line-height:1.65;color:#27272a;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#fafafa;border-top:1px solid #f4f4f5;font-size:12px;color:#71717a;line-height:1.5;">
              ${escapeHtml(footerNote)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderScheduleCardHtml(booking: MeetingEmailBooking, scheduleLabel: string): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#fafafa;border:1px solid #e4e4e7;border-radius:8px;">
    <tr>
      <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#27272a;">
        <div><strong>Jadwal:</strong> ${escapeHtml(scheduleLabel)}</div>
        <div><strong>Durasi:</strong> ${escapeHtml(String(booking.durationMinutes))} menit</div>
        <div><strong>Topik:</strong> ${escapeHtml(booking.topic)}</div>
      </td>
    </tr>
  </table>`;
}

function renderButtonHtml(label: string, href: string, primary = true): string {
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
}): Promise<EmailSendResult> {
  const { transporter, error: configError } = getSmtpTransporter();
  if (!transporter) {
    console.warn('[MeetingMailer] Skipped sending email:', configError);
    return { ok: false, error: configError || 'SMTP tidak dikonfigurasi.' };
  }

  const { mailFrom } = getMeetingConfig();
  try {
    await transporter.sendMail({
      from: mailFrom,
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
    console.error('[MeetingMailer] Send failed:', msg);
    return { ok: false, error: msg.slice(0, 400) };
  }
}

export async function sendBookingCreatedEmails(
  booking: MeetingEmailBooking
): Promise<{ userResult: EmailSendResult; adminResult: EmailSendResult }> {
  const { appUrl, adminEmail } = getMeetingConfig();
  const bookingUrl = `${appUrl}/book/${booking.token}`;
  const adminUrl = `${appUrl}/admin/bookings`;
  const scheduleLabel = formatScheduleLabel(booking.slotUtc, booking.durationMinutes, booking.timezone);

  const userHtml = renderEmailShell(
    'Permintaan meeting diterima',
    'menunggu konfirmasi',
    `<p style="margin:0 0 12px;">Halo ${escapeHtml(booking.name)},</p>
     <p style="margin:0 0 12px;">Permintaan booking meeting kamu sudah kami terima dan sedang menunggu konfirmasi dari Jason.</p>
     ${renderScheduleCardHtml(booking, scheduleLabel)}
     <p style="margin:0 0 12px;">Simpan link di bawah ini untuk memantau status terbaru, melihat link meeting setelah dikonfirmasi, atau membatalkan jadwal kapan saja:</p>
     <div>${renderButtonHtml('Lihat Status Booking', bookingUrl, true)}</div>
     <p style="margin:14px 0 0;font-size:12px;color:#71717a;word-break:break-all;">Atau buka: ${escapeHtml(bookingUrl)}</p>`,
    'Email ini dikirim otomatis dari jayss.id. Tidak perlu membalas langsung jika tidak ada pertanyaan tambahan.'
  );

  const userText = [
    `Halo ${booking.name},`,
    '',
    'Permintaan booking meeting kamu sudah diterima dan sedang menunggu konfirmasi.',
    `Jadwal: ${scheduleLabel}`,
    `Durasi: ${booking.durationMinutes} menit`,
    `Topik: ${booking.topic}`,
    '',
    `Lihat status atau batalkan jadwal di: ${bookingUrl}`,
  ].join('\n');

  const adminHtml = renderEmailShell(
    `Booking baru dari ${booking.name}`,
    'notifikasi admin',
    `<p style="margin:0 0 12px;">Ada permintaan meeting baru yang perlu ditinjau:</p>
     ${renderScheduleCardHtml(booking, scheduleLabel)}
     <p style="margin:0 0 12px;"><strong>Nama:</strong> ${escapeHtml(booking.name)}<br/><strong>Email:</strong> ${escapeHtml(booking.email)}</p>
     <div>${renderButtonHtml('Buka Dashboard Admin', adminUrl, true)} ${renderButtonHtml('Lihat Halaman User', bookingUrl, false)}</div>`,
    'Notifikasi internal dashboard booking jayss.id.'
  );

  const adminText = [
    `Booking meeting baru dari ${booking.name} (${booking.email})`,
    `Jadwal: ${scheduleLabel}`,
    `Durasi: ${booking.durationMinutes} menit`,
    `Topik: ${booking.topic}`,
    '',
    `Tinjau di dashboard admin: ${adminUrl}`,
  ].join('\n');

  const [userResult, adminResult] = await Promise.all([
    sendMailRaw({
      to: booking.email,
      replyTo: adminEmail,
      subject: `Permintaan meeting diterima — ${scheduleLabel}`,
      html: userHtml,
      text: userText,
    }),
    sendMailRaw({
      to: adminEmail,
      replyTo: booking.email,
      subject: `[Booking Baru] ${booking.name} — ${scheduleLabel}`,
      html: adminHtml,
      text: adminText,
    }),
  ]);

  return { userResult, adminResult };
}

export async function sendBookingConfirmedEmail(
  booking: MeetingEmailBooking,
  isLinkUpdate = false
): Promise<EmailSendResult> {
  const { appUrl, adminEmail } = getMeetingConfig();
  const bookingUrl = `${appUrl}/book/${booking.token}`;
  const scheduleLabel = formatScheduleLabel(booking.slotUtc, booking.durationMinutes, booking.timezone);
  const safeLink = sanitizeHttpUrl(booking.meetingLink);
  const sequence = isLinkUpdate ? Math.max(1, Math.floor(Date.now() / 1000) % 10000) : 0;

  const title = isLinkUpdate ? 'Link meeting diperbarui' : 'Meeting kamu sudah dikonfirmasi';
  const badge = isLinkUpdate ? 'update link' : 'dikonfirmasi';
  const intro = isLinkUpdate
    ? 'Link meeting untuk jadwal kamu sudah diperbarui. Pastikan kamu menggunakan tautan terbaru di bawah ini.'
    : 'Kabar baik — permintaan meeting kamu sudah dikonfirmasi! File kalender (.ics) terlampir agar bisa langsung disimpan ke Google Calendar / Apple Calendar / Outlook.';

  const html = renderEmailShell(
    title,
    badge,
    `<p style="margin:0 0 12px;">Halo ${escapeHtml(booking.name)},</p>
     <p style="margin:0 0 12px;">${escapeHtml(intro)}</p>
     ${renderScheduleCardHtml(booking, scheduleLabel)}
     ${safeLink ? `<p style="margin:0 0 8px;"><strong>Link Meeting:</strong> <a href="${escapeHtml(safeLink)}" style="color:#09090b;word-break:break-all;">${escapeHtml(safeLink)}</a></p>` : ''}
     <div>
       ${safeLink ? renderButtonHtml('Join Meeting', safeLink, true) : ''}
       ${renderButtonHtml('Detail Booking', bookingUrl, !safeLink)}
     </div>`,
    'Gunakan tombol Detail Booking kapan saja jika kamu perlu mengecek ulang jadwal atau membatalkan meeting.'
  );

  const text = [
    `Halo ${booking.name},`,
    '',
    intro,
    `Jadwal: ${scheduleLabel}`,
    `Durasi: ${booking.durationMinutes} menit`,
    `Topik: ${booking.topic}`,
    safeLink ? `Link Meeting: ${safeLink}` : '',
    '',
    `Detail booking: ${bookingUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendMailRaw({
    to: booking.email,
    replyTo: adminEmail,
    subject: `${isLinkUpdate ? 'Update Link Meeting' : 'Meeting Dikonfirmasi'} — ${scheduleLabel}`,
    html,
    text,
    ical: {
      filename: isLinkUpdate ? 'meeting-updated.ics' : 'meeting-invite.ics',
      content: buildMeetingIcs(booking, 'REQUEST', sequence),
      method: 'REQUEST',
    },
  });
}

export async function sendBookingRejectedEmail(booking: MeetingEmailBooking): Promise<EmailSendResult> {
  const { appUrl, adminEmail } = getMeetingConfig();
  const rebookUrl = `${appUrl}/book`;
  const bookingUrl = `${appUrl}/book/${booking.token}`;
  const scheduleLabel = formatScheduleLabel(booking.slotUtc, booking.durationMinutes, booking.timezone);

  const reasonBlock = booking.rejectReason
    ? `<p style="margin:12px 0;padding:12px 14px;background-color:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b;font-size:13px;"><strong>Alasan:</strong> ${escapeHtml(booking.rejectReason)}</p>`
    : '';

  const html = renderEmailShell(
    'Permintaan meeting belum bisa diterima',
    'ditolak',
    `<p style="margin:0 0 12px;">Halo ${escapeHtml(booking.name)},</p>
     <p style="margin:0 0 12px;">Maaf, permintaan meeting pada jadwal berikut belum dapat diterima saat ini.</p>
     ${renderScheduleCardHtml(booking, scheduleLabel)}
     ${reasonBlock}
     <p style="margin:12px 0 8px;">Kamu tetap bisa memilih jadwal lain yang tersedia:</p>
     <div>
       ${renderButtonHtml('Pilih Jadwal Lain', rebookUrl, true)}
       ${renderButtonHtml('Lihat Detail', bookingUrl, false)}
     </div>`,
    'Terima kasih sudah menghubungi Jason.'
  );

  const text = [
    `Halo ${booking.name},`,
    '',
    'Maaf, permintaan meeting pada jadwal berikut belum dapat diterima saat ini.',
    `Jadwal: ${scheduleLabel}`,
    `Topik: ${booking.topic}`,
    booking.rejectReason ? `Alasan: ${booking.rejectReason}` : '',
    '',
    `Pilih jadwal lain: ${rebookUrl}`,
    `Detail booking: ${bookingUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  return sendMailRaw({
    to: booking.email,
    replyTo: adminEmail,
    subject: `Update permintaan meeting — ${scheduleLabel}`,
    html,
    text,
  });
}

export async function sendBookingCancelledEmail(
  booking: MeetingEmailBooking,
  cancelledBy: 'user' | 'admin'
): Promise<{ userResult: EmailSendResult; adminResult?: EmailSendResult }> {
  const { appUrl, adminEmail } = getMeetingConfig();
  const rebookUrl = `${appUrl}/book`;
  const adminUrl = `${appUrl}/admin/bookings`;
  const scheduleLabel = formatScheduleLabel(booking.slotUtc, booking.durationMinutes, booking.timezone);

  const intro =
    cancelledBy === 'user'
      ? 'Jadwal meeting kamu sudah berhasil dibatalkan sesuai permintaanmu.'
      : 'Mohon maaf, jadwal meeting berikut harus dibatalkan oleh Jason.';

  const userHtml = renderEmailShell(
    'Meeting dibatalkan',
    'dibatalkan',
    `<p style="margin:0 0 12px;">Halo ${escapeHtml(booking.name)},</p>
     <p style="margin:0 0 12px;">${escapeHtml(intro)}</p>
     ${renderScheduleCardHtml(booking, scheduleLabel)}
     <p style="margin:0 0 8px;">File pembatalan kalender (.ics) terlampir agar event di kalendermu otomatis diperbarui.</p>
     <div>${renderButtonHtml('Pilih Jadwal Baru', rebookUrl, true)}</div>`,
    'Email ini dikirim otomatis dari jayss.id.'
  );

  const userText = [
    `Halo ${booking.name},`,
    '',
    intro,
    `Jadwal: ${scheduleLabel}`,
    `Topik: ${booking.topic}`,
    '',
    `Ingin menjadwalkan ulang? ${rebookUrl}`,
  ].join('\n');

  const userResult = await sendMailRaw({
    to: booking.email,
    replyTo: adminEmail,
    subject: `Meeting Dibatalkan — ${scheduleLabel}`,
    html: userHtml,
    text: userText,
    ical: {
      filename: 'meeting-cancelled.ics',
      content: buildMeetingIcs(booking, 'CANCEL', Math.max(2, Math.floor(Date.now() / 1000) % 10000)),
      method: 'CANCEL',
    },
  });

  if (cancelledBy === 'user') {
    const adminHtml = renderEmailShell(
      `${booking.name} membatalkan meeting`,
      'dibatalkan user',
      `<p style="margin:0 0 12px;">Booking berikut telah dibatalkan oleh user, sehingga slot sudah kembali tersedia:</p>
       ${renderScheduleCardHtml(booking, scheduleLabel)}
       <div>${renderButtonHtml('Buka Dashboard Admin', adminUrl, true)}</div>`,
      'Notifikasi internal dashboard booking jayss.id.'
    );
    const adminText = [
      `${booking.name} (${booking.email}) membatalkan jadwal meeting.`,
      `Jadwal: ${scheduleLabel}`,
      `Topik: ${booking.topic}`,
      `Dashboard: ${adminUrl}`,
    ].join('\n');
    const adminResult = await sendMailRaw({
      to: adminEmail,
      replyTo: booking.email,
      subject: `[Dibatalkan] ${booking.name} — ${scheduleLabel}`,
      html: adminHtml,
      text: adminText,
    });
    return { userResult, adminResult };
  }

  return { userResult };
}
