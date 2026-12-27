import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firestoreStore';

export const MEETING_COLLECTION = 'meetingBookings';
export const MEETING_REQUESTS_COLLECTION = 'meetingRequests';
export const MEETING_PRIVATE_SUBCOLLECTION = 'private';
export const MEETING_CONTACT_DOC_ID = 'contact';

export const MEETING_DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const MEETING_TIME_SLOT_REGEX = /^((0[6-9]|1[0-9]|20):(00|30)|21:00)$/;
export const MEETING_SLOT_ID_REGEX =
  /^[0-9]{4}-[0-9]{2}-[0-9]{2}_((0[6-9]|1[0-9]|20)-(00|30)|21-00)$/;
export const MEETING_TOKEN_REGEX = /^[a-f0-9]{48}$/;
export const MEETING_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEFAULT_MEETING_DURATION_MINUTES = 30;
export const DEFAULT_BOOKING_TIMEZONE = 'Asia/Jakarta';
const GMT7_OFFSET_MS = 7 * 60 * 60 * 1000;

export const MEETING_TIME_SLOTS: string[] = generateMeetingSlots();

export type MeetingRequestStatus =
  | 'confirm'
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled';
export type MeetingEmailStatus = 'pending' | 'sent' | 'failed';

export interface PublicMeetingBooking {
  id: string;
  token: string;
  slotId: string;
  dateKey: string;
  timeSlot: string;
  slotUtc: string;
  durationMinutes: number;
  timezone: string;
  name: string;
  topic: string;
  status: MeetingRequestStatus;
  meetingLink: string;
  rejectReason: string;
  lastEmailStatus: MeetingEmailStatus;
  lastEmailError: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMeetingBooking extends PublicMeetingBooking {
  email: string;
  slotLocked?: boolean;
}

export interface CreateMeetingBookingInput {
  name: string;
  email: string;
  topic: string;
  dateKey: string;
  timeSlot: string;
  durationMinutes?: number;
  timezone?: string;
}

/**
 * Generates 30-minute meeting slots from 06:00 through 21:00 (31 slots total).
 */
export function generateMeetingSlots(): string[] {
  const slots: string[] = [];
  for (let hour = 6; hour <= 21; hour++) {
    const hh = String(hour).padStart(2, '0');
    slots.push(`${hh}:00`);
    if (hour < 21) {
      slots.push(`${hh}:30`);
    }
  }
  return slots;
}

/**
 * Generates a 48-hex-character (192-bit) cryptographically secure capability token.
 */
export function generateBookingToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Returns the current wall-clock date/time components in GMT+7 (WIB).
 */
export function getNowInGmt7(): {
  year: number;
  month: number;
  day: number;
  dateKey: string;
  minutesSinceMidnight: number;
} {
  const shifted = new Date(Date.now() + GMT7_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  return {
    year,
    month,
    day,
    dateKey: formatDateKeyParts(year, month, day),
    minutesSinceMidnight: hour * 60 + minute,
  };
}

export function formatDateKeyParts(year: number, monthZeroBased: number, day: number): string {
  const mm = String(monthZeroBased + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function formatDateKey(date: Date): string {
  return formatDateKeyParts(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatSlotId(dateKey: string, timeSlot: string): string {
  return `${dateKey}_${timeSlot.replace(':', '-')}`;
}

/**
 * Converts a YYYY-MM-DD date and HH:MM time in GMT+7 (Asia/Jakarta, no DST) into a UTC ISO string.
 */
export function slotToUtcIso(dateKey: string, timeSlot: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = timeSlot.split(':').map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0) - GMT7_OFFSET_MS;
  return new Date(utcMs).toISOString();
}

export function timeSlotToMinutes(timeSlot: string): number {
  const [h, m] = timeSlot.split(':').map(Number);
  return h * 60 + m;
}

export function isSlotInPastGmt7(dateKey: string, timeSlot: string): boolean {
  const now = getNowInGmt7();
  if (dateKey < now.dateKey) return true;
  if (dateKey > now.dateKey) return false;
  return timeSlotToMinutes(timeSlot) <= now.minutesSinceMidnight;
}

export function isWeekdayDateKey(dateKey: string): boolean {
  if (!MEETING_DATE_KEY_REGEX.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return day >= 1 && day <= 5;
}

export function sanitizeMeetingHttpUrl(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 500) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapDocToPublicBooking(token: string, data: Record<string, unknown>): PublicMeetingBooking {
  const statusRaw = String(data.status || 'confirm');
  const status: MeetingRequestStatus =
    statusRaw === 'confirm' ||
    statusRaw === 'pending' ||
    statusRaw === 'confirmed' ||
    statusRaw === 'rejected' ||
    statusRaw === 'cancelled'
      ? statusRaw
      : 'confirm';
  const emailStatusRaw = String(data.lastEmailStatus || 'pending');
  const lastEmailStatus: MeetingEmailStatus =
    emailStatusRaw === 'sent' || emailStatusRaw === 'failed' ? emailStatusRaw : 'pending';

  return {
    id: token,
    token,
    slotId: String(data.slotId || ''),
    dateKey: String(data.dateKey || ''),
    timeSlot: String(data.timeSlot || ''),
    slotUtc: String(data.slotUtc || ''),
    durationMinutes:
      typeof data.durationMinutes === 'number' && Number.isFinite(data.durationMinutes)
        ? data.durationMinutes
        : DEFAULT_MEETING_DURATION_MINUTES,
    timezone: String(data.timezone || DEFAULT_BOOKING_TIMEZONE),
    name: String(data.name || ''),
    topic: String(data.topic || ''),
    status,
    meetingLink: String(data.meetingLink || ''),
    rejectReason: String(data.rejectReason || ''),
    lastEmailStatus,
    lastEmailError: String(data.lastEmailError || ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export class MeetingSlotTakenError extends Error {
  constructor(dateKey: string, timeSlot: string) {
    super(`Meeting slot ${dateKey} ${timeSlot} is already booked.`);
    this.name = 'MeetingSlotTakenError';
  }
}

/**
 * Real-time subscription to all booked slots for a single date (`YYYY-MM-DD`).
 * Uses a bounded query with `where('status', '==', 'booked')` to match Firestore security rules.
 */
export function subscribeBookedSlotsForDate(
  dateKey: string,
  onUpdate: (bookedTimes: Set<string>) => void,
  onError?: (err: Error) => void
): () => void {
  if (!MEETING_DATE_KEY_REGEX.test(dateKey)) {
    onUpdate(new Set());
    return () => {};
  }

  const q = query(
    collection(db, MEETING_COLLECTION),
    where('dateKey', '==', dateKey),
    where('status', '==', 'booked'),
    limit(40)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const next = new Set<string>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data?.status === 'booked' && typeof data.timeSlot === 'string') {
          next.add(data.timeSlot);
        }
      });
      onUpdate(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MEETING_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Atomically reserves a meeting slot using a deterministic document ID (`YYYY-MM-DD_HH-MM`).
 */
export async function reserveMeetingSlot(dateKey: string, timeSlot: string): Promise<string> {
  if (!MEETING_DATE_KEY_REGEX.test(dateKey) || !MEETING_TIME_SLOT_REGEX.test(timeSlot)) {
    throw new Error('Invalid meeting date or time slot.');
  }

  const slotId = formatSlotId(dateKey, timeSlot);
  const path = `${MEETING_COLLECTION}/${slotId}`;
  const slotRef = doc(db, MEETING_COLLECTION, slotId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(slotRef);
      if (snap.exists()) {
        throw new MeetingSlotTakenError(dateKey, timeSlot);
      }
      tx.set(slotRef, {
        dateKey,
        timeSlot,
        status: 'booked',
        createdAt: serverTimestamp(),
      });
    });
    return slotId;
  } catch (error) {
    if (error instanceof MeetingSlotTakenError) {
      throw error;
    }
    const code = String((error as { code?: unknown })?.code || '');
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (code === 'already-exists' || msg.includes('already exists')) {
      throw new MeetingSlotTakenError(dateKey, timeSlot);
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Atomically creates:
 * 1) `/meetingBookings/{slotId}` (public non-PII slot lock preventing double-booking)
 * 2) `/meetingRequests/{token}` (capability-token status doc, no email PII)
 * 3) `/meetingRequests/{token}/private/contact` (admin-only isolated email doc)
 */
export async function createMeetingBooking(
  input: CreateMeetingBookingInput
): Promise<PublicMeetingBooking> {
  const name = input.name.trim().slice(0, 100);
  const email = input.email.trim().toLowerCase().slice(0, 180);
  const topic = input.topic.trim().slice(0, 1000);
  const dateKey = input.dateKey.trim();
  const timeSlot = input.timeSlot.trim();
  const durationMinutes =
    typeof input.durationMinutes === 'number' &&
    input.durationMinutes >= 15 &&
    input.durationMinutes <= 240
      ? Math.round(input.durationMinutes)
      : DEFAULT_MEETING_DURATION_MINUTES;
  const timezone = (input.timezone || DEFAULT_BOOKING_TIMEZONE).trim().slice(0, 64) || DEFAULT_BOOKING_TIMEZONE;

  if (name.length < 2) {
    throw new Error('Nama minimal 2 karakter.');
  }
  if (!MEETING_EMAIL_REGEX.test(email) || email.length < 5) {
    throw new Error('Alamat email tidak valid.');
  }
  if (topic.length < 3) {
    throw new Error('Topik meeting minimal 3 karakter.');
  }
  if (!MEETING_DATE_KEY_REGEX.test(dateKey) || !MEETING_TIME_SLOT_REGEX.test(timeSlot)) {
    throw new Error('Tanggal atau jam meeting tidak valid.');
  }
  if (!isWeekdayDateKey(dateKey)) {
    throw new Error('Meeting hanya tersedia hari Senin sampai Jumat.');
  }
  if (isSlotInPastGmt7(dateKey, timeSlot)) {
    throw new Error('Jadwal yang dipilih sudah lewat. Silakan pilih jam lain.');
  }

  const slotId = formatSlotId(dateKey, timeSlot);
  if (!MEETING_SLOT_ID_REGEX.test(slotId)) {
    throw new Error('Format slot tidak valid.');
  }
  const slotUtc = slotToUtcIso(dateKey, timeSlot);
  const token = generateBookingToken();

  const slotRef = doc(db, MEETING_COLLECTION, slotId);
  const reqRef = doc(db, MEETING_REQUESTS_COLLECTION, token);
  const contactRef = doc(
    db,
    MEETING_REQUESTS_COLLECTION,
    token,
    MEETING_PRIVATE_SUBCOLLECTION,
    MEETING_CONTACT_DOC_ID
  );

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      if (slotSnap.exists()) {
        throw new MeetingSlotTakenError(dateKey, timeSlot);
      }
      tx.set(slotRef, {
        dateKey,
        timeSlot,
        status: 'booked',
        createdAt: serverTimestamp(),
      });
      tx.set(reqRef, {
        slotId,
        dateKey,
        timeSlot,
        slotUtc,
        durationMinutes,
        timezone,
        name,
        topic,
        status: 'confirm',
        meetingLink: '',
        rejectReason: '',
        lastEmailStatus: 'pending',
        lastEmailError: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.set(contactRef, {
        email,
        createdAt: serverTimestamp(),
      });
    });

    const nowIso = new Date().toISOString();
    return {
      id: token,
      token,
      slotId,
      dateKey,
      timeSlot,
      slotUtc,
      durationMinutes,
      timezone,
      name,
      topic,
      status: 'confirm',
      meetingLink: '',
      rejectReason: '',
      lastEmailStatus: 'pending',
      lastEmailError: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    if (error instanceof MeetingSlotTakenError) {
      throw error;
    }
    const code = String((error as { code?: unknown })?.code || '');
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (code === 'already-exists' || msg.includes('already exists')) {
      throw new MeetingSlotTakenError(dateKey, timeSlot);
    }
    handleFirestoreError(error, OperationType.CREATE, `${MEETING_REQUESTS_COLLECTION}/${token}`);
  }
}

/**
 * Fetches a single booking status document by its 48-hex-char capability token (no email PII).
 */
export async function getMeetingBookingByToken(
  token: string
): Promise<PublicMeetingBooking | null> {
  const clean = token.trim().toLowerCase();
  if (!MEETING_TOKEN_REGEX.test(clean)) {
    return null;
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${clean}`;
  try {
    const snap = await getDoc(doc(db, MEETING_REQUESTS_COLLECTION, clean));
    if (!snap.exists()) return null;
    return mapDocToPublicBooking(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Real-time subscription to a single booking status document by its 48-hex-char capability token.
 */
export function subscribeMeetingBookingByToken(
  token: string,
  onUpdate: (booking: PublicMeetingBooking | null) => void,
  onError?: (err: Error) => void
): () => void {
  const clean = token.trim().toLowerCase();
  if (!MEETING_TOKEN_REGEX.test(clean)) {
    onUpdate(null);
    return () => {};
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${clean}`;
  return onSnapshot(
    doc(db, MEETING_REQUESTS_COLLECTION, clean),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(mapDocToPublicBooking(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Allows a visitor holding the capability token to confirm their request ("yes, i'll be there")
 * moving status from `confirm` -> `pending` (in review).
 */
export async function confirmMeetingRequestByToken(token: string): Promise<PublicMeetingBooking> {
  const clean = token.trim().toLowerCase();
  if (!MEETING_TOKEN_REGEX.test(clean)) {
    throw new Error('Token booking tidak valid.');
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${clean}`;
  const reqRef = doc(db, MEETING_REQUESTS_COLLECTION, clean);

  try {
    await updateDoc(reqRef, {
      status: 'pending',
      updatedAt: serverTimestamp(),
    });
    const updated = await getMeetingBookingByToken(clean);
    if (!updated) throw new Error('Booking tidak ditemukan.');
    return updated;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Allows a visitor holding the capability token to cancel their own booking.
 * Admin releases the slot lock via /admin/bookings (preventing public slot-unlock attacks).
 */
export async function cancelMeetingBookingByToken(token: string): Promise<PublicMeetingBooking> {
  const clean = token.trim().toLowerCase();
  if (!MEETING_TOKEN_REGEX.test(clean)) {
    throw new Error('Token booking tidak valid.');
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${clean}`;
  const reqRef = doc(db, MEETING_REQUESTS_COLLECTION, clean);

  try {
    await updateDoc(reqRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    const updated = await getMeetingBookingByToken(clean);
    if (!updated) throw new Error('Booking tidak ditemukan.');
    return updated;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: lists up to 100 meeting bookings along with their isolated contact emails.
 */
export async function listAdminMeetingBookings(
  statusFilter: 'all' | MeetingRequestStatus = 'all'
): Promise<AdminMeetingBooking[]> {
  try {
    const constraints =
      statusFilter === 'all'
        ? [orderBy('createdAt', 'desc'), limit(100)]
        : [where('status', '==', statusFilter), orderBy('createdAt', 'desc'), limit(100)];

    const q = query(collection(db, MEETING_REQUESTS_COLLECTION), ...constraints);
    const snap = await getDocs(q);

    const items = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const base = mapDocToPublicBooking(docSnap.id, docSnap.data() as Record<string, unknown>);
        let email = '';
        let slotLocked = false;
        try {
          const contactSnap = await getDoc(
            doc(
              db,
              MEETING_REQUESTS_COLLECTION,
              docSnap.id,
              MEETING_PRIVATE_SUBCOLLECTION,
              MEETING_CONTACT_DOC_ID
            )
          );
          if (contactSnap.exists()) {
            email = String(contactSnap.data()?.email || '');
          }
        } catch {
          email = '';
        }
        if (base.status === 'cancelled' && base.slotId && MEETING_SLOT_ID_REGEX.test(base.slotId)) {
          try {
            const lockSnap = await getDoc(doc(db, MEETING_COLLECTION, base.slotId));
            slotLocked = lockSnap.exists();
          } catch {
            slotLocked = false;
          }
        }
        return { ...base, email, slotLocked };
      })
    );

    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MEETING_REQUESTS_COLLECTION);
  }
}

/**
 * Admin-only: confirms a pending booking with a required HTTP/HTTPS meeting link.
 */
export async function confirmMeetingBooking(token: string, meetingLink: string): Promise<void> {
  const safeLink = sanitizeMeetingHttpUrl(meetingLink);
  if (!safeLink) {
    throw new Error('Masukkan link meeting yang valid (http:// atau https://).');
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${token}`;
  try {
    await updateDoc(doc(db, MEETING_REQUESTS_COLLECTION, token), {
      status: 'confirmed',
      meetingLink: safeLink,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: updates the meeting link on a confirmed booking.
 */
export async function updateMeetingBookingLink(token: string, meetingLink: string): Promise<void> {
  const safeLink = sanitizeMeetingHttpUrl(meetingLink);
  if (!safeLink) {
    throw new Error('Masukkan link meeting yang valid (http:// atau https://).');
  }
  const path = `${MEETING_REQUESTS_COLLECTION}/${token}`;
  try {
    await updateDoc(doc(db, MEETING_REQUESTS_COLLECTION, token), {
      meetingLink: safeLink,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: rejects a booking and atomically releases the slot lock so others can book it.
 */
export async function rejectMeetingBooking(
  token: string,
  slotId: string,
  reason: string
): Promise<void> {
  const safeReason = String(reason || '').trim().slice(0, 500);
  const path = `${MEETING_REQUESTS_COLLECTION}/${token}`;
  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, MEETING_REQUESTS_COLLECTION, token), {
        status: 'rejected',
        rejectReason: safeReason,
        updatedAt: serverTimestamp(),
      });
      if (slotId && MEETING_SLOT_ID_REGEX.test(slotId)) {
        tx.delete(doc(db, MEETING_COLLECTION, slotId));
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: cancels a confirmed booking and atomically releases the slot lock.
 */
export async function cancelMeetingBookingByAdmin(token: string, slotId: string): Promise<void> {
  const path = `${MEETING_REQUESTS_COLLECTION}/${token}`;
  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, MEETING_REQUESTS_COLLECTION, token), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      if (slotId && MEETING_SLOT_ID_REGEX.test(slotId)) {
        tx.delete(doc(db, MEETING_COLLECTION, slotId));
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: releases a leftover slot lock after a user-initiated cancellation.
 */
export async function releaseMeetingSlot(slotId: string): Promise<void> {
  if (!MEETING_SLOT_ID_REGEX.test(slotId)) {
    throw new Error('Slot ID tidak valid.');
  }
  const path = `${MEETING_COLLECTION}/${slotId}`;
  try {
    await deleteDoc(doc(db, MEETING_COLLECTION, slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Admin-only: stores the delivery status of the latest booking email notification.
 */
export async function recordMeetingEmailStatus(
  token: string,
  sent: boolean,
  errorMsg = ''
): Promise<void> {
  const path = `${MEETING_REQUESTS_COLLECTION}/${token}`;
  try {
    await updateDoc(doc(db, MEETING_REQUESTS_COLLECTION, token), {
      lastEmailStatus: sent ? 'sent' : 'failed',
      lastEmailError: sent ? '' : String(errorMsg || '').slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type BookingEmailAction =
  | 'created'
  | 'user-confirmed-request'
  | 'cancelled-by-user'
  | 'confirmed'
  | 'link-updated'
  | 'rejected'
  | 'cancelled-by-admin';

export interface SendBookingEmailResult {
  ok: boolean;
  emailSent?: boolean;
  emailError?: string;
}

/**
 * Best-effort call to the stateless Node.js Nodemailer email endpoint (`/api/send-booking-email`).
 * Admin actions pass a Firebase ID token verified on the server via `verifyIdToken()`.
 */
export async function triggerBookingEmail(
  payload: {
    action: BookingEmailAction;
    token: string;
    name: string;
    email?: string;
    topic: string;
    slotUtc: string;
    durationMinutes: number;
    timezone: string;
    meetingLink?: string;
    rejectReason?: string;
    honeypot?: string;
  },
  idToken?: string
): Promise<SendBookingEmailResult> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
    const res = await fetch('/api/send-booking-email', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      emailSent?: boolean;
      emailError?: string;
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        emailSent: false,
        emailError: data.emailError || data.error || `HTTP ${res.status}`,
      };
    }
    return {
      ok: Boolean(data.ok),
      emailSent: data.emailSent ?? Boolean(data.ok),
      emailError: data.emailError,
    };
  } catch (err) {
    return {
      ok: false,
      emailSent: false,
      emailError: err instanceof Error ? err.message : 'Gagal menghubungi endpoint email.',
    };
  }
}
