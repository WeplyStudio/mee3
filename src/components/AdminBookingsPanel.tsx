import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  LogOut,
  MailWarning,
  Pencil,
  RefreshCw,
  Send,
  Unlock,
  XCircle,
} from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import {
  auth,
  isUserAdmin,
  signInWithGooglePopup,
  signOutStoreUser,
} from '../lib/firestoreStore';
import {
  AdminMeetingBooking,
  BookingEmailAction,
  cancelMeetingBookingByAdmin,
  confirmMeetingBooking,
  listAdminMeetingBookings,
  MeetingRequestStatus,
  recordMeetingEmailStatus,
  rejectMeetingBooking,
  releaseMeetingSlot,
  triggerBookingEmail,
  updateMeetingBookingLink,
} from '../lib/firestoreMeetings';

const STATUS_BADGES: Record<MeetingRequestStatus, { label: string; className: string }> = {
  confirm: {
    label: 'Menunggu User',
    className: 'bg-sky-100/80 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  },
  pending: {
    label: 'Siap Review',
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [bookings, setBookings] = useState<AdminMeetingBooking[]>([]);
  const [filter, setFilter] = useState<'all' | MeetingRequestStatus>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [activeAction, setActiveAction] = useState<{
    id: string;
    mode: 'confirm' | 'reject' | 'edit-link' | 'cancel';
  } | null>(null);
  const [meetingLinkInput, setMeetingLinkInput] = useState('');
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  const isAdmin = isUserAdmin(user);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      const signedIn = await signInWithGooglePopup();
      if (!isUserAdmin(signedIn)) {
        setAuthError(
          `Akun ${signedIn.email || 'ini'} bukan admin yang diizinkan di Firestore Rules.`
        );
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOutStoreUser();
    } catch {}
    setBookings([]);
    setNotice(null);
    setAuthError(null);
  };

  const loadBookings = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    setNotice(null);
    try {
      const items = await listAdminMeetingBookings(filter);
      setBookings(items);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat daftar booking dari Firestore.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, filter]);

  useEffect(() => {
    if (isAdmin) {
      loadBookings();
    }
  }, [isAdmin, loadBookings]);

  const sendAdminEmailAndRecord = async (
    booking: AdminMeetingBooking,
    action: BookingEmailAction,
    overrides?: { meetingLink?: string; rejectReason?: string }
  ): Promise<{ sent: boolean; error?: string }> => {
    if (!user || !booking.email) {
      const msg = 'Email user tidak ditemukan di subdokumen privat.';
      await recordMeetingEmailStatus(booking.token, false, msg).catch(() => {});
      return { sent: false, error: msg };
    }
    const idToken = await user.getIdToken();
    const res = await triggerBookingEmail(
      {
        action,
        token: booking.token,
        name: booking.name,
        email: booking.email,
        topic: booking.topic,
        slotUtc: booking.slotUtc,
        durationMinutes: booking.durationMinutes,
        timezone: booking.timezone,
        meetingLink: overrides?.meetingLink ?? booking.meetingLink,
        rejectReason: overrides?.rejectReason ?? booking.rejectReason,
      },
      idToken
    );
    const sent = Boolean(res.ok && res.emailSent);
    await recordMeetingEmailStatus(booking.token, sent, res.emailError || '').catch(() => {});
    return { sent, error: res.emailError };
  };

  const handleConfirm = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      const link = meetingLinkInput.trim();
      await confirmMeetingBooking(b.token, link);
      const emailRes = await sendAdminEmailAndRecord(b, 'confirmed', { meetingLink: link });
      setActiveAction(null);
      setMeetingLinkInput('');
      await loadBookings();
      setNotice(
        emailRes.sent
          ? { type: 'ok', text: 'Meeting dikonfirmasi & email .ics terkirim.' }
          : {
              type: 'err',
              text: `Meeting dikonfirmasi di Firestore, tapi email gagal terkirim: ${emailRes.error || 'cek SMTP_USER/SMTP_PASS'}.`,
            }
      );
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mengonfirmasi.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleEditLink = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      const link = meetingLinkInput.trim();
      await updateMeetingBookingLink(b.token, link);
      const emailRes = await sendAdminEmailAndRecord(b, 'link-updated', { meetingLink: link });
      setActiveAction(null);
      setMeetingLinkInput('');
      await loadBookings();
      setNotice(
        emailRes.sent
          ? { type: 'ok', text: 'Link meeting diperbarui & email update terkirim.' }
          : {
              type: 'err',
              text: `Link diperbarui di Firestore, tapi email gagal terkirim: ${emailRes.error || 'cek SMTP'}.`,
            }
      );
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal memperbarui link.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      const reason = rejectReasonInput.trim();
      await rejectMeetingBooking(b.token, b.slotId, reason);
      const emailRes = await sendAdminEmailAndRecord(b, 'rejected', { rejectReason: reason });
      setActiveAction(null);
      setRejectReasonInput('');
      await loadBookings();
      setNotice(
        emailRes.sent
          ? { type: 'ok', text: 'Booking ditolak, slot dilepas & email terkirim.' }
          : {
              type: 'err',
              text: `Booking ditolak & slot dilepas, tapi email gagal terkirim: ${emailRes.error || 'cek SMTP'}.`,
            }
      );
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menolak booking.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      await cancelMeetingBookingByAdmin(b.token, b.slotId);
      const emailRes = await sendAdminEmailAndRecord(b, 'cancelled-by-admin');
      setActiveAction(null);
      await loadBookings();
      setNotice(
        emailRes.sent
          ? { type: 'ok', text: 'Booking dibatalkan, slot dilepas & email pembatalan terkirim.' }
          : {
              type: 'err',
              text: `Booking dibatalkan & slot dilepas, tapi email gagal terkirim: ${emailRes.error || 'cek SMTP'}.`,
            }
      );
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal membatalkan booking.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleReleaseSlot = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      await releaseMeetingSlot(b.slotId);
      await loadBookings();
      setNotice({ type: 'ok', text: `Slot ${b.dateKey} ${b.timeSlot} sudah dilepas kembali.` });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal melepas slot.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleResendEmail = async (b: AdminMeetingBooking) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      const action: BookingEmailAction =
        b.status === 'confirmed'
          ? 'confirmed'
          : b.status === 'rejected'
          ? 'rejected'
          : b.status === 'cancelled'
          ? 'cancelled-by-admin'
          : 'created';
      const emailRes = await sendAdminEmailAndRecord(b, action);
      await loadBookings();
      setNotice(
        emailRes.sent
          ? { type: 'ok', text: 'Email berhasil dikirim ulang.' }
          : { type: 'err', text: `Email masih gagal terkirim: ${emailRes.error || 'cek konfigurasi SMTP'}.` }
      );
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Gagal mengirim ulang email.' });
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

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-28 pb-16 px-6 max-w-md mx-auto">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-8 space-y-5">
          <div className="text-xs font-mono-code text-zinc-400 lowercase">[/admin/bookings]</div>
          <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-100">
            Dashboard Admin Booking
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Masuk dengan akun Google admin untuk mengelola permintaan booking meeting yang tersimpan di Firestore.
          </p>

          {(authError || (user && !isAdmin)) && (
            <div className="text-xs text-rose-600 dark:text-rose-400 font-mono-code">
              {authError || `Akun ${user?.email} tidak punya akses admin.`}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              {isLoggingIn && <Loader2 size={14} className="animate-spin" />}
              Masuk dengan Google Admin
            </button>

            {user && !isAdmin && (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full px-4 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                Keluar dari {user.email}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const filterOptions: Array<{ value: 'all' | MeetingRequestStatus; label: string }> = [
    { value: 'all', label: 'Semua' },
    { value: 'confirm', label: 'Menunggu User' },
    { value: 'pending', label: 'Siap Review' },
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
                [/admin/bookings · firestore]
              </div>
              <h1 className="text-2xl font-medium text-zinc-900 dark:text-zinc-100 tracking-tight">
                Manajemen Booking Meeting
              </h1>
              {user?.email && (
                <div className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400">
                  {user.email}
                </div>
              )}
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
                          {b.email || '(email privat)'}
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

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                      {(b.status === 'confirm' || b.status === 'pending') && (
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

                      {b.status === 'cancelled' && b.slotLocked && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReleaseSlot(b)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 dark:border-amber-600/50 text-amber-800 dark:text-amber-300 text-xs font-medium cursor-pointer hover:bg-amber-50 dark:hover:bg-amber-500/10"
                        >
                          <Unlock size={12} /> Lepas Slot
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleResendEmail(b)}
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

                    {(actionHere === 'confirm' || actionHere === 'edit-link') && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (actionHere === 'confirm') {
                            void handleConfirm(b);
                          } else {
                            void handleEditLink(b);
                          }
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
                          void handleReject(b);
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
                        <span>Batalkan meeting ini, lepas slot, dan kirim email pembatalan?</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCancel(b)}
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
