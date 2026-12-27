import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firestoreStore';

export const MEETING_COLLECTION = 'meetingBookings';
export const MEETING_DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const MEETING_TIME_SLOT_REGEX = /^((0[6-9]|1[0-9]|20):(00|30)|21:00)$/;
const GMT7_OFFSET_MS = 7 * 60 * 60 * 1000;

export const MEETING_TIME_SLOTS: string[] = generateMeetingSlots();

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
 * Only non-PII lock metadata is stored publicly; full message details are delivered privately via Telegram.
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
    // Firestore rejects creating an existing doc for non-admins with permission-denied or already-exists
    if (code === 'already-exists' || msg.includes('already exists')) {
      throw new MeetingSlotTakenError(dateKey, timeSlot);
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
