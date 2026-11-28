import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { auth, db, isUserAdmin } from './firestoreStore';
import { moderateCommentFields } from '../utils/commentModeration';

export const VERIFIED_AUTHOR_EMAIL = 'matchboxdevelopment@gmail.com';

export function isVerifiedBadgeUser(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email?.toLowerCase() === VERIFIED_AUTHOR_EMAIL);
}

/**
 * Checks whether a signed-in verified user is an Admin (either bootstrapped admin email or `/admins/{uid}` doc).
 */
export async function checkIsNoteAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isUserAdmin(user)) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export function getGoogleDisplayName(user: User | null): string {
  if (!user) return '';
  const fromProfile = (user.displayName || '').trim().replace(/\s+/g, ' ');
  if (fromProfile.length >= 2) return fromProfile.slice(0, 60);
  const emailPrefix = (user.email || '').split('@')[0]?.trim() || '';
  if (emailPrefix.length >= 2) return emailPrefix.slice(0, 60);
  return 'Google User';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface FirestoreNoteComment {
  id: string;
  noteSlug: string;
  parentId: string | null;
  authorName: string;
  authorRole: string;
  content: string;
  likes: number;
  authorUid: string;
  isAnonymous: boolean;
  isVerifiedAuthor: boolean;
  createdAt: string;
}

// Tiny in-memory guard solely to prevent React StrictMode dev double-mount from double-counting a single open
const recentVisitTimestamps = new Map<string, number>();

function isValidSlug(slug: string): boolean {
  return /^[a-z0-9-]{2,80}$/.test(slug);
}

function generateCommentId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `cmt_${Date.now().toString(36)}_${rand}`;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

/**
 * Ensures the parent `/notes/{noteSlug}` stats document exists in Firestore.
 * Required before creating comments inside `/notes/{noteSlug}/comments/{commentId}`.
 */
export async function ensureNoteStatsDoc(noteSlug: string): Promise<number> {
  const slug = noteSlug.trim().toLowerCase();
  if (!isValidSlug(slug)) return 0;

  const path = `notes/${slug}`;
  const noteRef = doc(db, 'notes', slug);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(noteRef);
      if (snap.exists()) {
        const currentViews = Number(snap.data()?.views) || 1;
        return currentViews;
      }
      tx.set(noteRef, {
        slug,
        views: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 1;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Records a visit for a specific note in Firestore (`/notes/{noteSlug}`).
 * Increments `views` atomically by +1 on every visit (including repeat visits and refreshes).
 */
export async function recordNoteView(noteSlug: string): Promise<number> {
  const slug = noteSlug.trim().toLowerCase();
  if (!isValidSlug(slug)) return 0;

  const path = `notes/${slug}`;
  const noteRef = doc(db, 'notes', slug);

  // Prevent React 18/19 StrictMode immediate double-effect on the exact same mount (< 500ms)
  const now = Date.now();
  const lastTs = recentVisitTimestamps.get(slug) || 0;
  if (now - lastTs < 500) {
    try {
      const snap = await getDoc(noteRef);
      return snap.exists() ? Number(snap.data()?.views) || 1 : 0;
    } catch {
      return 0;
    }
  }
  recentVisitTimestamps.set(slug, now);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(noteRef);
      if (!snap.exists()) {
        tx.set(noteRef, {
          slug,
          views: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return 1;
      }
      const prevViews = Number(snap.data()?.views) || 0;
      const nextViews = Math.max(1, prevViews + 1);
      tx.update(noteRef, {
        views: nextViews,
        updatedAt: serverTimestamp(),
      });
      return nextViews;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Real-time subscription to a single note's live view counter at `/notes/{noteSlug}`.
 */
export function subscribeNoteViews(
  noteSlug: string,
  onViews: (views: number) => void
): () => void {
  const slug = noteSlug.trim().toLowerCase();
  if (!isValidSlug(slug)) return () => {};

  const path = `notes/${slug}`;
  const noteRef = doc(db, 'notes', slug);

  return onSnapshot(
    noteRef,
    (snap) => {
      if (snap.exists()) {
        const count = Number(snap.data()?.views);
        if (Number.isFinite(count) && count >= 0) {
          onViews(count);
        }
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch {
        // Logged via handleFirestoreError; avoid crashing view subscription UI
      }
    }
  );
}

/**
 * Real-time subscription to all note view counters (`/notes`) for the `/notes` archive index.
 */
export function subscribeAllNoteViews(
  onMap: (viewsBySlug: Record<string, number>) => void
): () => void {
  const q = query(collection(db, 'notes'), where('views', '>=', 1));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, number> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const slug = typeof data?.slug === 'string' ? data.slug : docSnap.id;
        const views = Number(data?.views) || 0;
        if (views > 0) {
          map[slug] = views;
        }
      });
      onMap(map);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'notes');
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

/**
 * Real-time subscription to a note's strictly isolated comments subcollection:
 * `/notes/{noteSlug}/comments`
 */
export function subscribeNoteComments(
  noteSlug: string,
  onComments: (comments: FirestoreNoteComment[]) => void,
  onError?: (err: Error) => void
): () => void {
  const slug = noteSlug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    onComments([]);
    return () => {};
  }

  const path = `notes/${slug}/comments`;
  const commentsRef = collection(db, 'notes', slug, 'comments');
  const q = query(commentsRef, where('noteSlug', '==', slug));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: FirestoreNoteComment[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data || data.noteSlug !== slug) return;
        list.push({
          id: docSnap.id,
          noteSlug: slug,
          parentId: typeof data.parentId === 'string' && data.parentId.length > 0 ? data.parentId : null,
          authorName: String(data.authorName || ''),
          authorRole: String(data.authorRole || ''),
          content: String(data.content || ''),
          likes: Math.max(0, Number(data.likes) || 0),
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
          isAnonymous: Boolean(data.isAnonymous),
          isVerifiedAuthor: Boolean(data.isVerifiedAuthor),
          createdAt: timestampToIso(data.createdAt),
        });
      });
      onComments(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface CreateNoteCommentInput {
  noteSlug: string;
  authorRole?: string;
  content: string;
  parentId?: string | null;
  isAnonymous: boolean;
  lang: 'id' | 'en';
}

/**
 * Requires verified Google Sign-In, moderates (Layer 1 deterministic + Layer 2 server AI check),
 * and persists a new comment strictly inside `/notes/{noteSlug}/comments/{commentId}` in Firestore.
 */
export async function addNoteComment(input: CreateNoteCommentInput): Promise<FirestoreNoteComment> {
  const slug = input.noteSlug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error(input.lang === 'id' ? 'Slug catatan tidak valid.' : 'Invalid note slug.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error(
      input.lang === 'id'
        ? 'Silakan login dengan akun Google terlebih dahulu untuk mengirim komentar.'
        : 'Please sign in with your Google account first to post a comment.'
    );
  }

  const isAnonymous = Boolean(input.isAnonymous);
  const isVerifiedAuthor = isVerifiedBadgeUser(currentUser);
  const authorName = isAnonymous ? 'Anonymous' : getGoogleDisplayName(currentUser);
  const authorRole = isAnonymous ? '' : (input.authorRole || '').trim().slice(0, 60);
  const content = input.content.trim().slice(0, 1500);
  const parentId = (input.parentId || '').trim().slice(0, 128);

  // Layer 1: Deterministic anti-link + multilingual anti-toxic (including leetspeak & homoglyphs)
  const localMod = moderateCommentFields({ authorName, authorRole, content });
  if (!localMod.allowed) {
    throw new Error(
      input.lang === 'id'
        ? localMod.messageId || 'Komentar ditolak.'
        : localMod.messageEn || 'Comment blocked.'
    );
  }

  // Layer 2: Optional server-side multilingual semantic safety & rate-limit pre-check
  // Only block when the moderation endpoint explicitly responds with `allowed: false` (400/429).
  // If the endpoint isn't mounted (e.g., 404 on static Vercel / external Worker proxy), rely on Layer 1 + Firestore rules.
  let moderationRejection: Error | null = null;
  try {
    const res = await fetch('/api/notes/moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName, authorRole, content }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.status !== 404 && res.status !== 405 && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.allowed === false) {
        const msg = input.lang === 'id' ? data?.error : data?.errorEn || data?.error;
        moderationRejection = new Error(
          msg ||
            (input.lang === 'id'
              ? 'Komentar ditolak oleh filter keamanan.'
              : 'Comment was rejected by the moderation filter.')
        );
      }
    }
  } catch {
    // Network/proxy unavailable — Layer 1 deterministic moderation + Firestore security rules remain active
  }
  if (moderationRejection) {
    throw moderationRejection;
  }

  // Ensure parent `/notes/{noteSlug}` document exists (enforced by Firestore rules)
  await ensureNoteStatsDoc(slug);

  const commentId = generateCommentId();
  const path = `notes/${slug}/comments/${commentId}`;
  const commentRef = doc(db, 'notes', slug, 'comments', commentId);
  const authorUid = currentUser.uid;

  try {
    await setDoc(commentRef, {
      noteSlug: slug,
      parentId,
      authorName,
      authorRole,
      content,
      likes: 0,
      authorUid,
      isAnonymous,
      isVerifiedAuthor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    id: commentId,
    noteSlug: slug,
    parentId: parentId || null,
    authorName,
    authorRole,
    content,
    likes: 0,
    authorUid,
    isAnonymous,
    isVerifiedAuthor,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Atomically increments (+1) or decrements (-1) `likes` on a comment inside `/notes/{noteSlug}/comments/{commentId}`.
 */
export async function toggleNoteCommentLike(
  noteSlug: string,
  commentId: string,
  delta: 1 | -1
): Promise<number> {
  const slug = noteSlug.trim().toLowerCase();
  const path = `notes/${slug}/comments/${commentId}`;
  const commentRef = doc(db, 'notes', slug, 'comments', commentId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(commentRef);
      if (!snap.exists()) return 0;
      const currentLikes = Math.max(0, Number(snap.data()?.likes) || 0);
      const nextLikes = delta === 1 ? currentLikes + 1 : Math.max(0, currentLikes - 1);
      if (nextLikes === currentLikes) return currentLikes;

      tx.update(commentRef, {
        likes: nextLikes,
        updatedAt: serverTimestamp(),
      });
      return nextLikes;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Deletes a comment inside `/notes/{noteSlug}/comments/{commentId}`.
 * Strictly enforces that only the comment's authenticated owner (`authorUid === currentUser.uid`)
 * or a verified Admin can delete the comment (mirrored by Firestore Security Rules).
 */
export async function deleteNoteComment(
  noteSlug: string,
  commentId: string,
  lang: 'en' | 'id' = 'id'
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error(
      lang === 'id'
        ? 'Silakan masuk dengan akun Google terlebih dahulu untuk menghapus komentar.'
        : 'Please sign in with Google first to delete comments.'
    );
  }

  const slug = noteSlug.trim().toLowerCase();
  const path = `notes/${slug}/comments/${commentId}`;
  const commentRef = doc(db, 'notes', slug, 'comments', commentId);

  let targetAuthorUid = '';
  try {
    const snap = await getDoc(commentRef);
    if (!snap.exists()) return;
    const rawAuthorUid = snap.data()?.authorUid;
    targetAuthorUid = typeof rawAuthorUid === 'string' ? rawAuthorUid.trim() : '';
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const isOwnComment = Boolean(targetAuthorUid.length > 0 && targetAuthorUid === currentUser.uid);
  const isAdmin = isOwnComment ? false : await checkIsNoteAdmin(currentUser);

  if (!isOwnComment && !isAdmin) {
    throw new Error(
      lang === 'id'
        ? 'Anda hanya dapat menghapus komentar Anda sendiri. Komentar orang lain hanya bisa dihapus oleh Admin.'
        : 'You can only delete your own comments. Other users’ comments can only be deleted by an Admin.'
    );
  }

  try {
    await deleteDoc(commentRef);
  } catch (err: any) {
    const code = String(err?.code || '');
    if (code === 'permission-denied') {
      throw new Error(
        lang === 'id'
          ? 'Akses ditolak: hanya pemilik komentar atau Admin yang dapat menghapus komentar ini.'
          : 'Permission denied: only the comment author or an Admin can delete this comment.'
      );
    }
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
