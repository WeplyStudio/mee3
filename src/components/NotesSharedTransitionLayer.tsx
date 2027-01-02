import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

export interface NoteRectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface NoteTransitionSnapshot {
  mode: 'open' | 'close';
  slug: string;
  title: string;
  shortTitleLines: [string, string];
  dateLabel: string;
  stampDate: string;
  inkColor: string;
  coverDataUrl: string;
  cardBg: string;
  isDark: boolean;
  cardRect: NoteRectSnapshot;
  coverRect: NoteRectSnapshot;
  titleRect: NoteRectSnapshot;
  dateRect: NoteRectSnapshot;
}

interface NotesSharedTransitionLayerProps {
  snapshot: NoteTransitionSnapshot | null;
  targetSlug: string;
  targetScrollY: number;
  onComplete: () => void;
}

function readRect(el: HTMLElement | null): NoteRectSnapshot | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
  };
}

// Exact Apple fluid shared-element cubic-bezier(0.32, 0.72, 0, 1) evaluator (no plugin needed)
function makeCubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      const dx = sampleDX(t);
      if (Math.abs(err) < 1e-5 || Math.abs(dx) < 1e-6) break;
      t -= err / dx;
    }
    return sampleY(Math.max(0, Math.min(1, t)));
  };
}

const FLUID_EASE = makeCubicBezier(0.32, 0.72, 0, 1);
const SOFT_OUT_EASE = makeCubicBezier(0.22, 1, 0.36, 1);

/**
 * Pure GPU-composited shared-element transition stage (translate3d + uniform scale + opacity only).
 * Avoids per-frame CSS color repaints, layout thrash, or animating the full article DOM,
 * delivering locked 60/120fps motion directly into/out of /notes/:slug.
 */
export const NotesSharedTransitionLayer: React.FC<NotesSharedTransitionLayerProps> = ({
  snapshot,
  targetSlug,
  targetScrollY,
  onComplete,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const coverRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const titleFromRef = useRef<HTMLSpanElement | null>(null);
  const titleToRef = useRef<HTMLSpanElement | null>(null);
  const dateRef = useRef<HTMLDivElement | null>(null);
  const dateFromRef = useRef<HTMLSpanElement | null>(null);
  const dateToRef = useRef<HTMLSpanElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useLayoutEffect(() => {
    if (!snapshot || !stageRef.current) return;

    const veil = veilRef.current;
    const paper = paperRef.current;
    const cover = coverRef.current;
    const title = titleRef.current;
    const titleFrom = titleFromRef.current;
    const titleTo = titleToRef.current;
    const date = dateRef.current;
    const dateFrom = dateFromRef.current;
    const dateTo = dateToRef.current;
    const isOpen = snapshot.mode === 'open';

    if (Math.abs(window.scrollY - targetScrollY) > 1) {
      window.scrollTo({ top: targetScrollY, behavior: 'instant' });
    }

    // Prime solid veil & initial snapshot transforms synchronously so frame 0 has zero flash
    if (veil) {
      gsap.set(veil, { opacity: isOpen ? 1 : 0.96, force3D: true });
    }
    if (paper) {
      gsap.set(paper, {
        left: snapshot.cardRect.left,
        top: snapshot.cardRect.top,
        width: snapshot.cardRect.width,
        height: snapshot.cardRect.height,
        opacity: isOpen ? 0.96 : 0.92,
        x: 0,
        y: 0,
        scale: 1,
        scaleX: 1,
        scaleY: 1,
        transformOrigin: 'top left',
        force3D: true,
      });
    }
    if (cover) {
      gsap.set(cover, {
        left: snapshot.coverRect.left,
        top: snapshot.coverRect.top,
        width: snapshot.coverRect.width,
        height: snapshot.coverRect.height,
        x: 0,
        y: 0,
        scale: 1,
        transformOrigin: 'top left',
        force3D: true,
      });
    }

    let cancelled = false;
    let finished = false;
    let rafId: number | null = null;
    let startRafId: number | null = null;
    let safetyTimer: number | null = null;
    let activeTl: gsap.core.Timeline | null = null;
    let hiddenEls: HTMLElement[] = [];
    let bodyItems: HTMLElement[] = [];

    const restoreStyles = () => {
      hiddenEls.forEach((el) => {
        el.style.visibility = '';
      });
      if (bodyItems.length > 0) {
        gsap.set(bodyItems, { opacity: 1, y: 0, clearProps: 'transform,opacity,willChange' });
      }
    };

    const cleanupAndFinish = () => {
      if (finished || cancelled) return;
      finished = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (startRafId !== null) {
        window.cancelAnimationFrame(startRafId);
        startRafId = null;
      }
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      restoreStyles();
      onCompleteRef.current();
    };

    const startAnimation = (
      destCardEl: HTMLElement | null,
      destCoverEl: HTMLElement | null,
      destTitleEl: HTMLElement | null,
      destDateEl: HTMLElement | null
    ) => {
      if (cancelled || finished) return;

      if (Math.abs(window.scrollY - targetScrollY) > 1) {
        window.scrollTo({ top: targetScrollY, behavior: 'instant' });
      }

      const destCardRect = readRect(destCardEl);
      const destCoverRect = readRect(destCoverEl);
      const destTitleRect = readRect(destTitleEl);
      const destDateRect = readRect(destDateEl);

      // Cap animated body items to visible top elements to avoid promoting dozens of GPU layers
      bodyItems = isOpen
        ? Array.from(document.querySelectorAll<HTMLElement>('[data-note-page-item]')).slice(0, 7)
        : [];

      // Hide real destination hero pieces during flight so there's zero double-vision
      hiddenEls = [destCoverEl, destTitleEl, destDateEl].filter(Boolean) as HTMLElement[];
      hiddenEls.forEach((el) => {
        el.style.visibility = 'hidden';
      });

      if (bodyItems.length > 0) {
        gsap.set(bodyItems, { opacity: 0, y: 14, force3D: true });
      }

      // Fallback if destination still isn't found
      if (!destCoverRect || !destTitleRect || !destDateRect) {
        const fadeTl = gsap.timeline({ onComplete: cleanupAndFinish });
        activeTl = fadeTl;
        if (stageRef.current) {
          fadeTl.to(stageRef.current, { opacity: 0, duration: 0.22, ease: SOFT_OUT_EASE });
        } else {
          cleanupAndFinish();
        }
        return;
      }

      const duration = isOpen ? 0.56 : 0.5;

      // Read computed font sizes from target so typography scale is crisp and never distorted
      const targetTitleSize = destTitleEl
        ? parseFloat(window.getComputedStyle(destTitleEl).fontSize) || 48
        : 48;
      const startTitleScale = isOpen
        ? Math.max(0.42, Math.min(0.85, (snapshot.titleRect.height * 0.5) / targetTitleSize))
        : 1;

      // Prime all starting transforms synchronously before the vsync-aligned play frame
      let paperTarget: { dx: number; dy: number; sx: number; sy: number } | null = null;
      if (paper && destCardRect) {
        const targetPaper = isOpen
          ? {
              left: destCardRect.left,
              top: Math.max(0, destCardRect.top),
              width: destCardRect.width,
              height: Math.min(destCardRect.height, window.innerHeight * 1.1),
            }
          : destCardRect;
        paperTarget = {
          dx: targetPaper.left - snapshot.cardRect.left,
          dy: targetPaper.top - snapshot.cardRect.top,
          sx: targetPaper.width / Math.max(1, snapshot.cardRect.width),
          sy: targetPaper.height / Math.max(1, snapshot.cardRect.height),
        };
      }

      if (title) {
        if (isOpen) {
          gsap.set(title, {
            left: destTitleRect.left,
            top: destTitleRect.top,
            width: destTitleRect.width,
            x: snapshot.titleRect.left - destTitleRect.left,
            y: snapshot.titleRect.top - destTitleRect.top,
            scale: startTitleScale,
            opacity: 1,
            transformOrigin: 'top left',
            force3D: true,
          });
        } else {
          gsap.set(title, {
            left: snapshot.titleRect.left,
            top: snapshot.titleRect.top,
            width: snapshot.titleRect.width,
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            transformOrigin: 'top left',
            force3D: true,
          });
        }
      }
      if (titleFrom && titleTo) {
        gsap.set(titleFrom, { opacity: 1 });
        gsap.set(titleTo, { opacity: 0 });
      }

      if (date) {
        gsap.set(date, {
          left: snapshot.dateRect.left,
          top: snapshot.dateRect.top,
          x: 0,
          y: 0,
          opacity: 1,
          transformOrigin: 'top left',
          force3D: true,
        });
      }
      if (dateFrom && dateTo) {
        gsap.set(dateFrom, { opacity: 1 });
        gsap.set(dateTo, { opacity: 0 });
      }

      // Align timeline playback to next clean vsync frame so frame 0 isn't skipped after React mount
      startRafId = window.requestAnimationFrame(() => {
        if (cancelled || finished) return;

        const tl = gsap.timeline({
          onComplete: cleanupAndFinish,
        });
        activeTl = tl;

        // 1. Soft paper veil crossfade (pure opacity, compositor-only)
        if (veil) {
          tl.to(
            veil,
            {
              opacity: 0,
              duration: isOpen ? 0.36 : 0.38,
              ease: SOFT_OUT_EASE,
            },
            isOpen ? 0.18 : 0.1
          );
        }

        // 2. Morphing paper plane (pure transform + opacity)
        if (paper && paperTarget) {
          tl.to(
            paper,
            {
              x: paperTarget.dx,
              y: paperTarget.dy,
              scaleX: paperTarget.sx,
              scaleY: paperTarget.sy,
              opacity: isOpen ? 0 : 1,
              duration: isOpen ? duration * 0.88 : duration,
              ease: FLUID_EASE,
              force3D: true,
            },
            0
          );
        }

        // 3. Pixel-sharp cover artwork (uniform scale, pure GPU transform)
        if (cover) {
          tl.to(
            cover,
            {
              x: destCoverRect.left - snapshot.coverRect.left,
              y: destCoverRect.top - snapshot.coverRect.top,
              scale: destCoverRect.width / Math.max(1, snapshot.coverRect.width),
              duration,
              ease: FLUID_EASE,
              force3D: true,
            },
            0
          );
        }

        // 4. Serif title flight + GPU opacity color crossfade (ZERO text repaint!)
        if (title) {
          if (isOpen) {
            tl.to(
              title,
              {
                x: 0,
                y: 0,
                scale: 1,
                duration,
                ease: FLUID_EASE,
                force3D: true,
              },
              0
            );
          } else {
            tl.to(
              title,
              {
                x: destTitleRect.left - snapshot.titleRect.left,
                y: destTitleRect.top - snapshot.titleRect.top,
                scale: Math.max(
                  0.38,
                  Math.min(0.75, destTitleRect.width / Math.max(1, snapshot.titleRect.width))
                ),
                duration,
                ease: FLUID_EASE,
                force3D: true,
              },
              0
            );
          }
        }
        if (titleFrom && titleTo) {
          tl.to(titleFrom, { opacity: 0, duration: duration * 0.65, ease: SOFT_OUT_EASE }, 0.06);
          tl.to(titleTo, { opacity: 1, duration: duration * 0.65, ease: SOFT_OUT_EASE }, 0.06);
        }

        // 5. Date label glide + GPU opacity color crossfade
        if (date) {
          tl.to(
            date,
            {
              x: destDateRect.left - snapshot.dateRect.left,
              y: destDateRect.top - snapshot.dateRect.top,
              duration: duration * 0.94,
              ease: FLUID_EASE,
              force3D: true,
            },
            0
          );
        }
        if (dateFrom && dateTo) {
          tl.to(dateFrom, { opacity: 0, duration: duration * 0.6, ease: SOFT_OUT_EASE }, 0.06);
          tl.to(dateTo, { opacity: 1, duration: duration * 0.6, ease: SOFT_OUT_EASE }, 0.06);
        }

        // 6. Lightweight staggered entrance for visible top article blocks
        if (bodyItems.length > 0) {
          tl.to(
            bodyItems,
            {
              opacity: 1,
              y: 0,
              duration: 0.42,
              stagger: 0.032,
              ease: SOFT_OUT_EASE,
              clearProps: 'transform',
              force3D: true,
            },
            0.22
          );
        }
      });
    };

    const queryDestinations = () => ({
      destCardEl: document.querySelector<HTMLElement>(`[data-flip-id="note-card-${targetSlug}"]`),
      destCoverEl: document.querySelector<HTMLElement>(`[data-flip-id="note-cover-${targetSlug}"]`),
      destTitleEl: document.querySelector<HTMLElement>(`[data-flip-id="note-title-${targetSlug}"]`),
      destDateEl: document.querySelector<HTMLElement>(`[data-flip-id="note-date-${targetSlug}"]`),
    });

    // Global safety timeout so the transition lock can never stay stuck
    safetyTimer = window.setTimeout(() => {
      if (activeTl) {
        activeTl.progress(1);
      } else {
        cleanupAndFinish();
      }
    }, 2000);

    const immediate = queryDestinations();
    const hasImmediate =
      Boolean(immediate.destCoverEl && immediate.destTitleEl && immediate.destDateEl) &&
      Boolean(readRect(immediate.destCoverEl));

    if (hasImmediate) {
      startAnimation(
        immediate.destCardEl,
        immediate.destCoverEl,
        immediate.destTitleEl,
        immediate.destDateEl
      );
    } else {
      const startTime = performance.now();
      const poll = () => {
        if (cancelled || finished) return;
        const next = queryDestinations();
        const ready =
          Boolean(next.destCoverEl && next.destTitleEl && next.destDateEl) &&
          Boolean(readRect(next.destCoverEl));

        if (ready || performance.now() - startTime > 900) {
          startAnimation(next.destCardEl, next.destCoverEl, next.destTitleEl, next.destDateEl);
          return;
        }
        rafId = window.requestAnimationFrame(poll);
      };
      rafId = window.requestAnimationFrame(poll);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (startRafId !== null) {
        window.cancelAnimationFrame(startRafId);
        startRafId = null;
      }
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      if (activeTl) {
        activeTl.kill();
        activeTl = null;
      }
      restoreStyles();
    };
  }, [snapshot, targetSlug, targetScrollY]);

  if (!snapshot) return null;

  const isOpen = snapshot.mode === 'open';
  const articleInk = snapshot.isDark ? '#ffffff' : '#111111';
  const mutedDateInk = snapshot.isDark ? '#71717a' : '#a1a1aa';
  const titleFromColor = isOpen ? snapshot.inkColor : articleInk;
  const titleToColor = isOpen ? articleInk : snapshot.inkColor;
  const dateFromColor = isOpen ? snapshot.inkColor : mutedDateInk;
  const dateToColor = isOpen ? mutedDateInk : snapshot.inkColor;
  const dateText = isOpen ? snapshot.dateLabel : snapshot.stampDate;

  return (
    <div
      ref={stageRef}
      data-note-transition-stage="true"
      aria-hidden="true"
      className="fixed inset-0 z-[9999985] pointer-events-auto overflow-hidden select-none"
      style={{ contain: 'layout style paint' }}
    >
      {/* Solid paper veil matching theme */}
      <div
        ref={veilRef}
        className="absolute inset-0 bg-white dark:bg-[#09090b] will-change-[opacity]"
        style={{ backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
      />

      {/* Morphing Card Background Paper */}
      <div
        ref={paperRef}
        className="absolute will-change-[transform,opacity]"
        style={{
          backgroundColor: snapshot.cardBg,
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
        }}
      />

      {/* Flying Crisp Dithered Stamp Cover */}
      <div
        ref={coverRef}
        className="absolute overflow-hidden bg-white dark:bg-zinc-900 will-change-transform"
        style={{ backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
      >
        {snapshot.coverDataUrl && (
          <img
            src={snapshot.coverDataUrl}
            alt=""
            className="w-full h-full object-cover block"
            style={{ imageRendering: 'pixelated' }}
          />
        )}
      </div>

      {/* Flying Serif Italic Title — dual GPU opacity crossfade eliminates per-frame color repaints */}
      <div
        ref={titleRef}
        className="absolute font-editorial-serif italic font-normal text-[40px] sm:text-[54px] leading-[1.06] tracking-[-0.02em] will-change-transform"
        style={{ textWrap: 'balance', backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
      >
        <span
          ref={titleFromRef}
          className="block will-change-[opacity]"
          style={{ color: titleFromColor }}
        >
          {snapshot.title}
        </span>
        <span
          ref={titleToRef}
          className="absolute inset-0 block will-change-[opacity]"
          style={{ color: titleToColor, opacity: 0 }}
        >
          {snapshot.title}
        </span>
      </div>

      {/* Flying Date Label — dual GPU opacity crossfade eliminates per-frame color repaints */}
      <div
        ref={dateRef}
        className="absolute text-[12.5px] font-medium tracking-wide tabular-nums whitespace-nowrap will-change-transform"
        style={{ backfaceVisibility: 'hidden', transform: 'translateZ(0)' }}
      >
        <span
          ref={dateFromRef}
          className="block will-change-[opacity]"
          style={{ color: dateFromColor }}
        >
          {dateText}
        </span>
        <span
          ref={dateToRef}
          className="absolute inset-0 block will-change-[opacity]"
          style={{ color: dateToColor, opacity: 0 }}
        >
          {dateText}
        </span>
      </div>
    </div>
  );
};
