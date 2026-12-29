import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Language } from '../types';
import { prefersReducedMotion } from './MotionSystem';

export type BlindsTransitionStage = 'idle' | 'closing' | 'opening';

interface CurtainBlindsTransitionProps {
  stage: BlindsTransitionStage;
  targetPageName?: string;
  lang?: Language;
  menuLabel?: string;
  onClosed?: () => void;
  onOpened?: () => void;
}

/**
 * CurtainBlindsTransition
 * Full-screen ivory wipe panel that sweeps cleanly across the viewport on route changes
 * using transform-only GSAP timelines (0.55s in, 0.55s out = 1.1s total, under 1.2s).
 * Respects `prefers-reduced-motion: reduce` with an instant cut.
 */
export const CurtainBlindsTransition: React.FC<CurtainBlindsTransitionProps> = ({
  stage,
  targetPageName = 'jason',
  onClosed,
  onOpened,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const onClosedRef = useRef(onClosed);
  const onOpenedRef = useRef(onOpened);

  useEffect(() => {
    onClosedRef.current = onClosed;
    onOpenedRef.current = onOpened;
  });

  useEffect(() => {
    const panel = panelRef.current;
    const label = labelRef.current;

    if (stage === 'idle') {
      tlRef.current?.kill();
      tlRef.current = null;
      if (panel) {
        gsap.set(panel, { scaleX: 0, transformOrigin: 'left center', willChange: 'auto' });
      }
      if (label) {
        gsap.set(label, { opacity: 0, y: 10 });
      }
      window.dispatchEvent(new CustomEvent('page-transition-complete'));
      return;
    }

    if (prefersReducedMotion()) {
      if (stage === 'closing') {
        onClosedRef.current?.();
      } else if (stage === 'opening') {
        onOpenedRef.current?.();
      }
      return;
    }

    if (!panel) {
      if (stage === 'closing') onClosedRef.current?.();
      else onOpenedRef.current?.();
      return;
    }

    tlRef.current?.kill();

    if (stage === 'closing') {
      const tl = gsap.timeline({
        onComplete: () => {
          onClosedRef.current?.();
        },
      });
      tlRef.current = tl;

      gsap.set(panel, { scaleX: 0, transformOrigin: 'left center', willChange: 'transform' });
      if (label) gsap.set(label, { opacity: 0, y: 10 });

      tl.to(panel, {
        scaleX: 1,
        duration: 0.55,
        ease: 'power4.inOut',
        force3D: true,
      });
      if (label) {
        tl.to(
          label,
          {
            opacity: 1,
            y: 0,
            duration: 0.25,
            ease: 'power3.out',
          },
          0.24
        );
      }
    }

    if (stage === 'opening') {
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(panel, { scaleX: 0, willChange: 'auto' });
          onOpenedRef.current?.();
        },
      });
      tlRef.current = tl;

      if (label) {
        tl.to(
          label,
          {
            opacity: 0,
            y: -8,
            duration: 0.18,
            ease: 'power2.in',
          },
          0
        );
      }

      gsap.set(panel, { scaleX: 1, transformOrigin: 'right center', willChange: 'transform' });
      tl.to(
        panel,
        {
          scaleX: 0,
          duration: 0.55,
          ease: 'power4.inOut',
          force3D: true,
        },
        0.04
      );
    }

    return () => {
      tlRef.current?.kill();
      tlRef.current = null;
    };
  }, [stage]);

  if (typeof document === 'undefined' || stage === 'idle') return null;

  return createPortal(
    <div
      ref={panelRef}
      aria-hidden="true"
      data-transition-panel="true"
      style={{ zIndex: 9999990, transform: 'scaleX(0)' }}
      className="fixed inset-0 bg-[#f6f4ee] dark:bg-[#141413] flex items-center justify-center pointer-events-auto cursor-wait select-none"
    >
      <div
        ref={labelRef}
        className="text-xs sm:text-sm font-mono-code tracking-widest uppercase text-zinc-700 dark:text-zinc-300 opacity-0"
      >
        [{targetPageName}]
      </div>
    </div>,
    document.body
  );
};
