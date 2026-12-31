import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import {
  cancelMeetingBookingByToken,
  confirmMeetingRequestByToken,
  createMeetingBooking,
  DEFAULT_BOOKING_TIMEZONE,
  DEFAULT_MEETING_DURATION_MINUTES,
  formatDateKey,
  getNowInGmt7,
  isSlotInPastGmt7,
  MEETING_TIME_SLOTS,
  MeetingRequestStatus,
  MeetingSlotTakenError,
  PublicMeetingBooking,
  slotToUtcIso,
  subscribeBookedSlotsForDate,
  subscribeMeetingBookingByToken,
  triggerBookingEmail,
} from '../lib/firestoreMeetings';

interface BookingPageProps {
  token?: string;
  onNavigate?: (path: string) => void;
}

const MONTH_NAMES = [
  'januari', 'februari', 'maret', 'april', 'mei', 'juni',
  'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
];

const WEEKDAY_LABELS = ['sen', 'sel', 'rab', 'kam', 'jum', 'sab', 'min'];

const STEPS = ['confirm', 'review', 'meet'] as const;

const STATUS_VIEW: Record<
  MeetingRequestStatus,
  { step: number; title: string; sub: string; icon: React.ReactNode }
> = {
  confirm: {
    step: 0,
    title: 'still up for it?',
    sub: 'confirm your request so i can review it.',
    icon: (
      <>
        <path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.700" />
        <path d="M12 18h.01" />
      </>
    ),
  },
  pending: {
    step: 1,
    title: 'in review.',
    sub: "got it. i'll email you once i decide.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  confirmed: {
    step: 2,
    title: "you're booked.",
    sub: 'here is everything you need. see you there.',
    icon: <path d="M5 13l4 4 10-10" />,
  },
  rejected: {
    step: 1,
    title: "can't make it.",
    sub: "i'm not available at that time.",
    icon: <path d="M7 7l10 10M17 7L7 17" />,
  },
  cancelled: {
    step: 0,
    title: 'booking cancelled.',
    sub: 'you can pick another time anytime.',
    icon: <path d="M5 12h14" />,
  },
};

function isSameDay(a: Date | null, b: Date): boolean {
  if (!a) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isWeekday(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

function getSafeMeetingUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatIcsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function escapeIcsValue(raw: string): string {
  return String(raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatFormSchedule(slotUtc: string, durationMinutes: number, timezone: string): string {
  const start = new Date(slotUtc);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const tz = timezone || DEFAULT_BOOKING_TIMEZONE;
  const dateStr = start.toLocaleDateString('id-ID', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const startStr = start
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  const endStr = end
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  const tzLabel = tz === 'Asia/Jakarta' ? 'WIB (Asia/Jakarta)' : tz;
  return `${dateStr} · ${startStr}–${endStr} ${tzLabel}`;
}

export const BookingPage: React.FC<BookingPageProps> = ({ token, onNavigate }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [token]);

  const go = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  if (token) {
    return <BookingStatusView token={token} onGo={go} />;
  }

  return <BookingFormView onCreated={(newToken) => go(`/book/${newToken}`)} />;
};

const BookingStatusView: React.FC<{ token: string; onGo: (path: string) => void }> = ({
  token,
  onGo,
}) => {
  const [booking, setBooking] = useState<PublicMeetingBooking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<'confirm' | 'cancel' | null>(null);
  const [cancelArmed, setCancelArmed] = useState(false);
  const [copyLabel, setCopyLabel] = useState('copy link');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setCancelArmed(false);

    const unsubscribe = subscribeMeetingBookingByToken(
      token,
      (docData) => {
        setBooking(docData);
        setIsLoading(false);
        if (!docData) {
          setError('booking not found or link expired.');
        } else {
          setError(null);
        }
      },
      () => {
        setIsLoading(false);
        setError('unable to load booking details.');
      }
    );

    return () => {
      unsubscribe();
    };
  }, [token]);

  // Countdown ticker every 1s when confirmed
  useEffect(() => {
    if (!booking || booking.status !== 'confirmed') return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [booking?.status, booking?.slotUtc]);

  const handleConfirmRequest = async () => {
    if (!booking) return;
    setActionBusy('confirm');
    setError(null);
    try {
      const updated = await confirmMeetingRequestByToken(booking.token);
      setBooking(updated);
      void triggerBookingEmail({
        action: 'user-confirmed-request',
        token: updated.token,
        name: updated.name,
        topic: updated.topic,
        slotUtc: updated.slotUtc,
        durationMinutes: updated.durationMinutes,
        timezone: updated.timezone,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'failed to update booking status.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCancelBooking = async () => {
    if (!booking) return;
    setActionBusy('cancel');
    setError(null);
    try {
      const updated = await cancelMeetingBookingByToken(booking.token);
      setBooking(updated);
      setCancelArmed(false);
      void triggerBookingEmail({
        action: 'cancelled-by-user',
        token: updated.token,
        name: updated.name,
        topic: updated.topic,
        slotUtc: updated.slotUtc,
        durationMinutes: updated.durationMinutes,
        timezone: updated.timezone,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'failed to cancel booking.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyLabel('copied ✓');
      window.setTimeout(() => setCopyLabel('copy link'), 2200);
    } catch {
      setCopyLabel("couldn't copy");
    }
  };

  const startDate = useMemo(
    () => (booking ? new Date(booking.slotUtc) : null),
    [booking?.slotUtc]
  );
  const endDate = useMemo(() => {
    if (!startDate || !booking) return null;
    const mins = booking.durationMinutes || DEFAULT_MEETING_DURATION_MINUTES;
    return new Date(startDate.getTime() + mins * 60_000);
  }, [startDate, booking?.durationMinutes]);

  const dateParts = useMemo(() => {
    if (!startDate || !booking || Number.isNaN(startDate.getTime())) {
      return { day: '--', month: '---', weekday: '---', time: '--:--', tzLabel: 'gmt+7' };
    }
    const tz = booking.timezone || DEFAULT_BOOKING_TIMEZONE;
    const fmt = (opts: Intl.DateTimeFormatOptions) =>
      startDate.toLocaleString('en-GB', { timeZone: tz, ...opts }).toLowerCase();
    return {
      day: fmt({ day: 'numeric' }),
      month: fmt({ month: 'short' }),
      weekday: fmt({ weekday: 'long' }),
      time: fmt({ hour: '2-digit', minute: '2-digit', hour12: false }),
      tzLabel: tz === 'Asia/Jakarta' ? 'gmt+7' : tz.toLowerCase(),
    };
  }, [startDate, booking]);

  const countdown = useMemo(() => {
    if (!startDate || Number.isNaN(startDate.getTime())) {
      return [
        { label: 'days', value: '00' },
        { label: 'hours', value: '00' },
        { label: 'min', value: '00' },
        { label: 'sec', value: '00' },
      ];
    }
    const totalSec = Math.max(0, Math.floor((startDate.getTime() - nowMs) / 1000));
    const parts = [
      Math.floor(totalSec / 86400),
      Math.floor(totalSec / 3600) % 24,
      Math.floor(totalSec / 60) % 60,
      totalSec % 60,
    ];
    return ['days', 'hours', 'min', 'sec'].map((label, idx) => ({
      label,
      value: String(parts[idx]).padStart(2, '0'),
    }));
  }, [startDate, nowMs]);

  const safeMeetUrl = booking ? getSafeMeetingUrl(booking.meetingLink) : null;

  const googleCalendarUrl = useMemo(() => {
    if (!startDate || !endDate || !booking) return '#';
    const details = safeMeetUrl
      ? `${safeMeetUrl}\n\n${booking.topic}`
      : booking.topic;
    return (
      'https://calendar.google.com/calendar/render?' +
      new URLSearchParams({
        action: 'TEMPLATE',
        text: 'meeting with jason',
        dates: `${formatIcsStamp(startDate)}/${formatIcsStamp(endDate)}`,
        details,
      }).toString()
    );
  }, [startDate, endDate, booking, safeMeetUrl]);

  const handleDownloadIcs = () => {
    if (!startDate || !endDate || !booking) return;
    const desc = [safeMeetUrl, booking.topic ? `Topic: ${booking.topic}` : '']
      .filter(Boolean)
      .join('\n');
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//jayss.id//booking//EN',
      'BEGIN:VEVENT',
      `UID:${booking.token}@jayss.id`,
      `DTSTAMP:${formatIcsStamp(new Date())}`,
      `DTSTART:${formatIcsStamp(startDate)}`,
      `DTEND:${formatIcsStamp(endDate)}`,
      'SUMMARY:meeting with jason',
      `DESCRIPTION:${escapeIcsValue(desc)}`,
      safeMeetUrl ? `LOCATION:${escapeIcsValue(safeMeetUrl)}` : '',
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      'DESCRIPTION:meeting in 30 minutes',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].filter(Boolean);

    const blob = new Blob([`${icsLines.join('\r\n')}\r\n`], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meeting.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const viewMeta = booking ? STATUS_VIEW[booking.status] : STATUS_VIEW.confirm;
  const subText =
    booking?.status === 'rejected'
      ? booking.rejectReason || STATUS_VIEW.rejected.sub
      : viewMeta.sub;

  return (
    <div className="bk-page" data-s={booking?.status || 'confirm'}>
      <main className="bk-main">
        <div className="bk-top">
          <span>[your booking]</span>
          <span>jayss.id</span>
        </div>

        <section className="bk-card">
          <div className="bk-steps" role="group" aria-label="Booking progress">
            {STEPS.map((label, idx) => {
              const s = booking?.status || 'confirm';
              const isDone = idx < viewMeta.step || s === 'confirmed';
              const isNow = idx === viewMeta.step && s !== 'confirmed';
              const cls = `bk-step${isDone ? ' done' : isNow ? ' now' : ''}`;
              return (
                <div key={label} className={cls}>
                  {label}
                </div>
              );
            })}
          </div>

          {isLoading ? (
            <div className="bk-view flex items-center gap-3 text-sm text-zinc-500 py-10">
              <Loader2 size={16} className="animate-spin" />
              <span>loading your booking…</span>
            </div>
          ) : !booking ? (
            <div className="bk-view">
              <svg className="bk-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14" />
              </svg>
              <div>
                <h1 className="bk-title">not found.</h1>
                <p className="bk-sub">{error || 'booking not found or link expired.'}</p>
              </div>
              <div className="bk-acts">
                <button
                  type="button"
                  onClick={() => onGo('/contact')}
                  className="bk-btn main"
                >
                  pick another time
                </button>
              </div>
            </div>
          ) : (
            <div key={booking.status} className="bk-view" aria-live="polite">
              <svg className="bk-icon" viewBox="0 0 24 24" aria-hidden="true">
                {viewMeta.icon}
              </svg>

              <div>
                <h1 className="bk-title">{viewMeta.title}</h1>
                <p className="bk-sub">{subText}</p>
              </div>

              <div className="bk-date">
                <div className="bk-date-badge">
                  <span>{dateParts.day}</span>
                  <small>{dateParts.month}</small>
                </div>
                <div className="bk-date-meta">
                  <div>{dateParts.weekday}</div>
                  <span>
                    {dateParts.time} ({dateParts.tzLabel})
                  </span>
                </div>
              </div>

              <dl className="bk-dl">
                <dt>with</dt>
                <dd>jason</dd>
                <dt>name</dt>
                <dd>{booking.name}</dd>
                <dt>topic</dt>
                <dd>{booking.topic}</dd>
              </dl>

              {booking.status === 'confirmed' && (
                <div className="bk-count" role="timer" aria-label="Time until meeting">
                  {countdown.map((item) => (
                    <div key={item.label}>
                      {item.value}
                      <small>{item.label}</small>
                    </div>
                  ))}
                </div>
              )}

              {error && <p className="bk-error">{error}</p>}

              <div className="bk-acts">
                {booking.status === 'confirm' && (
                  <>
                    <button
                      type="button"
                      disabled={actionBusy !== null}
                      onClick={handleConfirmRequest}
                      className="bk-btn main"
                    >
                      {actionBusy === 'confirm' ? 'sending…' : "yes, i'll be there"}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy !== null}
                      onClick={handleCancelBooking}
                      className="bk-btn"
                    >
                      {actionBusy === 'cancel' ? 'sending…' : 'no, cancel it'}
                    </button>
                  </>
                )}

                {booking.status === 'pending' && (
                  <button
                    type="button"
                    disabled={actionBusy !== null}
                    onClick={() => {
                      if (cancelArmed) {
                        void handleCancelBooking();
                      } else {
                        setCancelArmed(true);
                      }
                    }}
                    className="bk-btn quiet"
                  >
                    {actionBusy === 'cancel'
                      ? 'sending…'
                      : cancelArmed
                      ? 'tap again to cancel'
                      : 'cancel booking'}
                  </button>
                )}

                {booking.status === 'confirmed' && (
                  <>
                    {safeMeetUrl ? (
                      <a
                        href={safeMeetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bk-btn main"
                      >
                        join meeting
                      </a>
                    ) : (
                      <button type="button" disabled className="bk-btn main">
                        meeting link pending
                      </button>
                    )}
                    <a
                      href={googleCalendarUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bk-btn"
                    >
                      add to google calendar
                    </a>
                    <button type="button" onClick={handleDownloadIcs} className="bk-btn">
                      apple / outlook (.ics)
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy !== null}
                      onClick={() => {
                        if (cancelArmed) {
                          void handleCancelBooking();
                        } else {
                          setCancelArmed(true);
                        }
                      }}
                      className="bk-btn quiet"
                    >
                      {actionBusy === 'cancel'
                        ? 'sending…'
                        : cancelArmed
                        ? 'tap again to cancel'
                        : 'cancel booking'}
                    </button>
                  </>
                )}

                {(booking.status === 'rejected' || booking.status === 'cancelled') && (
                  <button
                    type="button"
                    onClick={() => onGo('/contact')}
                    className="bk-btn main"
                  >
                    pick another time
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        <div className="bk-foot">
          <span>keep this link private.</span>
          <button type="button" onClick={handleCopyLink}>
            {copyLabel}
          </button>
        </div>
      </main>
    </div>
  );
};

const BookingFormView: React.FC<{ onCreated: (token: string) => void }> = ({ onCreated }) => {
  const today = useMemo(() => {
    const now = getNowInGmt7();
    return new Date(now.year, now.month, now.day);
  }, []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [bookedTimes, setBookedTimes] = useState<Set<string>>(() => new Set());
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const durationMinutes = DEFAULT_MEETING_DURATION_MINUTES;
  const timezone = DEFAULT_BOOKING_TIMEZONE;
  const selectedDateKey = selectedDate ? formatDateKey(selectedDate) : null;

  useEffect(() => {
    if (!selectedDateKey) {
      setBookedTimes(new Set());
      setIsLoadingSlots(false);
      return;
    }

    setIsLoadingSlots(true);
    const unsubscribe = subscribeBookedSlotsForDate(
      selectedDateKey,
      (next) => {
        setBookedTimes(next);
        setIsLoadingSlots(false);
        setSelectedTime((cur) => (cur && next.has(cur) ? null : cur));
      },
      () => {
        setIsLoadingSlots(false);
        setErrorMessage('Gagal memuat ketersediaan jadwal. Coba pilih tanggal lagi.');
      }
    );

    return () => {
      unsubscribe();
    };
  }, [selectedDateKey]);

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const days = new Date(viewYear, viewMonth + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const cells: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < offset; i++) cells.push({ date: null, key: `e-${i}` });
    for (let d = 1; d <= days; d++) {
      cells.push({ date: new Date(viewYear, viewMonth, d), key: `${viewYear}-${viewMonth}-${d}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const canGoPrev =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth > today.getMonth());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (honeypot.trim()) {
      return;
    }

    if (!selectedDateKey || !selectedTime) {
      setErrorMessage('Pilih tanggal dan jam meeting terlebih dahulu.');
      return;
    }

    if (isSlotInPastGmt7(selectedDateKey, selectedTime)) {
      setErrorMessage('Jadwal yang dipilih sudah lewat. Silakan pilih jam lain.');
      setSelectedTime(null);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createMeetingBooking({
        name,
        email,
        topic,
        dateKey: selectedDateKey,
        timeSlot: selectedTime,
        durationMinutes,
        timezone,
      });

      void triggerBookingEmail({
        action: 'created',
        token: created.token,
        name: created.name,
        email: email.trim().toLowerCase(),
        topic: created.topic,
        slotUtc: created.slotUtc,
        durationMinutes: created.durationMinutes,
        timezone: created.timezone,
        honeypot,
      });

      onCreated(created.token);
    } catch (err) {
      if (err instanceof MeetingSlotTakenError) {
        setBookedTimes((prev) => new Set(prev).add(selectedTime));
        setSelectedTime(null);
        setErrorMessage('Maaf, jam ini baru saja dibooking orang lain. Silakan pilih jam lain.');
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Gagal membuat booking. Silakan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const tzLabel = timezone === 'Asia/Jakarta' ? 'WIB (Asia/Jakarta)' : timezone;

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-24 sm:pt-28 pb-16 px-6 sm:px-10 md:px-14 max-w-[1160px] mx-auto transition-colors duration-200">
      <ScrollReveal distance={20}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start py-6 sm:py-10">
          {/* Left: Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 tracking-wider lowercase">
                [booking meeting]
              </div>
              <h1 className="text-2xl sm:text-3xl font-medium text-zinc-900 dark:text-zinc-100 tracking-tight">
                Jadwalkan meeting
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Durasi {durationMinutes} menit · Senin–Jumat · zona waktu {tzLabel}. Setelah dikirim, kamu langsung mendapat halaman konfirmasi & status booking pribadi.
              </p>
            </div>

            <div className="hidden" aria-hidden="true">
              <label htmlFor="booking-website">Website</label>
              <input
                id="booking-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">nama</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="w-full px-3.5 py-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-900 dark:focus:border-zinc-300 transition-colors"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">email</span>
                <input
                  type="email"
                  required
                  maxLength={180}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-900 dark:focus:border-zinc-300 transition-colors"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">topik</span>
                <textarea
                  required
                  minLength={3}
                  maxLength={1000}
                  rows={4}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ceritakan singkat hal yang ingin dibahas..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-zinc-900 dark:focus:border-zinc-300 transition-colors resize-none"
                />
              </label>
            </div>

            {selectedDateKey && selectedTime && (
              <div className="text-xs font-mono-code text-zinc-600 dark:text-zinc-300 bg-zinc-100/80 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-md px-3.5 py-2.5">
                Dipilih:{' '}
                <span className="text-zinc-900 dark:text-white font-medium">
                  {formatFormSchedule(slotToUtcIso(selectedDateKey, selectedTime), durationMinutes, timezone)}
                </span>
              </div>
            )}

            {errorMessage && (
              <p className="text-xs font-mono-code text-rose-600 dark:text-rose-400">{errorMessage}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !selectedDateKey || !selectedTime}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              <span>{isSubmitting ? 'Menyimpan booking...' : 'Ajukan jadwal meeting'}</span>
            </button>
          </form>

          {/* Right: Calendar & Slots */}
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 tracking-wider lowercase">
              [pilih tanggal & jam]
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-6">
              <div className="w-full max-w-[270px] space-y-5 shrink-0">
                <div className="flex items-center justify-between text-sm text-zinc-800 dark:text-zinc-200 lowercase">
                  <button
                    type="button"
                    disabled={!canGoPrev}
                    onClick={() => {
                      if (!canGoPrev) return;
                      if (viewMonth === 0) {
                        setViewYear((y) => y - 1);
                        setViewMonth(11);
                      } else {
                        setViewMonth((m) => m - 1);
                      }
                    }}
                    className={`p-1 rounded-md ${canGoPrev ? 'hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer' : 'text-zinc-300 dark:text-zinc-700 cursor-not-allowed'}`}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="font-medium">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (viewMonth === 11) {
                        setViewYear((y) => y + 1);
                        setViewMonth(0);
                      } else {
                        setViewMonth((m) => m + 1);
                      }
                    }}
                    className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-y-2 text-center text-[11px] lowercase">
                  {WEEKDAY_LABELS.map((label, idx) => (
                    <div key={label} className={idx >= 5 ? 'text-zinc-300 dark:text-zinc-700' : 'text-zinc-500 dark:text-zinc-400'}>
                      {label}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-2 gap-x-1 text-center text-xs tabular-nums">
                  {calendarCells.map((cell) => {
                    if (!cell.date) return <div key={cell.key} className="h-8" />;
                    const date = cell.date;
                    const disabled = date.getTime() < today.getTime() || !isWeekday(date);
                    const selected = isSameDay(selectedDate, date);
                    const isTodayCell = isSameDay(today, date);
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedDate(date);
                          setSelectedTime(null);
                          setErrorMessage(null);
                        }}
                        className={`h-8 w-full rounded-[4px] flex items-center justify-center gap-0.5 transition-colors ${
                          selected
                            ? 'bg-[#86efac] text-zinc-950 font-semibold cursor-pointer'
                            : disabled
                            ? 'text-zinc-300 dark:text-zinc-700 cursor-not-allowed'
                            : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer'
                        }`}
                      >
                        {isTodayCell && (
                          <span className={`w-1 h-1 rounded-full ${selected ? 'bg-zinc-950' : 'bg-emerald-500'}`} />
                        )}
                        <span>{date.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full sm:w-[164px] flex flex-col gap-2 shrink-0">
                <div className="flex items-center justify-between text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase">
                  <span>wib (gmt+7)</span>
                  {isLoadingSlots && <Loader2 size={11} className="animate-spin" />}
                </div>
                <div
                  data-lenis-prevent
                  data-lenis-prevent-wheel
                  data-lenis-prevent-touch
                  onWheel={(e) => e.stopPropagation()}
                  className="meeting-slots-scroll grid grid-cols-4 sm:grid-cols-2 gap-1.5 max-h-[252px] overflow-y-auto overscroll-contain pr-2"
                >
                  {MEETING_TIME_SLOTS.map((slot) => {
                    const isBooked = Boolean(selectedDateKey && bookedTimes.has(slot));
                    const isPast = Boolean(selectedDateKey && isSlotInPastGmt7(selectedDateKey, slot));
                    const disabled = !selectedDateKey || isBooked || isPast;
                    const active = Boolean(selectedDateKey && selectedTime === slot && !disabled);
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedTime(slot);
                          setErrorMessage(null);
                        }}
                        className={`px-2 py-1.5 rounded-[4px] text-[11px] font-mono-code tabular-nums text-center transition-colors ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium cursor-pointer'
                            : isBooked
                            ? 'bg-zinc-100 dark:bg-zinc-900/70 text-zinc-300 dark:text-zinc-600 line-through cursor-not-allowed'
                            : disabled
                            ? 'bg-zinc-100/80 dark:bg-zinc-900/60 text-zinc-300 dark:text-zinc-600 cursor-not-allowed'
                            : 'bg-zinc-200/75 dark:bg-zinc-800/80 hover:bg-zinc-300/80 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200 cursor-pointer'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
};
