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

/**
 * Pure GPU-composited shared-element transition stage (translate3d + uniform scale + opacity).
 * Avoids mutating or scaling the full 4,000px blog article DOM, eliminating layout thrash
 * and achieving locked 60/120fps motion directly into/out of /notes/:slug.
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
  const dateRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useLayoutEffect(() => {
    if (!snapshot || !stageRef.current) return;

    // Synchronously position scroll BEFORE measuring destination coordinates (zero flash, exact coords)
    window.scrollTo({ top: targetScrollY, behavior: 'instant' });

    const veil = veilRef.current;
    const paper = paperRef.current;
    const cover = coverRef.current;
    const title = titleRef.current;
    const date = dateRef.current;

    // Wait one synchronous DOM layout read for destination targets already mounted behind the veil
    const destCardEl = document.querySelector<HTMLElement>(
      `[data-flip-id="note-card-${targetSlug}"]`
    );
    const destCoverEl = document.querySelector<HTMLElement>(
      `[data-flip-id="note-cover-${targetSlug}"]`
    );
    const destTitleEl = document.querySelector<HTMLElement>(
      `[data-flip-id="note-title-${targetSlug}"]`
    );
    const destDateEl = document.querySelector<HTMLElement>(
      `[data-flip-id="note-date-${targetSlug}"]`
    );

    const destCardRect = readRect(destCardEl);
    const destCoverRect = readRect(destCoverEl);
    const destTitleRect = readRect(destTitleEl);
    const destDateRect = readRect(destDateEl);

    const isOpen = snapshot.mode === 'open';
    const bodyItems = isOpen
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-note-page-item]'))
      : [];

    // Hide real destination hero pieces during flight so there's zero double-vision
    const hiddenEls = [destCoverEl, destTitleEl, destDateEl].filter(Boolean) as HTMLElement[];
    hiddenEls.forEach((el) => {
      el.style.visibility = 'hidden';
    });

    if (bodyItems.length > 0) {
      gsap.set(bodyItems, { opacity: 0, y: 20, force3D: true });
    }

    const cleanupAndFinish = () => {
      hiddenEls.forEach((el) => {
        el.style.visibility = '';
      });
      if (bodyItems.length > 0) {
        gsap.set(bodyItems, { opacity: 1, y: 0, clearProps: 'transform' });
      }
      onCompleteRef.current();
    };

    // Fallback if destination isn't found
    if (!destCoverRect || !destTitleRect || !destDateRect) {
      const fadeTl = gsap.timeline({ onComplete: cleanupAndFinish });
      if (stageRef.current) {
        fadeTl.to(stageRef.current, { opacity: 0, duration: 0.22, ease: 'power2.out' });
      }
      return () => {
        fadeTl.kill();
        hiddenEls.forEach((el) => {
          el.style.visibility = '';
        });
      };
    }

    const duration = isOpen ? 0.68 : 0.62;
    const ease = 'expo.inOut';

    // Read computed font sizes from target or source so typography scale is crisp and never distorted
    const targetTitleSize = destTitleEl
      ? parseFloat(window.getComputedStyle(destTitleEl).fontSize) || 48
      : 48;
    const startTitleScale = isOpen
      ? Math.max(0.42, Math.min(0.85, (snapshot.titleRect.height * 0.5) / targetTitleSize))
      : Math.max(1.15, Math.min(2.35, snapshot.titleRect.height / Math.max(20, destTitleRect.height * 0.55)));

    const tl = gsap.timeline({
      onComplete: cleanupAndFinish,
    });

    // 1. Background page veil crossfade (starts solid so zero scroll-jump flash ever shows)
    if (veil) {
      if (isOpen) {
        gsap.set(veil, { opacity: 1 });
        tl.to(veil, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0.34);
      } else {
        gsap.set(veil, { opacity: 0.94 });
        tl.to(veil, { opacity: 0, duration: 0.42, ease: 'power3.out' }, 0.14);
      }
    }

    // 2. Card paper plane glides from card slot -> editorial column (pure transform)
    if (paper && destCardRect) {
      const targetPaper = isOpen
        ? {
            left: destCardRect.left,
            top: Math.max(0, destCardRect.top),
            width: destCardRect.width,
            height: Math.min(destCardRect.height, window.innerHeight * 1.15),
          }
        : destCardRect;

      gsap.set(paper, {
        left: snapshot.cardRect.left,
        top: snapshot.cardRect.top,
        width: snapshot.cardRect.width,
        height: snapshot.cardRect.height,
        opacity: isOpen ? 0.96 : 0.9,
        scale: 1,
        transformOrigin: 'top left',
        force3D: true,
      });

      const dx = targetPaper.left - snapshot.cardRect.left;
      const dy = targetPaper.top - snapshot.cardRect.top;
      const sx = targetPaper.width / Math.max(1, snapshot.cardRect.width);
      const sy = targetPaper.height / Math.max(1, snapshot.cardRect.height);

      tl.to(
        paper,
        {
          x: dx,
          y: dy,
          scaleX: sx,
          scaleY: sy,
          opacity: isOpen ? 0 : 1,
          duration: isOpen ? 0.56 : duration,
          ease,
          force3D: true,
        },
        0
      );
    }

    // 3. Pixel-sharp Cover artwork (uniform scale, ZERO distortion, ZERO canvas blank frame)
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

      const dx = destCoverRect.left - snapshot.coverRect.left;
      const dy = destCoverRect.top - snapshot.coverRect.top;
      const uniformScale = destCoverRect.width / Math.max(1, snapshot.coverRect.width);

      tl.to(
        cover,
        {
          x: dx,
          y: dy,
          scale: uniformScale,
          duration,
          ease,
          force3D: true,
        },
        0
      );
    }

    // 4. Crisp Serif Title (always rendered at destination size on open so text never blurs/warps)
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
          color: snapshot.inkColor,
          transformOrigin: 'top left',
          force3D: true,
        });

        tl.to(
          title,
          {
            x: 0,
            y: 0,
            scale: 1,
            color: snapshot.isDark ? '#ffffff' : '#111111',
            duration,
            ease,
            force3D: true,
          },
          0
        );
      } else {
        gsap.set(title, {
          left: snapshot.titleRect.left,
          top: snapshot.titleRect.top,
          width: snapshot.titleRect.width,
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          color: snapshot.isDark ? '#ffffff' : '#111111',
          transformOrigin: 'top left',
          force3D: true,
        });

        tl.to(
          title,
          {
            x: destTitleRect.left - snapshot.titleRect.left,
            y: destTitleRect.top - snapshot.titleRect.top,
            scale: Math.max(0.38, Math.min(0.75, destTitleRect.width / Math.max(1, snapshot.titleRect.width))),
            color: snapshot.inkColor,
            duration,
            ease,
            force3D: true,
          },
          0
        );
      }
    }

    // 5. Crisp Date label glide (pure translate3d)
    if (date) {
      gsap.set(date, {
        left: snapshot.dateRect.left,
        top: snapshot.dateRect.top,
        x: 0,
        y: 0,
        opacity: 1,
        color: isOpen ? snapshot.inkColor : snapshot.isDark ? '#71717a' : '#a1a1aa',
        transformOrigin: 'top left',
        force3D: true,
      });

      tl.to(
        date,
        {
          x: destDateRect.left - snapshot.dateRect.left,
          y: destDateRect.top - snapshot.dateRect.top,
          color: isOpen ? (snapshot.isDark ? '#71717a' : '#a1a1aa') : snapshot.inkColor,
          duration: duration * 0.92,
          ease,
          force3D: true,
        },
        0
      );
    }

    // 6. Stagger article body items upward cleanly as the flying elements finish landing
    if (bodyItems.length > 0) {
      tl.to(
        bodyItems,
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.04,
          ease: 'power4.out',
          clearProps: 'transform',
        },
        0.38
      );
    }

    return () => {
      tl.kill();
      hiddenEls.forEach((el) => {
        el.style.visibility = '';
      });
    };
  }, [snapshot, targetSlug, targetScrollY]);

  if (!snapshot) return null;

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="fixed inset-0 z-[90] pointer-events-none overflow-hidden"
    >
      {/* Solid paper veil matching theme */}
      <div
        ref={veilRef}
        className="absolute inset-0 bg-white dark:bg-[#09090b] will-change-[opacity]"
      />

      {/* Morphing Card Background Paper */}
      <div
        ref={paperRef}
        className="absolute will-change-transform"
        style={{ backgroundColor: snapshot.cardBg }}
      />

      {/* Flying Crisp Dithered Stamp Cover */}
      <div
        ref={coverRef}
        className="absolute overflow-hidden bg-white dark:bg-zinc-900 will-change-transform"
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

      {/* Flying Serif Italic Title */}
      <div
        ref={titleRef}
        className="absolute font-editorial-serif italic font-normal text-[40px] sm:text-[54px] leading-[1.06] tracking-[-0.02em] will-change-transform"
        style={{ textWrap: 'balance' }}
      >
        {snapshot.title}
      </div>

      {/* Flying Date Label */}
      <div
        ref={dateRef}
        className="absolute text-[12.5px] font-medium tracking-wide tabular-nums whitespace-nowrap will-change-transform"
      >
        {snapshot.mode === 'open' ? snapshot.dateLabel : snapshot.stampDate}
      </div>
    </div>
  );
};
