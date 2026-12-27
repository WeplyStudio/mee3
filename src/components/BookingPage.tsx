import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarX,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import {
  formatDateKey,
  getNowInGmt7,
  isSlotInPastGmt7,
  MEETING_TIME_SLOTS,
  slotToUtcIso,
} from '../lib/firestoreMeetings';

type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

interface PublicBooking {
  id: string;
  name: string;
  topic: string;
  slotUtc: string;
  durationMinutes: number;
  timezone: string;
  status: BookingStatus;
  meetingLink: string;
  rejectReason: string;
  updatedAt: string;
  createdAt: string;
}

interface BookingPageProps {
  token?: string;
  onNavigate?: (path: string) => void;
}

const MONTH_NAMES = [
  'januari', 'februari', 'maret', 'april', 'mei', 'juni',
  'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
];

const WEEKDAY_LABELS = ['sen', 'sel', 'rab', 'kam', 'jum', 'sab', 'min'];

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

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatSchedule(slotUtc: string, durationMinutes: number, timezone: string): string {
  const start = new Date(slotUtc);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const tz = timezone || 'Asia/Jakarta';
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
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadBooking = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(token)}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as { ok?: boolean; booking?: PublicBooking; error?: string };
      if (!res.ok || !data.ok || !data.booking) {
        setBooking(null);
        setError(data.error || 'Booking tidak ditemukan.');
        return;
      }
      setBooking(data.booking);
    } catch {
      setError('Gagal memuat detail booking. Periksa koneksi dan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancel = async () => {
    setIsCancelling(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(token)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as { ok?: boolean; booking?: PublicBooking; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Gagal membatalkan booking.');
        return;
      }
      if (data.booking) setBooking(data.booking);
      setConfirmCancel(false);
    } catch {
      setError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/book/${token}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const statusMeta = booking
    ? {
        pending: {
          label: 'Menunggu konfirmasi',
          icon: <Clock size={16} className="text-amber-600 dark:text-amber-400" />,
          badgeClass: 'bg-amber-100/80 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
          desc: 'Permintaan meeting kamu sudah masuk. Kamu akan menerima email begitu Jason mengonfirmasi jadwal beserta link meeting.',
        },
        confirmed: {
          label: 'Terkonfirmasi',
          icon: <CalendarCheck size={16} className="text-emerald-600 dark:text-emerald-400" />,
          badgeClass: 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
          desc: 'Meeting kamu sudah dikonfirmasi. File undangan kalender (.ics) juga sudah dikirim ke emailmu.',
        },
        rejected: {
          label: 'Tidak dapat diterima',
          icon: <CalendarX size={16} className="text-rose-600 dark:text-rose-400" />,
          badgeClass: 'bg-rose-100/80 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
          desc: 'Maaf, jadwal ini belum bisa diterima saat ini. Kamu bisa memilih jadwal lain yang tersedia.',
        },
        cancelled: {
          label: 'Dibatalkan',
          icon: <CalendarX size={16} className="text-zinc-500 dark:text-zinc-400" />,
          badgeClass: 'bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
          desc: 'Booking meeting ini telah dibatalkan. Slot waktu sudah dilepas kembali.',
        },
      }[booking.status]
    : null;

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-24 sm:pt-28 pb-16 px-6 sm:px-10 max-w-2xl mx-auto transition-colors duration-200">
      <ScrollReveal distance={18}>
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 tracking-wider lowercase">
              [status booking]
            </span>
            <button
              type="button"
              onClick={loadBooking}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 text-xs font-mono-code text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
              <span>refresh</span>
            </button>
          </div>

          {isLoading ? (
            <div className="p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center gap-3 text-sm text-zinc-500">
              <Loader2 size={16} className="animate-spin" />
              <span>Memuat detail booking...</span>
            </div>
          ) : error && !booking ? (
            <div className="p-8 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-4">
              <h1 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                {error}
              </h1>
              <button
                type="button"
                onClick={() => onGo('/book')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-medium cursor-pointer hover:opacity-90 transition-opacity"
              >
                Pilih jadwal meeting
              </button>
            </div>
          ) : booking && statusMeta ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium ${statusMeta.badgeClass}`}>
                  {statusMeta.icon}
                  <span>{statusMeta.label}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 text-xs font-mono-code text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                >
                  {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span>{copied ? 'link disalin' : 'salin link status'}</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-medium text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Halo, {booking.name}
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {statusMeta.desc}
                </p>
              </div>

              <div className="border-t border-b border-zinc-200/80 dark:border-zinc-800 py-4 space-y-2.5 text-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span className="text-zinc-400 dark:text-zinc-500">Jadwal</span>
                  <span className="text-zinc-900 dark:text-zinc-100 font-medium sm:text-right">
                    {formatSchedule(booking.slotUtc, booking.durationMinutes, booking.timezone)}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span className="text-zinc-400 dark:text-zinc-500">Durasi</span>
                  <span className="text-zinc-900 dark:text-zinc-100">{booking.durationMinutes} menit</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span className="text-zinc-400 dark:text-zinc-500 shrink-0">Topik</span>
                  <span className="text-zinc-800 dark:text-zinc-200 sm:text-right whitespace-pre-wrap">
                    {booking.topic}
                  </span>
                </div>
              </div>

              {booking.status === 'rejected' && booking.rejectReason && (
                <div className="p-4 rounded-lg bg-rose-50/80 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/20 text-sm text-rose-800 dark:text-rose-300 space-y-1">
                  <div className="font-medium text-xs uppercase tracking-wider opacity-80">Alasan</div>
                  <p className="whitespace-pre-wrap">{booking.rejectReason}</p>
                </div>
              )}

              {error && (
                <p className="text-xs font-mono-code text-rose-600 dark:text-rose-400">{error}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {booking.status === 'confirmed' && isSafeHttpUrl(booking.meetingLink) && (
                  <a
                    href={booking.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-xs font-medium transition-colors"
                  >
                    <span>Join Meeting</span>
                    <ExternalLink size={13} />
                  </a>
                )}

                {(booking.status === 'rejected' || booking.status === 'cancelled') && (
                  <button
                    type="button"
                    onClick={() => onGo('/book')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-xs font-medium cursor-pointer transition-colors"
                  >
                    Pilih jadwal lain
                  </button>
                )}

                {(booking.status === 'pending' || booking.status === 'confirmed') && !confirmCancel && (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium cursor-pointer transition-colors"
                  >
                    Batalkan meeting
                  </button>
                )}

                {confirmCancel && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-zinc-600 dark:text-zinc-400">Yakin batalkan?</span>
                    <button
                      type="button"
                      disabled={isCancelling}
                      onClick={handleCancel}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      {isCancelling && <Loader2 size={12} className="animate-spin" />}
                      Ya, batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      className="px-3 py-1.5 rounded-md text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>

              <p className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 pt-2">
                Halaman ini bersifat privat (noindex). Simpan URL ini untuk memantau pembaruan jadwal.
              </p>
            </div>
          ) : null}
        </div>
      </ScrollReveal>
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
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [timezone, setTimezone] = useState<string>('Asia/Jakarta');
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedDateKey = selectedDate ? formatDateKey(selectedDate) : null;

  useEffect(() => {
    let active = true;
    const url = selectedDateKey
      ? `/api/bookings/slots?date=${encodeURIComponent(selectedDateKey)}`
      : '/api/bookings/slots';

    if (selectedDateKey) setIsLoadingSlots(true);

    fetch(url, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { ok?: boolean; durationMinutes?: number; timezone?: string; bookedTimes?: string[] }) => {
        if (!active || !data.ok) return;
        if (typeof data.durationMinutes === 'number') setDurationMinutes(data.durationMinutes);
        if (typeof data.timezone === 'string') setTimezone(data.timezone);
        if (selectedDateKey) {
          const next = new Set(Array.isArray(data.bookedTimes) ? data.bookedTimes : []);
          setBookedTimes(next);
          setSelectedTime((cur) => (cur && next.has(cur) ? null : cur));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingSlots(false);
      });

    return () => {
      active = false;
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
      const slotUtc = slotToUtcIso(selectedDateKey, selectedTime);
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, slotUtc, honeypot }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        code?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        if (data.code === 'SLOT_TAKEN') {
          setBookedTimes((prev) => new Set(prev).add(selectedTime));
          setSelectedTime(null);
        }
        setErrorMessage(data.error || 'Gagal membuat booking.');
        return;
      }

      if (data.token) {
        onCreated(data.token);
      } else {
        setErrorMessage('Booking berhasil dikirim.');
      }
    } catch {
      setErrorMessage('Terjadi gangguan koneksi. Silakan coba lagi.');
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
                Durasi {durationMinutes} menit · Senin–Jumat · zona waktu {tzLabel}. Setelah dikirim, kamu akan menerima link status via email.
              </p>
            </div>

            {/* Honeypot hidden field */}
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
                Dipilih: <span className="text-zinc-900 dark:text-white font-medium">{formatSchedule(slotToUtcIso(selectedDateKey, selectedTime), durationMinutes, timezone)}</span>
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
              <span>{isSubmitting ? 'Mengirim booking...' : 'Ajukan jadwal meeting'}</span>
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
                  <span className="font-medium">{MONTH_NAMES[viewMonth]} {viewYear}</span>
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
                  <span>{timezone === 'Asia/Jakarta' ? 'wib (gmt+7)' : timezone}</span>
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
