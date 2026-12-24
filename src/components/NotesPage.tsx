import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronDown,
  CornerDownRight,
  Eye,
  Heart,
  Link2,
  LogOut,
  MessageSquare,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Language } from '../types';
import { BLOG_NOTES, BlogNote, NoteSection, getLocalizedNote, getNoteBySlug } from '../data/notesData';
import { uiSfx } from '../utils/audio';
import { moderateCommentFields } from '../utils/commentModeration';
import { DitheredStampArtwork } from './NotesIndexPage';
import {
  ADMIN_EMAILS,
  auth,
  signInWithGooglePopup,
  signOutStoreUser,
} from '../lib/firestoreStore';
import {
  FirestoreNoteComment,
  addNoteComment,
  checkIsNoteAdmin,
  deleteNoteComment,
  getGoogleDisplayName,
  isVerifiedBadgeUser,
  recordNoteView,
  subscribeNoteComments,
  subscribeNoteViews,
  toggleNoteCommentLike,
} from '../lib/firestoreNotes';

type NoteComment = FirestoreNoteComment;

interface NotesPageProps {
  lang: Language;
  activeSlug: string;
  onSelectNote: (slug: string) => void;
  onBackToNotes: () => void;
  onNavigatePath: (path: string) => void;
  onEscapeBack?: () => void;
}

const LIKED_STORAGE_KEY = 'jayss_note_comment_likes_v2';
const ROLE_STORAGE_KEY = 'jayss_note_comment_role_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/**
 * Signature 8x8 dithered pixel-sky cloud tile matching AskTheCloud and the editorial reference
 */
const PixelCloudTile: React.FC<{ size?: 'sm' | 'md'; isThinking?: boolean }> = ({
  size = 'md',
  isThinking = false,
}) => {
  const dim = size === 'sm' ? 'w-5 h-5' : 'w-8 h-8';
  return (
    <div
      className={`${dim} rounded-[4px] overflow-hidden shrink-0 select-none transition-transform duration-300 ${
        isThinking ? 'scale-105 opacity-80' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 8 8" className="w-full h-full" shapeRendering="crispEdges">
        <rect width="8" height="8" fill="#0d8bf2" />
        <rect x="0" y="0" width="2" height="1" fill="#0077e6" />
        <rect x="2" y="0" width="2" height="1" fill="#3da5ff" />
        <rect x="4" y="0" width="2" height="1" fill="#8ccbff" />
        <rect x="6" y="0" width="2" height="1" fill="#d9eeff" />
        <rect x="0" y="1" width="1" height="1" fill="#0077e6" />
        <rect x="1" y="1" width="2" height="1" fill="#63b8ff" />
        <rect x="3" y="1" width="2" height="1" fill="#1a94ff" />
        <rect x="5" y="1" width="2" height="1" fill="#b8e0ff" />
        <rect x="7" y="1" width="1" height="1" fill="#ffffff" />
        <rect x="0" y="2" width="2" height="1" fill="#47abff" />
        <rect x="2" y="2" width="2" height="1" fill="#ffffff" />
        <rect x="4" y="2" width="2" height="1" fill="#0080f0" />
        <rect x="6" y="2" width="2" height="1" fill="#0073db" />
        <rect x="0" y="3" width="3" height="1" fill="#0077e6" />
        <rect x="3" y="3" width="3" height="1" fill="#52b0ff" />
        <rect x="6" y="3" width="2" height="1" fill="#0080f0" />
        <rect x="0" y="4" width="4" height="1" fill="#70bfff" />
        <rect x="4" y="4" width="2" height="1" fill="#d9eeff" />
        <rect x="6" y="4" width="2" height="1" fill="#47abff" />
        <rect x="0" y="5" width="2" height="1" fill="#b8e0ff" />
        <rect x="2" y="5" width="4" height="1" fill="#ffffff" />
        <rect x="6" y="5" width="2" height="1" fill="#8ccbff" />
        <rect x="0" y="6" width="1" height="1" fill="#8ccbff" />
        <rect x="1" y="6" width="6" height="1" fill="#ffffff" />
        <rect x="7" y="6" width="1" height="1" fill="#d9eeff" />
        <rect x="0" y="7" width="8" height="1" fill="#eef7ff" />
      </svg>
    </div>
  );
};

const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4 shrink-0' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.29 14.29A7.19 7.19 0 0 1 4.91 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.09C6.23 6.88 8.88 4.77 12 4.77z"
    />
  </svg>
);

const VerifiedAuthorBadge: React.FC<{ isId: boolean }> = ({ isId }) => (
  <span
    title={isId ? 'Akun Pemilik Terverifikasi' : 'Verified Author'}
    className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-sky-600 dark:text-sky-400 select-none align-middle"
  >
    <BadgeCheck size={14} className="fill-sky-600 dark:fill-sky-500 text-white shrink-0" aria-hidden="true" />
    <span>Verified</span>
  </span>
);

/**
 * Safely renders inline **bold**, *italic*, and `code` spans as React nodes without raw HTML injection.
 */
function renderInlineRichText(text: string): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-medium text-zinc-900 dark:text-zinc-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-zinc-800 dark:text-zinc-200">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 text-[0.86em] font-mono tabular-nums"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Clean editorial interactive diagrams rendered inside calm #F5F5F7 rounded frames
 */
const NoteDiagram: React.FC<{
  type: NonNullable<NoteSection['diagram']>;
  lang: Language;
}> = ({ type, lang }) => {
  const isId = lang === 'id';
  const [feelMode, setFeelMode] = useState<'works' | 'right'>('right');
  const [panelOpen, setPanelOpen] = useState<boolean>(true);
  const [replayKey, setReplayKey] = useState<number>(0);

  const triggerReplay = (nextMode: 'works' | 'right') => {
    uiSfx.playHover();
    setFeelMode(nextMode);
    setPanelOpen(false);
    setReplayKey((k) => k + 1);
    window.setTimeout(() => setPanelOpen(true), 45);
  };

  if (type === 'spacing-feel') {
    const isRight = feelMode === 'right';
    return (
      <div className="my-7">
        <div className="bg-[#F5F5F7] dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl px-5 py-6 sm:px-8 sm:py-7 select-none">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="inline-flex items-center bg-zinc-200/75 dark:bg-zinc-800 p-0.5 rounded-lg text-[11.5px]">
              <button
                type="button"
                onClick={() => triggerReplay('works')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !isRight
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {isId ? 'Sekadar jalan' : 'Just works'}
              </button>
              <button
                type="button"
                onClick={() => triggerReplay('right')}
                className={`px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  isRight
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {isId ? 'Terasa tepat' : 'Feels right'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => triggerReplay(feelMode)}
              className="text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 transition-colors cursor-pointer"
            >
              {isId ? 'Putar ulang transisi' : 'Replay motion'}
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200/70 dark:border-zinc-800 overflow-hidden min-h-[156px] flex items-center justify-center p-4 sm:p-5">
            <div
              key={`${feelMode}-${replayKey}`}
              className={`w-full max-w-[440px] rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-zinc-900 ${
                isRight ? 'px-5 py-5 space-y-3.5' : 'p-4 space-y-1.5'
              }`}
              style={{
                opacity: panelOpen ? 1 : 0,
                transform: panelOpen
                  ? 'translateY(0px)'
                  : isRight
                  ? 'translateY(8px)'
                  : 'translateY(26px)',
                transitionProperty: 'transform, opacity',
                transitionDuration: isRight ? '180ms' : '350ms',
                transitionTimingFunction: isRight ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'linear',
              }}
            >
              <div className={isRight ? 'pb-2.5 border-b border-zinc-200/70 dark:border-zinc-800' : ''}>
                <div className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums">
                  {isRight ? 'ease-out · 180ms' : 'linear · 350ms'}
                </div>
                <div className="text-[14.5px] font-medium text-zinc-900 dark:text-zinc-100 tracking-tight mt-0.5">
                  {isId ? 'Ritme jarak yang memberi ruang' : 'Spacing rhythm with breathing room'}
                </div>
              </div>
              <p className="text-[12.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                {isRight
                  ? isId
                    ? 'Jeda visual halus memisahkan judul dari catatan sehingga mata langsung tahu ke mana harus fokus.'
                    : 'Subtle visual breaks separate headings from notes so your eye immediately knows where to read first.'
                  : isId
                  ? 'Padding 16px seragam tanpa jeda membuat judul dan catatan terasa berdesakan.'
                  : 'Uniform 16px padding without visual pause makes headings and notes crowd into one block.'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
            <span>{isRight ? '180ms · ease-out · stepped rhythm' : '350ms · linear · uniform 16px'}</span>
            <span className={isRight ? 'text-sky-600 dark:text-sky-400 font-medium' : 'text-zinc-400 dark:text-zinc-500'}>
              {isRight ? (isId ? 'Mendarat cepat & tenang' : 'Fast upfront, settles cleanly') : isId ? 'Datar & kaku' : 'Flat speed, abrupt stop'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'average-cluster') {
    const clusterDots = [
      { x: 35, y: 46 }, { x: 40, y: 39 }, { x: 42, y: 52 }, { x: 45, y: 44 },
      { x: 47, y: 57 }, { x: 49, y: 36 }, { x: 51, y: 48 }, { x: 53, y: 42 },
      { x: 55, y: 53 }, { x: 58, y: 45 }, { x: 44, y: 61 }, { x: 38, y: 55 },
      { x: 52, y: 60 }, { x: 60, y: 51 }, { x: 48, y: 47 }, { x: 41, y: 45 },
      { x: 56, y: 38 }, { x: 46, y: 33 },
    ];

    return (
      <div className="my-7">
        <div className="bg-[#F5F5F7] dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl px-5 py-7 sm:px-9 sm:py-8 select-none">
          <div className="relative h-[180px] sm:h-[196px] w-full">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible" aria-hidden="true" focusable="false">
              {/* Quiet dashed boundary around the average cluster */}
              <ellipse
                cx="47.5"
                cy="47.5"
                rx="19"
                ry="24"
                fill="rgba(161,161,170,0.08)"
                stroke="rgba(161,161,170,0.35)"
                strokeDasharray="2 2"
                strokeWidth="0.6"
              />

              {/* Subtle refinement path leaving the cluster */}
              <path
                d="M 55 46 Q 68 38 82 24"
                fill="none"
                stroke="#0099FF"
                strokeWidth="0.65"
                strokeDasharray="1.8 1.8"
                opacity="0.7"
              />

              {/* Rough first drafts clustered at the average */}
              {clusterDots.map((dot, idx) => (
                <circle key={idx} cx={dot.x} cy={dot.y} r="1.75" fill="#A1A1AA" opacity="0.72" />
              ))}

              {/* The refined version that leaves the center */}
              <circle cx="82" cy="24" r="3.4" className="fill-[#D6EFFF] dark:fill-sky-900/70" />
              <circle cx="82" cy="24" r="2.1" fill="#0099FF" />
            </svg>

            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-zinc-400 dark:text-zinc-500">
              {isId ? 'draf awal / nilai rata-rata' : 'rough first drafts / safe midpoint'}
            </span>
            <span className="absolute top-3 right-3 sm:right-6 text-[11px] font-medium text-sky-600 dark:text-sky-400">
              {isId ? 'versi yang dipertahankan' : 'the version you keep'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'hold-to-confirm') {
    return <HoldToConfirmDemo isId={isId} />;
  }

  // 'public-reps'
  const steps = isId
    ? ['Eksperimen dipublikasikan', 'Karya yang dirilis', 'Latihan lama kembali terpakai']
    : ['Posted experiments', 'Shipped work', 'Old reps coming back into play'];

  return (
    <div className="my-7">
      <div className="bg-[#F5F5F7] dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl px-5 py-7 sm:px-8 sm:py-8 select-none">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
          {steps.map((label, idx) => (
            <div
              key={label}
              className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/75 dark:border-zinc-800 px-4 py-4 flex flex-col justify-between gap-2"
            >
              <span className="text-[11px] tabular-nums text-sky-600 dark:text-sky-400 font-medium">0{idx + 1}</span>
              <span className="text-[13.5px] leading-snug text-zinc-800 dark:text-zinc-200">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 600ms Press-and-Hold vs Instant Click comparison widget for "Friction isn't always the enemy"
 */
const HoldToConfirmDemo: React.FC<{ isId: boolean }> = ({ isId }) => {
  const [instantRevoked, setInstantRevoked] = useState(false);
  const [holdStatus, setHoldStatus] = useState<'idle' | 'holding' | 'canceled' | 'revoked'>('idle');
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const HOLD_MS = 600;

  const stopHoldLoop = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopHoldLoop();
  }, []);

  const beginHold = () => {
    if (holdStatus === 'revoked') return;
    stopHoldLoop();
    startTimeRef.current = performance.now();
    setHoldStatus('holding');
    setProgress(0);

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / HOLD_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        rafRef.current = null;
        uiSfx.playSwitch();
        setHoldStatus('revoked');
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const cancelHold = () => {
    if (holdStatus !== 'holding') return;
    stopHoldLoop();
    setProgress(0);
    setHoldStatus('canceled');
  };

  return (
    <div className="my-7">
      <div className="bg-[#F5F5F7] dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl px-5 py-6 sm:px-8 sm:py-7 select-none">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Frictionless single click */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/75 dark:border-zinc-800 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums mb-1">onClick · 0ms</div>
              <div className="text-[14px] font-medium text-zinc-900 dark:text-zinc-100">
                {isId ? 'Tanpa friksi' : 'Frictionless'}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  uiSfx.playClick();
                  setInstantRevoked((prev) => !prev);
                }}
                className={`w-full py-2.5 px-4 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  instantRevoked
                    ? 'bg-red-600 text-white'
                    : 'bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950'
                }`}
              >
                {instantRevoked
                  ? isId
                    ? 'Kunci tercabut (klik untuk reset)'
                    : 'Key revoked (click to reset)'
                  : isId
                  ? 'Cabut kunci aktif'
                  : 'Revoke active key'}
              </button>
              <p className="text-[11.5px] leading-snug text-zinc-400 dark:text-zinc-500 min-h-[30px]">
                {instantRevoked
                  ? isId
                    ? 'Langsung tereksekusi dalam 80ms — tak ada kesempatan berhenti.'
                    : 'Fired immediately in 80ms — zero chance to catch a slip.'
                  : isId
                  ? 'Satu sentuhan tak sengaja langsung memutus koneksi.'
                  : 'One stray tap immediately kills the live connection.'}
              </p>
            </div>
          </div>

          {/* Intentional 600ms press-and-hold */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200/75 dark:border-zinc-800 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-[11px] text-zinc-400 dark:text-zinc-500 tabular-nums mb-1">hold · 600ms</div>
              <div className="text-[14px] font-medium text-zinc-900 dark:text-zinc-100">
                {isId ? 'Friksi terukur' : 'Intentional friction'}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onPointerDown={beginHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onClick={() => {
                  if (holdStatus === 'revoked') {
                    uiSfx.playClick();
                    setHoldStatus('idle');
                    setProgress(0);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    if (holdStatus === 'revoked') {
                      setHoldStatus('idle');
                      setProgress(0);
                    } else {
                      beginHold();
                    }
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    cancelHold();
                  }
                }}
                className={`relative w-full py-2.5 px-4 rounded-lg text-[13px] font-medium overflow-hidden border transition-colors cursor-pointer touch-none ${
                  holdStatus === 'revoked'
                    ? 'bg-red-600 border-red-600 text-white'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-500'
                }`}
              >
                {/* Sweeping red fill bar */}
                {holdStatus !== 'revoked' && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-red-500/20 pointer-events-none"
                    style={{
                      width: `${Math.round(progress * 100)}%`,
                      transition: holdStatus === 'holding' ? 'none' : 'width 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                )}
                <span className="relative z-10">
                  {holdStatus === 'revoked'
                    ? isId
                      ? 'Terkonfirmasi (klik untuk reset)'
                      : 'Confirmed (click to reset)'
                    : holdStatus === 'holding'
                    ? isId
                      ? 'Tahan terus...'
                      : 'Keep holding...'
                    : isId
                    ? 'Tahan 0,6 dtk untuk mencabut'
                    : 'Hold 600ms to revoke'}
                </span>
              </button>
              <p className="text-[11.5px] leading-snug text-zinc-400 dark:text-zinc-500 min-h-[30px]">
                {holdStatus === 'revoked'
                  ? isId
                    ? 'Terkonfirmasi secara sadar setelah menahan 600ms.'
                    : 'Confirmed deliberately after holding for 600ms.'
                  : holdStatus === 'canceled'
                  ? isId
                    ? 'Dilepas lebih awal — batal dengan bersih, tidak ada yang berubah.'
                    : 'Released early — snapped back cleanly, nothing changed.'
                  : isId
                  ? 'Tekan & tahan; lepas lebih awal untuk langsung membatalkan.'
                  : 'Press & hold; lift your finger early to cancel cleanly.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};



/**
 * Miniature framed editorial poster inside the "Next Note" card (mirrors bottom of reference image)
 */
const NextNotePosterThumb: React.FC<{ note: BlogNote; caption: string }> = ({ note, caption }) => {
  const gradientClass =
    note.accentHue === 'emerald'
      ? 'from-emerald-100 via-emerald-200/70 to-teal-50 dark:from-emerald-950 dark:via-emerald-900/60 dark:to-teal-950'
      : note.accentHue === 'sky'
      ? 'from-sky-100 via-blue-200/70 to-white dark:from-sky-950 dark:via-blue-900/60 dark:to-zinc-900'
      : 'from-zinc-200 via-zinc-100 to-white dark:from-zinc-800 dark:via-zinc-800/70 dark:to-zinc-900';

  const inkClass =
    note.accentHue === 'emerald'
      ? 'text-emerald-900/80 dark:text-emerald-200/90'
      : note.accentHue === 'sky'
      ? 'text-sky-900/80 dark:text-sky-200/90'
      : 'text-zinc-800 dark:text-zinc-200';

  return (
    <div className="relative w-full sm:w-[210px] h-[160px] rounded-2xl bg-[#F5F5F7] dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 flex items-center justify-center p-5 shrink-0 overflow-hidden group-hover:bg-zinc-200/70 dark:group-hover:bg-zinc-800/70 transition-colors duration-200">
      <div className="w-[92px] h-[122px] rounded-md bg-white dark:bg-zinc-900 shadow-sm border border-zinc-200/80 dark:border-zinc-800 p-2.5 flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-0.5">
        <div className={`w-full h-[64px] rounded-[4px] bg-gradient-to-br ${gradientClass} relative overflow-hidden`}>
          <div className="absolute -bottom-3 -left-2 w-14 h-10 rounded-full bg-white/60 dark:bg-white/10 blur-[1px]" />
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/75 dark:bg-white/15" />
        </div>
        <div className={`font-editorial-serif italic text-[10px] leading-tight line-clamp-2 ${inkClass}`}>
          {caption}
        </div>
        <div className="flex items-center justify-between">
          <span className="w-5 h-[2px] bg-zinc-200 dark:bg-zinc-700 rounded-full" />
          <span className="text-[7px] text-zinc-400 dark:text-zinc-500">jayss.id</span>
        </div>
      </div>
      <span
        className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/90 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 group-hover:text-zinc-950 dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
        aria-hidden="true"
      >
        <ArrowUpRight size={13} />
      </span>
    </div>
  );
};

function formatRelativeTime(isoDate: string, isId: boolean): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return isId ? 'Baru saja' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isId ? `${diffMin} mnt lalu` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isId ? `${diffHr} jam lalu` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return isId ? `${diffDay} hari lalu` : `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString(isId ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const NotesPage: React.FC<NotesPageProps> = ({
  lang,
  activeSlug,
  onSelectNote,
  onBackToNotes,
  onNavigatePath,
  onEscapeBack,
}) => {
  const isId = lang === 'id';
  const currentNote = useMemo(() => getNoteBySlug(activeSlug), [activeSlug]);
  const noteContent = useMemo(() => getLocalizedNote(currentNote, lang), [currentNote, lang]);

  const currentIdx = BLOG_NOTES.findIndex((n) => n.slug === currentNote.slug);
  const nextNote = BLOG_NOTES[(currentIdx + 1) % BLOG_NOTES.length];
  const nextNoteContent = useMemo(() => getLocalizedNote(nextNote, lang), [nextNote, lang]);

  // Index switcher & FAQ accordion state
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // "Ask about this note" state (wired to real /api/ask-cloud endpoint)
  const [askInput, setAskInput] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askAnswer, setAskAnswer] = useState<string | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  // Live Firestore view counter & Google Auth state (required for commenting)
  const [viewCount, setViewCount] = useState<number | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const currentUserUid = authUser?.uid || null;
  const isVerifiedSession = Boolean(authUser && authUser.emailVerified && currentUserUid);
  const googleDisplayName = useMemo(() => getGoogleDisplayName(authUser), [authUser]);
  const isVerifiedOwner = useMemo(() => isVerifiedBadgeUser(authUser), [authUser]);
  const [isAdminFromRegistry, setIsAdminFromRegistry] = useState(false);

  const isAdminUser = useMemo(() => {
    if (!isVerifiedSession) return false;
    const email = authUser?.email?.toLowerCase() || '';
    return ADMIN_EMAILS.includes(email) || isAdminFromRegistry;
  }, [authUser, isVerifiedSession, isAdminFromRegistry]);

  const isOwnComment = (authorUid?: string): boolean => {
    if (!isVerifiedSession || !currentUserUid || !authorUid) return false;
    return authorUid.trim().length > 0 && authorUid === currentUserUid;
  };

  const canDeleteComment = (authorUid?: string): boolean => {
    if (!isVerifiedSession) return false;
    return isAdminUser || isOwnComment(authorUid);
  };

  // Comments state (strictly isolated per note in Firestore: /notes/{noteSlug}/comments)
  const commentsSectionRef = useRef<HTMLElement | null>(null);
  const [comments, setComments] = useState<NoteComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentsRetryTick, setCommentsRetryTick] = useState(0);
  const [commentSort, setCommentSort] = useState<'newest' | 'helpful'>('newest');

  const savedRole = useMemo(() => readJsonStorage<string>(ROLE_STORAGE_KEY, ''), []);
  const [postAsAnonymous, setPostAsAnonymous] = useState<boolean>(false);
  const [authorRole, setAuthorRole] = useState(savedRole);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Delete confirmation & status state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Inline reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyAsAnonymous, setReplyAsAnonymous] = useState<boolean>(false);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // Local liked comment keys scoped per note (`${noteSlug}:${commentId}`)
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() =>
    readJsonStorage<Record<string, boolean>>(LIKED_STORAGE_KEY, {})
  );

  // Track signed-in Google user for commenting, verified badge & ownership/admin delete
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setConfirmDeleteId(null);
      setDeleteError(null);
      if (user) {
        setAuthError(null);
      } else {
        setIsAdminFromRegistry(false);
      }
    });
    return () => unsub();
  }, []);

  // Also check Firestore `/admins/{uid}` registry so delegated admins have moderation delete access
  useEffect(() => {
    let active = true;
    if (!authUser || !authUser.emailVerified) {
      setIsAdminFromRegistry(false);
      return;
    }
    checkIsNoteAdmin(authUser)
      .then((isAdmin) => {
        if (active) setIsAdminFromRegistry(isAdmin);
      })
      .catch(() => {
        if (active) setIsAdminFromRegistry(false);
      });
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleGoogleSignIn = async () => {
    if (authLoading) return;
    uiSfx.playClick();
    setAuthLoading(true);
    setAuthError(null);
    setSubmitError(null);
    setReplyError(null);
    try {
      const user = await signInWithGooglePopup();
      setAuthUser(user);
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthError(
          isId
            ? 'Gagal masuk dengan Google. Pastikan popup tidak diblokir browser lalu coba lagi.'
            : 'Could not sign in with Google. Make sure popups are allowed and try again.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    uiSfx.playClick();
    try {
      await signOutStoreUser();
      setAuthUser(null);
      setPostAsAnonymous(false);
      setReplyAsAnonymous(false);
    } catch {}
  };

  // Reset per-article UI state when switching notes
  useEffect(() => {
    setOpenFaqIdx(null);
    setAskAnswer(null);
    setAskError(null);
    setAskInput('');
    setReplyingToId(null);
    setSubmitError(null);
    setSubmitSuccess(null);
    setConfirmDeleteId(null);
    setDeletingCommentId(null);
    setDeleteError(null);
    setViewCount(null);
    setComments([]);
    setCommentsLoading(true);
    setCommentsError(null);
  }, [currentNote.slug]);

  // Allow pressing Escape to close/return cleanly when not typing in an input
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (isArchiveOpen) {
        setIsArchiveOpen(false);
        return;
      }
      e.preventDefault();
      if (onEscapeBack) {
        onEscapeBack();
      } else {
        onBackToNotes();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isArchiveOpen, onEscapeBack, onBackToNotes]);

  // Record visit (+1 per browser session) & subscribe to real-time Firestore view count for this note
  useEffect(() => {
    let active = true;
    const unsubViews = subscribeNoteViews(currentNote.slug, (views) => {
      if (active) setViewCount(views);
    });

    recordNoteView(currentNote.slug)
      .then((views) => {
        if (active && views > 0) setViewCount(views);
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubViews();
    };
  }, [currentNote.slug]);

  // Subscribe to this note's isolated Firestore comments subcollection `/notes/{slug}/comments`
  useEffect(() => {
    let active = true;
    setCommentsLoading(true);
    setCommentsError(null);

    const unsub = subscribeNoteComments(
      currentNote.slug,
      (list) => {
        if (!active) return;
        setComments(list);
        setCommentsLoading(false);
        setCommentsError(null);
      },
      () => {
        if (!active) return;
        setCommentsLoading(false);
        setCommentsError(
          isId
            ? 'Gagal memuat komentar dari Firestore. Silakan coba muat ulang.'
            : 'Could not load comments from Firestore right now. Please try again.'
        );
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [currentNote.slug, isId, commentsRetryTick]);

  const handleCopyShareLink = async () => {
    uiSfx.playClick();
    const shareUrl = `https://jayss.id/notes/${currentNote.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {}
      document.body.removeChild(ta);
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleAskNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = askInput.trim();
    if (!q || askLoading) return;
    uiSfx.playClick();
    setAskLoading(true);
    setAskError(null);

    try {
      const contextualQuestion = `Regarding Jason's note "${noteContent.title}": ${q}`.slice(0, 250);
      const res = await fetch('/api/ask-cloud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: contextualQuestion, lang }),
      });
      const data = await res.json();
      if (data?.reply) {
        setAskAnswer(String(data.reply));
        setAskInput('');
      } else {
        throw new Error('Empty reply');
      }
    } catch {
      setAskError(
        isId
          ? 'Awan sedang beristirahat sejenak. Coba ajukan pertanyaan lagi sebentar lagi.'
          : 'The cloud is resting for a moment. Please try asking again shortly.'
      );
    } finally {
      setAskLoading(false);
    }
  };

  const handleCreateComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!authUser || !authUser.emailVerified) {
      setSubmitError(
        isId
          ? 'Silakan login dengan akun Google terlebih dahulu untuk mengirim komentar.'
          : 'Please sign in with Google first to post a comment.'
      );
      return;
    }

    const effectiveName = postAsAnonymous ? 'Anonymous' : googleDisplayName;
    const cleanRole = postAsAnonymous ? '' : authorRole.trim();
    const cleanContent = commentText.trim();

    if (cleanContent.length < 2) {
      setSubmitError(isId ? 'Tulis komentar terlebih dahulu.' : 'Please write a short comment first.');
      return;
    }

    const clientMod = moderateCommentFields({
      authorName: effectiveName,
      authorRole: cleanRole,
      content: cleanContent,
    });
    if (!clientMod.allowed) {
      setSubmitError(isId ? clientMod.messageId || '' : clientMod.messageEn || '');
      return;
    }

    uiSfx.playClick();
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await addNoteComment({
        noteSlug: currentNote.slug,
        authorRole: cleanRole,
        content: cleanContent,
        parentId: null,
        isAnonymous: postAsAnonymous,
        lang,
      });

      if (!postAsAnonymous) {
        writeJsonStorage(ROLE_STORAGE_KEY, cleanRole);
      }
      setCommentText('');
      setSubmitSuccess(isId ? 'Komentar Anda berhasil dipublikasikan.' : 'Your comment has been published.');
      window.setTimeout(() => setSubmitSuccess(null), 3500);
    } catch (err: any) {
      setSubmitError(
        err?.message || (isId ? 'Gagal mengirim komentar. Silakan coba lagi.' : 'Failed to post comment. Please retry.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (replySubmitting) return;
    if (!authUser || !authUser.emailVerified) {
      setReplyError(
        isId
          ? 'Silakan login dengan akun Google terlebih dahulu untuk membalas.'
          : 'Please sign in with Google first to post a reply.'
      );
      return;
    }

    const effectiveName = replyAsAnonymous ? 'Anonymous' : googleDisplayName;
    const cleanRole = replyAsAnonymous ? '' : authorRole.trim();
    const cleanContent = replyText.trim();

    if (cleanContent.length < 2) {
      setReplyError(isId ? 'Balasan tidak boleh kosong.' : 'Reply cannot be empty.');
      return;
    }

    const clientMod = moderateCommentFields({
      authorName: effectiveName,
      authorRole: cleanRole,
      content: cleanContent,
    });
    if (!clientMod.allowed) {
      setReplyError(isId ? clientMod.messageId || '' : clientMod.messageEn || '');
      return;
    }

    uiSfx.playClick();
    setReplySubmitting(true);
    setReplyError(null);

    try {
      await addNoteComment({
        noteSlug: currentNote.slug,
        authorRole: cleanRole,
        content: cleanContent,
        parentId,
        isAnonymous: replyAsAnonymous,
        lang,
      });

      setReplyText('');
      setReplyingToId(null);
    } catch (err: any) {
      setReplyError(err?.message || (isId ? 'Gagal mengirim balasan.' : 'Failed to post reply.'));
    } finally {
      setReplySubmitting(false);
    }
  };

  const handleToggleLike = async (commentId: string) => {
    uiSfx.playHover();
    const likeKey = `${currentNote.slug}:${commentId}`;
    const alreadyLiked = Boolean(likedIds[likeKey]);
    const delta: 1 | -1 = alreadyLiked ? -1 : 1;

    const nextLiked = { ...likedIds, [likeKey]: !alreadyLiked };
    setLikedIds(nextLiked);
    writeJsonStorage(LIKED_STORAGE_KEY, nextLiked);
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, likes: Math.max(0, c.likes + delta) } : c))
    );

    try {
      await toggleNoteCommentLike(currentNote.slug, commentId, delta);
    } catch {
      // Revert optimistic toggle if Firestore write fails
      const revertedLiked = { ...likedIds, [likeKey]: alreadyLiked };
      setLikedIds(revertedLiked);
      writeJsonStorage(LIKED_STORAGE_KEY, revertedLiked);
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, likes: Math.max(0, c.likes - delta) } : c))
      );
    }
  };

  const handleDeleteComment = async (target: NoteComment) => {
    if (deletingCommentId) return;
    if (!canDeleteComment(target.authorUid)) {
      setDeleteError(
        isId
          ? 'Anda hanya dapat menghapus komentar Anda sendiri. Komentar orang lain hanya bisa dihapus oleh Admin.'
          : 'You can only delete your own comments. Other users’ comments can only be deleted by an Admin.'
      );
      setConfirmDeleteId(null);
      return;
    }

    uiSfx.playClick();
    setDeletingCommentId(target.id);
    setDeleteError(null);
    try {
      await deleteNoteComment(currentNote.slug, target.id, lang);
      setConfirmDeleteId(null);
    } catch (err: any) {
      setDeleteError(
        err?.message ||
          (isId
            ? 'Gagal menghapus komentar. Hanya pemilik komentar atau Admin yang diizinkan.'
            : 'Failed to delete comment. Only the comment author or an Admin is allowed.')
      );
    } finally {
      setDeletingCommentId(null);
    }
  };

  // Organize threaded top-level comments and replies
  const { topLevelComments, repliesByParent, visibleCommentCount } = useMemo(() => {
    const tops: NoteComment[] = [];
    const byParent: Record<string, NoteComment[]> = {};
    for (const c of comments) {
      if (c.parentId) {
        if (!byParent[c.parentId]) byParent[c.parentId] = [];
        byParent[c.parentId].push(c);
      } else {
        tops.push(c);
      }
    }
    // Replies render chronologically (oldest -> newest)
    for (const key of Object.keys(byParent)) {
      byParent[key].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    }
    if (commentSort === 'helpful') {
      tops.sort((a, b) => b.likes - a.likes || Date.parse(b.createdAt) - Date.parse(a.createdAt));
    } else {
      tops.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    const visibleReplies = tops.reduce((acc, top) => acc + (byParent[top.id]?.length || 0), 0);
    return {
      topLevelComments: tops,
      repliesByParent: byParent,
      visibleCommentCount: tops.length + visibleReplies,
    };
  }, [comments, commentSort]);

  return (
    <main className="relative min-h-screen bg-white dark:bg-[#09090b] text-[#121212] dark:text-zinc-100 select-text transition-colors duration-300">
      {/* Subtle Desktop Right-Edge Utility Rail (mirrors quiet right-margin affordance in reference) */}
      <aside
        aria-label="Reading quick actions"
        className="hidden xl:flex fixed right-7 top-1/2 -translate-y-1/2 z-20 flex-col items-center gap-4 text-zinc-400 dark:text-zinc-500"
      >
        {viewCount !== null && (
          <>
            <div
              title={isId ? `${viewCount} kali dilihat` : `${viewCount} views`}
              className="flex flex-col items-center gap-1 text-zinc-400 dark:text-zinc-500"
            >
              <Eye size={14} aria-hidden="true" />
              <span className="text-[11px] tabular-nums">{viewCount.toLocaleString(isId ? 'id-ID' : 'en-US')}</span>
            </div>
            <span className="w-px h-5 bg-zinc-200 dark:bg-zinc-800" aria-hidden="true" />
          </>
        )}
        <button
          type="button"
          onClick={() => {
            uiSfx.playClick();
            commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          title={isId ? 'Lompat ke komentar' : 'Jump to comments'}
          className="flex flex-col items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <MessageSquare size={14} />
          <span className="text-[11px] tabular-nums">{comments.length}</span>
        </button>
        <span className="w-px h-5 bg-zinc-200 dark:bg-zinc-800" aria-hidden="true" />
        <button
          type="button"
          onClick={handleCopyShareLink}
          title={isId ? 'Salin tautan catatan' : 'Copy note link'}
          className="flex flex-col items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
        >
          {copiedLink ? <Check size={14} className="text-zinc-900 dark:text-zinc-100" /> : <Link2 size={14} />}
          <span className="text-[10px] tracking-wide">
            {copiedLink ? (isId ? 'salin' : 'done') : isId ? 'bagi' : 'link'}
          </span>
        </button>
      </aside>

      {/* Main Narrow Editorial Reading Column */}
      <article
        data-flip-id={`note-card-${currentNote.slug}`}
        className="max-w-[650px] mx-auto px-5 sm:px-6 pt-28 sm:pt-36 pb-20 sm:pb-28 bg-white dark:bg-[#09090b]"
      >
        {/* Top Quiet Navigation Row */}
        <div
          data-note-page-item="true"
          className="flex items-center justify-between gap-4 mb-10 text-[13px] text-zinc-400 dark:text-zinc-500"
        >
          <button
            type="button"
            onClick={() => {
              uiSfx.playClick();
              onBackToNotes();
            }}
            className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer lowercase whitespace-nowrap"
          >
            <ArrowLeft size={13} />
            <span>{isId ? 'catatan' : 'notes'}</span>
          </button>

          {BLOG_NOTES.length > 1 && (
            <button
              type="button"
              onClick={() => {
                uiSfx.playClick();
                setIsArchiveOpen((prev) => !prev);
              }}
              aria-expanded={isArchiveOpen}
              className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer lowercase whitespace-nowrap"
            >
              <span>
                {isId ? `semua catatan (${BLOG_NOTES.length})` : `all notes (${BLOG_NOTES.length})`}
              </span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${isArchiveOpen ? 'rotate-180' : ''}`}
              />
            </button>
          )}
        </div>

        {/* Collapsible Clean Notes Archive List */}
        {isArchiveOpen && (
          <div className="mb-10 pb-6 border-b border-zinc-100 dark:border-zinc-800 space-y-1">
            {BLOG_NOTES.map((item) => {
              const loc = getLocalizedNote(item, lang);
              const isCurrent = item.slug === currentNote.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => {
                    uiSfx.playClick();
                    setIsArchiveOpen(false);
                    if (!isCurrent) onSelectNote(item.slug);
                  }}
                  className={`w-full text-left py-2.5 px-3 -mx-3 rounded-lg flex items-baseline justify-between gap-4 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-zinc-100/90 dark:bg-zinc-900 text-zinc-950 dark:text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/60 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  <span className="text-[14px] truncate">{loc.title}</span>
                  <span className="text-[12px] text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums">{loc.dateLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Editorial Hero Header (matches reference screenshot top composition + shared Flip elements) */}
        <header className="mb-11">
          <div
            data-flip-id={`note-cover-${currentNote.slug}`}
            className="w-20 h-20 sm:w-24 sm:h-24 mb-6 overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shrink-0"
          >
            <DitheredStampArtwork
              artworkId={currentNote.artworkId}
              inkColor={currentNote.inkColor}
              midColor={currentNote.midColor}
              tintColor={currentNote.tintColor}
            />
          </div>

          <h1
            data-flip-id={`note-title-${currentNote.slug}`}
            className="font-editorial-serif italic font-normal text-[40px] sm:text-[54px] leading-[1.06] tracking-[-0.02em] text-[#111111] dark:text-white mb-4"
            style={{ textWrap: 'balance' }}
          >
            {noteContent.title}
          </h1>

          <p
            data-note-page-item="true"
            className="text-[16px] sm:text-[17.5px] leading-[1.6] text-zinc-600 dark:text-zinc-400 font-normal mb-5"
          >
            {noteContent.subtitle}
          </p>

          {/* Clean unboxed editorial metadata line (zero pills) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-zinc-400 dark:text-zinc-500">
            <time
              data-flip-id={`note-date-${currentNote.slug}`}
              dateTime={currentNote.publishedAt}
              className="inline-block"
            >
              {noteContent.dateLabel}
            </time>
            <span data-note-page-item="true" aria-hidden="true">·</span>
            <span data-note-page-item="true">{noteContent.readTime}</span>
            {viewCount !== null && (
              <>
                <span data-note-page-item="true" aria-hidden="true">·</span>
                <span
                  data-note-page-item="true"
                  className="inline-flex items-center gap-1 tabular-nums text-zinc-500 dark:text-zinc-400"
                >
                  <Eye size={12} aria-hidden="true" />
                  <span>
                    {viewCount.toLocaleString(isId ? 'id-ID' : 'en-US')}{' '}
                    {isId ? 'dilihat' : viewCount === 1 ? 'view' : 'views'}
                  </span>
                </span>
              </>
            )}
            {noteContent.tags.map((tag) => (
              <React.Fragment key={tag}>
                <span data-note-page-item="true" aria-hidden="true">·</span>
                <span
                  data-note-page-item="true"
                  className="underline underline-offset-4 decoration-zinc-300 dark:decoration-zinc-700 text-zinc-500 dark:text-zinc-400"
                >
                  {tag}
                </span>
              </React.Fragment>
            ))}
          </div>
        </header>

        {/* "In short" Summary & 2-Column Editorial Key-Value Table */}
        <section
          data-note-page-item="true"
          className="mb-12 pt-7 border-t border-zinc-100 dark:border-zinc-800"
        >
          <h2 className="text-[15px] font-medium text-[#111111] dark:text-white tracking-tight mb-2.5">
            {noteContent.inShortHeading}
          </h2>
          <p className="text-[15px] leading-[1.72] text-zinc-600 dark:text-zinc-400 mb-6">{noteContent.inShortSummary}</p>

          <dl className="space-y-2 text-[13.5px]">
            {noteContent.specs.map((row) => (
              <div key={row.label} className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-0.5 sm:gap-4">
                <dt className="text-zinc-400 dark:text-zinc-500">{row.label}</dt>
                <dd className="text-zinc-800 dark:text-zinc-200">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Structured Long-Form Body Sections + Interactive Visual Diagrams */}
        <div className="space-y-10">
          {noteContent.sections.map((sec) => (
            <section key={sec.id} id={sec.id} data-note-page-item="true">
              <h2 className="text-[19px] sm:text-[21px] font-medium tracking-[-0.015em] text-[#111111] dark:text-white mb-3.5">
                {sec.heading}
              </h2>

              <div className="space-y-4">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-[15.5px] leading-[1.78] text-zinc-700 dark:text-zinc-300">
                    {renderInlineRichText(p.text)}
                    {p.linkLabel && p.linkHref && p.linkHref.startsWith('/') && !p.linkHref.startsWith('//') && (
                      <a
                        href={p.linkHref}
                        onClick={(e) => {
                          e.preventDefault();
                          uiSfx.playClick();
                          onNavigatePath(p.linkHref!);
                        }}
                        className="text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 underline underline-offset-4 decoration-sky-300/80 dark:decoration-sky-700/80 transition-colors"
                      >
                        {p.linkLabel}
                      </a>
                    )}
                    {p.afterLink ? renderInlineRichText(p.afterLink) : ''}
                  </p>
                ))}
              </div>

              {sec.table && (
                <div className="my-7 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13.5px] leading-[1.6]">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-500">
                        {sec.table.headers.map((header) => (
                          <th key={header} className="py-2.5 pr-4 font-normal text-[12px] tracking-wide">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-zinc-700 dark:text-zinc-300">
                      {sec.table.rows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {row.map((cell, cellIdx) => (
                            <td
                              key={cellIdx}
                              className={`py-3.5 pr-4 align-top ${
                                cellIdx === 0 ? 'whitespace-nowrap text-zinc-900 dark:text-zinc-100' : ''
                              }`}
                            >
                              {renderInlineRichText(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sec.bullets && sec.bullets.length > 0 && (
                <figure className="my-7">
                  <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 border-t border-b border-zinc-100 dark:border-zinc-800">
                    {sec.bullets.map((item) => (
                      <li
                        key={item.label}
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-1 sm:gap-5 text-[14px] leading-[1.65]"
                      >
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{item.label}</span>
                        <span className="text-zinc-600 dark:text-zinc-400">{item.detail}</span>
                      </li>
                    ))}
                  </ul>
                  {sec.bulletsCaption && (
                    <figcaption className="text-[12.5px] leading-[1.6] text-zinc-400 dark:text-zinc-500 mt-3">
                      {sec.bulletsCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {sec.diagram && (
                <figure>
                  <NoteDiagram type={sec.diagram} lang={lang} />
                  {sec.diagramCaption && (
                    <figcaption className="text-[12.5px] leading-[1.6] text-zinc-400 dark:text-zinc-500 -mt-3 mb-2">
                      {sec.diagramCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {sec.afterParagraphs && sec.afterParagraphs.length > 0 && (
                <div className="space-y-4 mt-6">
                  {sec.afterParagraphs.map((p, idx) => (
                    <p key={idx} className="text-[15.5px] leading-[1.78] text-zinc-700 dark:text-zinc-300">
                      {renderInlineRichText(p.text)}
                      {p.linkLabel && p.linkHref && p.linkHref.startsWith('/') && !p.linkHref.startsWith('//') && (
                        <a
                          href={p.linkHref}
                          onClick={(e) => {
                            e.preventDefault();
                            uiSfx.playClick();
                            onNavigatePath(p.linkHref!);
                          }}
                          className="text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 underline underline-offset-4 decoration-sky-300/80 dark:decoration-sky-700/80 transition-colors"
                        >
                          {p.linkLabel}
                        </a>
                      )}
                      {p.afterLink ? renderInlineRichText(p.afterLink) : ''}
                    </p>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Questions Accordion + Embedded "Ask about this note" Cloud Bar */}
        <section className="mt-16 pt-10 border-t border-zinc-100 dark:border-zinc-800">
          <h2 className="text-[17px] sm:text-[18px] font-medium tracking-[-0.01em] text-[#111111] dark:text-white mb-4">
            {noteContent.faqHeading}
          </h2>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border-t border-b border-zinc-100 dark:border-zinc-800">
            {noteContent.faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() => {
                      uiSfx.playHover();
                      setOpenFaqIdx(isOpen ? null : idx);
                    }}
                    aria-expanded={isOpen}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-left text-[14.5px] text-zinc-800 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{renderInlineRichText(faq.question)}</span>
                    <span className="text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true">
                      {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="pb-4 pr-8 text-[14px] leading-[1.7] text-zinc-500 dark:text-zinc-400">
                      {renderInlineRichText(faq.answer)}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Embedded "Ask about this note" Cloud Row (matches reference screenshot) */}
            <div className="py-3">
              <form onSubmit={handleAskNoteSubmit} className="flex items-center gap-3">
                <PixelCloudTile size="sm" isThinking={askLoading} />
                <input
                  type="text"
                  value={askInput}
                  onChange={(e) => setAskInput(e.target.value)}
                  placeholder={noteContent.askPlaceholder}
                  disabled={askLoading}
                  className="flex-1 bg-transparent text-[14px] text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none py-1"
                />
                <button
                  type="submit"
                  disabled={!askInput.trim() || askLoading}
                  aria-label={isId ? 'Kirim pertanyaan' : 'Ask question'}
                  className="w-7 h-7 rounded-full bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-900 dark:hover:bg-white hover:text-white dark:hover:text-zinc-950 disabled:opacity-40 disabled:hover:bg-zinc-200/80 dark:disabled:hover:bg-zinc-800 disabled:hover:text-zinc-500 text-zinc-600 dark:text-zinc-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ArrowUp size={13} />
                </button>
              </form>

              {askLoading && (
                <p className="mt-2.5 pl-8 text-[13px] text-zinc-400 dark:text-zinc-500">
                  {isId ? 'Awan sedang membaca catatan ini...' : 'The cloud is reading through this note...'}
                </p>
              )}
              {askError && <p className="mt-2.5 pl-8 text-[13px] text-red-600 dark:text-red-400">{askError}</p>}
              {askAnswer && !askLoading && (
                <div className="mt-3 ml-8 p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-zinc-900 border border-transparent dark:border-zinc-800 text-[13.5px] leading-[1.68] text-zinc-700 dark:text-zinc-300">
                  {askAnswer}
                </div>
              )}
            </div>
          </div>

          <p className="mt-4 text-[12px] leading-[1.6] text-zinc-400 dark:text-zinc-500">{noteContent.colophon}</p>
        </section>

        {/* ============================================================ */}
        {/* PERSISTENT COMMENTS & DISCUSSION SECTION                     */}
        {/* ============================================================ */}
        <section
          ref={commentsSectionRef}
          id="note-comments"
          className="mt-16 pt-10 border-t border-zinc-100 dark:border-zinc-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[18px] sm:text-[19px] font-medium tracking-[-0.015em] text-[#111111] dark:text-white">
                {isId ? 'Komentar' : 'Comments'}
                <span className="ml-2 text-[14px] font-normal text-zinc-400 dark:text-zinc-500 tabular-nums">
                  {visibleCommentCount}
                </span>
              </h2>
              <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                {isId
                  ? 'Bagikan tanggapan, pertanyaan, atau pengalaman Anda tentang catatan ini.'
                  : 'Share a thought, question, or counter-point on this note.'}
              </p>
            </div>

            {topLevelComments.length > 1 && (
              <div className="inline-flex items-center bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-lg text-[12px]">
                <button
                  type="button"
                  onClick={() => setCommentSort('newest')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    commentSort === 'newest'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {isId ? 'Terbaru' : 'Newest'}
                </button>
                <button
                  type="button"
                  onClick={() => setCommentSort('helpful')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    commentSort === 'helpful'
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {isId ? 'Disukai' : 'Helpful'}
                </button>
              </div>
            )}
          </div>

          {/* Minimalist Google-Authenticated Comment Composer */}
          {!authUser ? (
            <div className="mb-10 bg-[#F5F5F7]/80 dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[14.5px] font-medium text-zinc-900 dark:text-zinc-100">
                  {isId ? 'Masuk dengan Google untuk berkomentar' : 'Sign in with Google to comment'}
                </p>
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {isId
                    ? 'Setelah masuk, Anda dapat mengirim komentar memakai nama akun Google atau sebagai Anonymous.'
                    : 'Once signed in, you can post using your Google account name or as Anonymous.'}
                </p>
                {authError && <p className="text-[12.5px] text-red-600 dark:text-red-400 pt-1">{authError}</p>}
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-900 dark:text-zinc-100 text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <GoogleLogoIcon className="w-4 h-4 shrink-0" />
                <span>
                  {authLoading
                    ? isId
                      ? 'Menghubungkan...'
                      : 'Signing in...'
                    : isId
                    ? 'Masuk dengan Google'
                    : 'Sign in with Google'}
                </span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreateComment} className="mb-10 bg-[#F5F5F7]/75 dark:bg-[#141417] border border-transparent dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 space-y-3.5">
              {/* Signed-In Account Header & Identity Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200/70 dark:border-zinc-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  {!postAsAnonymous && authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={googleDisplayName}
                      width={28}
                      height={28}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-zinc-200/80 dark:border-zinc-700 shrink-0"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="w-7 h-7 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[11px] font-medium flex items-center justify-center shrink-0"
                    >
                      {postAsAnonymous ? '?' : googleDisplayName.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[13.5px]">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {postAsAnonymous ? 'Anonymous' : googleDisplayName}
                      </span>
                      {isVerifiedOwner && <VerifiedAuthorBadge isId={isId} />}
                    </div>
                    <div className="text-[11.5px] text-zinc-400 dark:text-zinc-500 truncate">
                      {postAsAnonymous
                        ? isId
                          ? 'Nama akun Google disembunyikan'
                          : 'Google name hidden on this comment'
                        : authUser.email}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Interactive segmented toggle: Google Name vs Anonymous */}
                  <div
                    role="group"
                    aria-label={isId ? 'Pilih identitas komentar' : 'Choose comment identity'}
                    className="inline-flex items-center bg-zinc-200/70 dark:bg-zinc-800 p-0.5 rounded-lg text-[11.5px]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        uiSfx.playHover();
                        setPostAsAnonymous(false);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        !postAsAnonymous
                          ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white font-medium shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {isId ? 'Akun Google' : 'Google Name'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        uiSfx.playHover();
                        setPostAsAnonymous(true);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        postAsAnonymous
                          ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white font-medium shadow-xs'
                          : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      Anonymous
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignOut}
                    title={isId ? 'Keluar dari akun Google' : 'Sign out'}
                    className="inline-flex items-center gap-1 text-[11.5px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut size={12} aria-hidden="true" />
                    <span className="hidden sm:inline">{isId ? 'Keluar' : 'Sign out'}</span>
                  </button>
                </div>
              </div>

              {!postAsAnonymous && (
                <div>
                  <label htmlFor="note-comment-role" className="sr-only">
                    {isId ? 'Peran atau handle (opsional)' : 'Role or handle (optional)'}
                  </label>
                  <input
                    id="note-comment-role"
                    type="text"
                    maxLength={60}
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder={isId ? 'Peran / @handle (opsional)' : 'Role or @handle (optional)'}
                    className="w-full sm:w-72 bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-2 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-300 transition-colors"
                  />
                </div>
              )}

              <div>
                <label htmlFor="note-comment-body" className="sr-only">
                  {isId ? 'Tulis komentar' : 'Write a comment'}
                </label>
                <textarea
                  id="note-comment-body"
                  rows={3}
                  maxLength={1500}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    isId ? 'Tulis komentar atau pikiran Anda di sini...' : 'Write your comment or reflection here...'
                  }
                  className="w-full bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200/80 dark:border-zinc-800 px-3.5 py-3 text-[14px] leading-relaxed text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-300 transition-colors resize-y min-h-[92px]"
                />
              </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <span className="text-[12px] text-zinc-400 dark:text-zinc-500">
                <span className="tabular-nums">{commentText.length} / 1500</span>
                <span className="mx-2 text-zinc-300 dark:text-zinc-700" aria-hidden="true">·</span>
                <span>{isId ? 'Tanpa link & bahasa kasar' : 'No links or offensive language'}</span>
              </span>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111111] dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 text-white dark:text-zinc-950 text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white/80 dark:bg-zinc-950/80" aria-hidden="true" />
                <span>
                  {submitting
                    ? isId
                      ? 'Mengirim...'
                      : 'Posting...'
                    : isId
                    ? 'Kirim komentar'
                    : 'Post comment'}
                </span>
              </button>
            </div>

              {submitError && <p className="text-[13px] text-red-600 dark:text-red-400">{submitError}</p>}
              {submitSuccess && <p className="text-[13px] text-emerald-700 dark:text-emerald-400">{submitSuccess}</p>}
            </form>
          )}

          {/* Comments List (Loading / Error / Empty / Threaded Items) */}
          {commentsLoading ? (
            <div className="space-y-4 py-4">
              <div className="h-16 rounded-xl bg-zinc-100/80 dark:bg-zinc-900 animate-pulse" />
              <div className="h-16 rounded-xl bg-zinc-100/60 dark:bg-zinc-900/70 animate-pulse" />
            </div>
          ) : commentsError ? (
            <div className="py-6 text-[14px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-4 border-t border-zinc-100 dark:border-zinc-800">
              <span>{commentsError}</span>
              <button
                type="button"
                onClick={() => setCommentsRetryTick((n) => n + 1)}
                className="text-zinc-900 dark:text-zinc-100 underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {isId ? 'Coba lagi' : 'Retry'}
              </button>
            </div>
          ) : topLevelComments.length === 0 ? (
            <div className="py-8 text-center border-t border-b border-zinc-100 dark:border-zinc-800">
              <p className="text-[14px] text-zinc-400 dark:text-zinc-500">
                {isId
                  ? 'Belum ada komentar pada catatan ini. Jadilah yang pertama berbagi perspektif Anda.'
                  : 'No comments on this note yet. Be the first to leave a thought above.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {deleteError && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-800/70 flex items-center justify-between gap-3 text-[12.5px] text-red-700 dark:text-red-300">
                  <span>{deleteError}</span>
                  <button
                    type="button"
                    onClick={() => setDeleteError(null)}
                    className="text-red-500 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 font-medium cursor-pointer shrink-0"
                  >
                    {isId ? 'Tutup' : 'Dismiss'}
                  </button>
                </div>
              )}
              {topLevelComments.map((comment) => {
                const replies = repliesByParent[comment.id] || [];
                const isLiked = Boolean(likedIds[`${currentNote.slug}:${comment.id}`]);
                const isOwn = isOwnComment(comment.authorUid);
                const canDelete = canDeleteComment(comment.authorUid);
                const isAdminModerationDelete = canDelete && !isOwn && isAdminUser;
                const isConfirmingDelete = confirmDeleteId === comment.id;
                const isDeletingThis = deletingCommentId === comment.id;
                const isReplying = replyingToId === comment.id;

                return (
                  <div key={comment.id} className="py-5 first:pt-2">
                    <div className="flex items-baseline justify-between gap-3 mb-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13.5px]">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{comment.authorName}</span>
                        {comment.isVerifiedAuthor && <VerifiedAuthorBadge isId={isId} />}
                        {comment.authorRole && (
                          <>
                            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">·</span>
                            <span className="text-zinc-400 dark:text-zinc-500 text-[12.5px]">{comment.authorRole}</span>
                          </>
                        )}
                      </div>
                      <time
                        dateTime={comment.createdAt}
                        className="text-[12px] text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums"
                      >
                        {formatRelativeTime(comment.createdAt, isId)}
                      </time>
                    </div>

                    <p className="text-[14.5px] leading-[1.7] text-zinc-700 dark:text-zinc-300 whitespace-pre-line break-words mb-3">
                      {comment.content}
                    </p>

                    <div className="flex items-center gap-4 text-[12px] text-zinc-400 dark:text-zinc-500">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(comment.id)}
                        className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isLiked ? 'text-zinc-950 dark:text-white font-medium' : 'hover:text-zinc-800 dark:hover:text-zinc-200'
                        }`}
                      >
                        <Heart size={12} className={isLiked ? 'fill-zinc-900 text-zinc-900 dark:fill-white dark:text-white' : ''} />
                        <span className="tabular-nums">{comment.likes > 0 ? comment.likes : isId ? 'Suka' : 'Helpful'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          uiSfx.playClick();
                          setReplyingToId(isReplying ? null : comment.id);
                          setReplyError(null);
                          setReplyAsAnonymous(postAsAnonymous);
                        }}
                        className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                      >
                        <CornerDownRight size={12} />
                        <span>{isReplying ? (isId ? 'Batal' : 'Cancel') : isId ? 'Balas' : 'Reply'}</span>
                      </button>

                      {canDelete && (
                        <div className="inline-flex items-center gap-2 ml-auto">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={() => handleDeleteComment(comment)}
                                className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 size={12} />
                                <span>
                                  {isDeletingThis
                                    ? isId
                                      ? 'Menghapus...'
                                      : 'Deleting...'
                                    : isId
                                    ? 'Yakin hapus?'
                                    : 'Confirm delete'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
                              >
                                {isId ? 'Batal' : 'Cancel'}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                uiSfx.playClick();
                                setDeleteError(null);
                                setConfirmDeleteId(comment.id);
                              }}
                              title={
                                isAdminModerationDelete
                                  ? isId
                                    ? 'Hapus komentar pengguna ini sebagai Admin'
                                    : 'Delete this user’s comment as Admin'
                                  : isId
                                  ? 'Hapus komentar Anda'
                                  : 'Delete your comment'
                              }
                              className="inline-flex items-center gap-1 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>
                                {isAdminModerationDelete
                                  ? isId
                                    ? 'Hapus (Admin)'
                                    : 'Delete (Admin)'
                                  : isId
                                  ? 'Hapus'
                                  : 'Delete'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Inline Reply Form (Google Auth Gated) */}
                    {isReplying && (
                      <div className="mt-4 pl-4 border-l border-zinc-200 dark:border-zinc-800">
                        {!authUser ? (
                          <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
                            <span>
                              {isId
                                ? 'Masuk dengan akun Google untuk membalas komentar ini.'
                                : 'Sign in with Google to reply to this comment.'}
                            </span>
                            <button
                              type="button"
                              onClick={handleGoogleSignIn}
                              disabled={authLoading}
                              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-zinc-900 dark:text-zinc-100 text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <GoogleLogoIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{isId ? 'Masuk dengan Google' : 'Sign in with Google'}</span>
                            </button>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => handleReplySubmit(e, comment.id)}
                            className="space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                              <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                                <span>{isId ? 'Membalas sebagai' : 'Replying as'}</span>
                                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                  {replyAsAnonymous ? 'Anonymous' : googleDisplayName}
                                </span>
                                {isVerifiedOwner && <VerifiedAuthorBadge isId={isId} />}
                              </div>

                              <div className="inline-flex items-center bg-zinc-100 dark:bg-zinc-900 p-0.5 rounded-md text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => setReplyAsAnonymous(false)}
                                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                                    !replyAsAnonymous ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium shadow-xs' : 'text-zinc-500 dark:text-zinc-400'
                                  }`}
                                >
                                  {isId ? 'Google' : 'Google'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReplyAsAnonymous(true)}
                                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                                    replyAsAnonymous ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium shadow-xs' : 'text-zinc-500 dark:text-zinc-400'
                                  }`}
                                >
                                  Anonymous
                                </button>
                              </div>
                            </div>

                            <textarea
                              rows={2}
                              maxLength={1500}
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={
                                isId
                                  ? `Balas komentar ${comment.authorName}...`
                                  : `Reply to ${comment.authorName}...`
                              }
                              className="w-full bg-[#F5F5F7] dark:bg-zinc-900 rounded-lg border border-zinc-200/80 dark:border-zinc-800 px-3 py-2 text-[13.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:bg-white dark:focus:bg-zinc-950 focus:border-zinc-900 dark:focus:border-zinc-300 resize-y"
                            />
                            <div className="flex items-center gap-3">
                              <button
                                type="submit"
                                disabled={replySubmitting}
                                className="px-3.5 py-1.5 rounded-lg bg-[#111111] dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 text-white dark:text-zinc-950 text-[12px] font-medium transition-colors cursor-pointer"
                              >
                                {replySubmitting
                                  ? isId
                                    ? 'Mengirim...'
                                    : 'Sending...'
                                  : isId
                                  ? 'Kirim balasan'
                                  : 'Post reply'}
                              </button>
                              {replyError && <span className="text-[12px] text-red-600 dark:text-red-400">{replyError}</span>}
                            </div>
                          </form>
                        )}
                      </div>
                    )}

                    {/* Nested Replies */}
                    {replies.length > 0 && (
                      <div className="mt-4 pl-4 sm:pl-5 border-l border-zinc-200/80 dark:border-zinc-800 space-y-4">
                        {replies.map((reply) => {
                          const replyLiked = Boolean(likedIds[`${currentNote.slug}:${reply.id}`]);
                          const isOwnReply = isOwnComment(reply.authorUid);
                          const canDeleteReply = canDeleteComment(reply.authorUid);
                          const isAdminReplyDelete = canDeleteReply && !isOwnReply && isAdminUser;
                          const isConfirmingReplyDelete = confirmDeleteId === reply.id;
                          const isDeletingReply = deletingCommentId === reply.id;
                          return (
                            <div key={reply.id}>
                              <div className="flex items-baseline justify-between gap-2 mb-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{reply.authorName}</span>
                                  {reply.isVerifiedAuthor && <VerifiedAuthorBadge isId={isId} />}
                                </div>
                                <time
                                  dateTime={reply.createdAt}
                                  className="text-[11.5px] text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums"
                                >
                                  {formatRelativeTime(reply.createdAt, isId)}
                                </time>
                              </div>
                              <p className="text-[13.5px] leading-[1.65] text-zinc-600 dark:text-zinc-400 whitespace-pre-line break-words mb-2">
                                {reply.content}
                              </p>
                              <div className="flex items-center gap-4 text-[11.5px] text-zinc-400 dark:text-zinc-500">
                                <button
                                  type="button"
                                  onClick={() => handleToggleLike(reply.id)}
                                  className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                    replyLiked ? 'text-zinc-950 dark:text-white font-medium' : 'hover:text-zinc-800 dark:hover:text-zinc-200'
                                  }`}
                                >
                                  <Heart size={11} className={replyLiked ? 'fill-zinc-900 text-zinc-900 dark:fill-white dark:text-white' : ''} />
                                  <span className="tabular-nums">
                                    {reply.likes > 0 ? reply.likes : isId ? 'Suka' : 'Helpful'}
                                  </span>
                                </button>
                                {canDeleteReply && (
                                  <div className="inline-flex items-center gap-2 ml-auto">
                                    {isConfirmingReplyDelete ? (
                                      <>
                                        <button
                                          type="button"
                                          disabled={isDeletingReply}
                                          onClick={() => handleDeleteComment(reply)}
                                          className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                          <Trash2 size={11} />
                                          <span>
                                            {isDeletingReply
                                              ? isId
                                                ? 'Menghapus...'
                                                : 'Deleting...'
                                              : isId
                                              ? 'Yakin hapus?'
                                              : 'Confirm delete'}
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isDeletingReply}
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
                                        >
                                          {isId ? 'Batal' : 'Cancel'}
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          uiSfx.playClick();
                                          setDeleteError(null);
                                          setConfirmDeleteId(reply.id);
                                        }}
                                        title={
                                          isAdminReplyDelete
                                            ? isId
                                              ? 'Hapus balasan pengguna ini sebagai Admin'
                                              : 'Delete this user’s reply as Admin'
                                            : isId
                                            ? 'Hapus balasan Anda'
                                            : 'Delete your reply'
                                        }
                                        className="inline-flex items-center gap-1 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                                      >
                                        <Trash2 size={11} />
                                        <span>
                                          {isAdminReplyDelete
                                            ? isId
                                              ? 'Hapus (Admin)'
                                              : 'Delete (Admin)'
                                            : isId
                                            ? 'Hapus'
                                            : 'Delete'}
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom "Next Note" Split Preview Card (only shown when more than one note exists) */}
        {BLOG_NOTES.length > 1 && (
          <section className="mt-16 pt-10 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => {
                uiSfx.playClick();
                onSelectNote(nextNote.slug);
              }}
              className="group w-full flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-7 text-left cursor-pointer"
            >
              <NextNotePosterThumb note={nextNote} caption={nextNoteContent.posterCaption} />

              <div className="pb-1">
                <div className="text-[11px] text-zinc-400 dark:text-zinc-500 tracking-wide mb-1.5">
                  {isId ? 'Catatan berikutnya' : 'Next note'}
                </div>
                <div className="text-[17px] sm:text-[18px] font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors leading-snug mb-1">
                  {nextNoteContent.title}
                </div>
                <div className="text-[12.5px] text-zinc-400 dark:text-zinc-500">
                  {nextNoteContent.dateLabel} · {nextNoteContent.readTime}
                </div>
              </div>
            </button>
          </section>
        )}
      </article>
    </main>
  );
};
