import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  MailWarning,
  Pencil,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

interface AdminBookingItem {
  id: string;
  token: string;
  name: string;
  email: string;
  topic: string;
  slotUtc: string;
  durationMinutes: number;
  timezone: string;
  status: BookingStatus;
  meetingLink: string;
  rejectReason: string;
  lastEmailStatus: string;
  lastEmailError: string;
  lastEmailAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const STATUS_BADGES: Record<BookingStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-100/80 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-100/80 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-100/80 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  },
};

function formatAdminSchedule(slotUtc: string, durationMinutes: number, timezone: string): string {
  const start = new Date(slotUtc);
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const tz = timezone || 'Asia/Jakarta';
  const datePart = start.toLocaleDateString('id-ID', {
    timeZone: tz,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const startStr = start
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  const endStr = end
    .toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false })
    .replace('.', ':');
  return `${datePart} · ${startStr}–${endStr} (${tz === 'Asia/Jakarta' ? 'WIB' : tz})`;
}

export const AdminBookingsPanel: React.FC = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [activeAction, setActiveAction] = useState<{
    id: string;
    mode: 'confirm' | 'reject' | 'edit-link' | 'cancel';
  } | null>(null);
  const [meetingLinkInput, setMeetingLinkInput] = useState('');
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/bookings/session', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data: { ok?: boolean; authenticated?: boolean }) => {
        if (!active) return;
        setAuthenticated(Boolean(data.ok && data.authenticated));
      })
      .catch(() => {
        if (!active) return;
        setAuthenticated(false);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const authedFetch = useCallback(async (url: string, init?: RequestInit) => {
    return fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  }, []);

  const handlePinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const cleaned = pinInput.trim();
    if (!/^[0-9]{4,12}$/.test(cleaned)) {
      setPinError('Masukkan PIN berupa angka.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin/bookings/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleaned }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPinError(data.error || 'PIN salah.');
        return;
      }
      setPinInput('');
      setAuthenticated(true);
    } catch {
      setPinError('Gagal terhubung ke server.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/bookings/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {}
    setAuthenticated(false);
    setBookings([]);
    setNotice(null);
  };

  const loadBookings = useCallback(async () => {
    if (!authenticated) return;
    setIsLoading(true);
    setNotice(null);
    try {
      const query = filter === 'all' ? '' : `?status=${encodeURIComponent(filter)}`;
      const res = await authedFetch(`/api/admin/bookings${query}`, { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        bookings?: AdminBookingItem[];
        error?: string;
      };
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok || !data.ok) {
        setNotice({ type: 'err', text: data.error || 'Gagal memuat daftar booking.' });
        return;
      }
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
    } catch {
      setNotice({ type: 'err', text: 'Gagal terhubung ke server.' });
    } finally {
      setIsLoading(false);
    }
  }, [authenticated, filter, authedFetch]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const runAction = async (
    id: string,
    endpoint: string,
    body?: Record<string, unknown>,
    successMsg?: string
  ) => {
    setBusyId(id);
    setNotice(null);
    try {
      const res = await authedFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body || {}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        booking?: AdminBookingItem;
        emailSent?: boolean;
        emailError?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ type: 'err', text: data.error || 'Aksi gagal diproses.' });
        return;
      }
      if (data.booking) {
        setBookings((prev) => prev.map((b) => (b.id === id ? data.booking! : b)));
      }
      setActiveAction(null);
      setMeetingLinkInput('');
      setRejectReasonInput('');

      if (data.emailSent === false) {
        setNotice({
          type: 'err',
          text: `${successMsg || 'Status diperbarui'}, tapi email gagal terkirim: ${data.emailError || 'cek konfigurasi SMTP'}.`,
        });
      } else {
        setNotice({ type: 'ok', text: successMsg || 'Berhasil diperbarui dan email terkirim.' });
      }
    } catch {
      setNotice({ type: 'err', text: 'Terjadi gangguan koneksi ke server.' });
    } finally {
      setBusyId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#09090b] text-zinc-500 text-sm">
        <Loader2 size={18} className="animate-spin mr-2" /> Memeriksa sesi admin...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-28 pb-16 px-6 max-w-md mx-auto">
        <form
          onSubmit={handlePinLogin}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-5"
        >
          <div className="text-xs font-mono-code text-zinc-400 lowercase">[/admin/bookings]</div>
          <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-100">
            Dashboard Admin Booking
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Masukkan PIN admin untuk melihat dan mengelola permintaan booking meeting.
          </p>

          <div className="space-y-2">
            <label htmlFor="admin-pin-input" className="block text-xs font-mono-code text-zinc-500 lowercase">
              pin admin
            </label>
            <input
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 12));
                setPinError(null);
              }}
              placeholder="••••••"
              required
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-mono-code tracking-[0.35em] text-center text-base focus:outline-hidden focus:border-zinc-900 dark:focus:border-zinc-300"
            />
          </div>

          {pinError && (
            <div className="text-xs text-rose-600 dark:text-rose-400 font-mono-code">
              {pinError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoggingIn || !pinInput.trim()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-xs font-medium cursor-pointer disabled:opacity-50"
          >
            {isLoggingIn && <Loader2 size={14} className="animate-spin" />}
            Masuk Dashboard
          </button>
        </form>
      </div>
    );
  }

  const filterOptions: Array<{ value: 'all' | BookingStatus; label: string }> = [
    { value: 'all', label: 'Semua' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-24 sm:pt-28 pb-16 px-6 sm:px-10 max-w-5xl mx-auto transition-colors duration-200">
      <ScrollReveal distance={16}>
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
            <div className="space-y-1">
              <div className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 lowercase">
                [/admin/bookings]
              </div>
              <h1 className="text-2xl font-medium text-zinc-900 dark:text-zinc-100 tracking-tight">
                Manajemen Booking Meeting
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadBookings}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <LogOut size={12} />
                Keluar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filterOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filter === opt.value
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {notice && (
            <div
              className={`px-4 py-3 rounded-lg text-xs border ${
                notice.type === 'ok'
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-300'
                  : 'bg-rose-50/80 border-rose-200 text-rose-800 dark:bg-rose-500/10 dark:border-rose-500/25 dark:text-rose-300'
              }`}
            >
              {notice.text}
            </div>
          )}

          {isLoading ? (
            <div className="py-12 flex items-center justify-center text-sm text-zinc-500 gap-2">
              <Loader2 size={16} className="animate-spin" /> Memuat daftar booking...
            </div>
          ) : bookings.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-sm text-zinc-500">
              Belum ada booking meeting pada filter ini.
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => {
                const badge = STATUS_BADGES[b.status];
                const isBusy = busyId === b.id;
                const actionHere = activeAction?.id === b.id ? activeAction.mode : null;

                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-base text-zinc-900 dark:text-zinc-100">
                            {b.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${badge.className}`}>
                            {badge.label}
                          </span>
                          {b.lastEmailStatus === 'failed' && (
                            <span
                              title={b.lastEmailError}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                            >
                              <MailWarning size={11} />
                              Email gagal
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400">
                          {b.email}
                        </div>
                      </div>
                      <div className="text-xs font-mono-code text-zinc-700 dark:text-zinc-300 sm:text-right">
                        {formatAdminSchedule(b.slotUtc, b.durationMinutes, b.timezone)}
                        <div className="text-zinc-400 dark:text-zinc-500">{b.durationMinutes} menit</div>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                      {b.topic}
                    </p>

                    {b.meetingLink && (
                      <div className="text-xs flex flex-wrap items-center gap-2 text-zinc-600 dark:text-zinc-400">
                        <span>Link:</span>
                        <a
                          href={b.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-zinc-900 dark:text-white underline inline-flex items-center gap-1 break-all"
                        >
                          {b.meetingLink}
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    )}

                    {b.rejectReason && (
                      <div className="text-xs text-rose-600 dark:text-rose-400">
                        Alasan ditolak: {b.rejectReason}
                      </div>
                    )}

                    {b.lastEmailStatus === 'failed' && b.lastEmailError && (
                      <div className="text-[11px] font-mono-code text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 rounded-md px-3 py-2 break-words">
                        Error email: {b.lastEmailError}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                      {b.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setActiveAction({ id: b.id, mode: 'confirm' });
                              setMeetingLinkInput(b.meetingLink || '');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                          >
                            <CheckCircle2 size={12} /> Terima
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setActiveAction({ id: b.id, mode: 'reject' });
                              setRejectReasonInput('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                          >
                            <XCircle size={12} /> Tolak
                          </button>
                        </>
                      )}

                      {b.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setActiveAction({ id: b.id, mode: 'edit-link' });
                              setMeetingLinkInput(b.meetingLink || '');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium cursor-pointer"
                          >
                            <Pencil size={12} /> Edit Link
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setActiveAction({ id: b.id, mode: 'cancel' })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-medium cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          >
                            Batalkan
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            b.id,
                            `/api/admin/bookings/${encodeURIComponent(b.id)}/resend-email`,
                            {},
                            'Email berhasil dikirim ulang'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        {isBusy ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                        Kirim ulang email
                      </button>

                      <a
                        href={`/book/${b.token}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto inline-flex items-center gap-1 text-xs font-mono-code text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                      >
                        halaman user <ExternalLink size={11} />
                      </a>
                    </div>

                    {/* Inline Action Forms */}
                    {(actionHere === 'confirm' || actionHere === 'edit-link') && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          runAction(
                            b.id,
                            actionHere === 'confirm'
                              ? `/api/admin/bookings/${encodeURIComponent(b.id)}/confirm`
                              : `/api/admin/bookings/${encodeURIComponent(b.id)}/update-link`,
                            { meetingLink: meetingLinkInput },
                            actionHere === 'confirm'
                              ? 'Meeting dikonfirmasi & email .ics dikirim'
                              : 'Link meeting diperbarui & email dikirim'
                          );
                        }}
                        className="flex flex-col sm:flex-row gap-2 pt-2"
                      >
                        <input
                          type="url"
                          required
                          placeholder="https://meet.google.com/..."
                          value={meetingLinkInput}
                          onChange={(e) => setMeetingLinkInput(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="px-4 py-2 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-medium cursor-pointer disabled:opacity-60"
                        >
                          {actionHere === 'confirm' ? 'Simpan & Konfirmasi' : 'Update Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveAction(null)}
                          className="px-3 py-2 text-xs text-zinc-500 cursor-pointer"
                        >
                          Batal
                        </button>
                      </form>
                    )}

                    {actionHere === 'reject' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          runAction(
                            b.id,
                            `/api/admin/bookings/${encodeURIComponent(b.id)}/reject`,
                            { reason: rejectReasonInput },
                            'Booking ditolak & email dikirim'
                          );
                        }}
                        className="flex flex-col sm:flex-row gap-2 pt-2"
                      >
                        <input
                          type="text"
                          maxLength={500}
                          placeholder="Alasan penolakan (opsional)"
                          value={rejectReasonInput}
                          onChange={(e) => setRejectReasonInput(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="px-4 py-2 rounded-md bg-rose-600 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                        >
                          Konfirmasi Tolak
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveAction(null)}
                          className="px-3 py-2 text-xs text-zinc-500 cursor-pointer"
                        >
                          Batal
                        </button>
                      </form>
                    )}

                    {actionHere === 'cancel' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
                        <span>Batalkan meeting ini dan kirim email pembatalan?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              b.id,
                              `/api/admin/bookings/${encodeURIComponent(b.id)}/cancel`,
                              {},
                              'Booking dibatalkan & email dikirim'
                            )
                          }
                          className="px-3 py-1.5 rounded-md bg-rose-600 text-white font-medium cursor-pointer"
                        >
                          Ya, batalkan
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveAction(null)}
                          className="px-3 py-1.5 text-zinc-500 cursor-pointer"
                        >
                          Kembali
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollReveal>
    </div>
  );
};
