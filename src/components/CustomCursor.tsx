import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from './MotionSystem';

/**
 * CustomCursor
 * Minimal desktop-only (pointer: fine) dot cursor that trails pointer movement
 * with a 0.15s lag and scales smoothly over links, buttons, and interactive cards.
 * Disabled automatically on touch devices and when prefers-reduced-motion is active.
 */
export const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fineMq = window.matchMedia('(pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setEnabled(fineMq.matches && !motionMq.matches);
    };

    sync();
    fineMq.addEventListener?.('change', sync);
    motionMq.addEventListener?.('change', sync);

    return () => {
      fineMq.removeEventListener?.('change', sync);
      motionMq.removeEventListener?.('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    if (!dot || prefersReducedMotion()) return;

    let visible = false;
    let isHoveringInteractive = false;

    const xTo = gsap.quickTo(dot, 'x', { duration: 0.15, ease: 'power3.out' });
    const yTo = gsap.quickTo(dot, 'y', { duration: 0.15, ease: 'power3.out' });

    const setScale = (scale: number) => {
      gsap.to(dot, {
        scale,
        duration: 0.28,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!visible) {
        visible = true;
        gsap.set(dot, { x: e.clientX, y: e.clientY });
        gsap.to(dot, { opacity: 1, duration: 0.24, ease: 'power2.out' });
      }
      xTo(e.clientX);
      yTo(e.clientY);

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, [role="button"], input, textarea, select, [data-cursor-expand="true"]')
      );
      if (interactive !== isHoveringInteractive) {
        isHoveringInteractive = interactive;
        setScale(interactive ? 2.6 : 1);
      }
    };

    const handleLeave = () => {
      visible = false;
      gsap.to(dot, { opacity: 0, duration: 0.2, ease: 'power2.out' });
    };

    const handleDown = () => setScale(isHoveringInteractive ? 2.1 : 0.78);
    const handleUp = () => setScale(isHoveringInteractive ? 2.6 : 1);

    document.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('pointerdown', handleDown, { passive: true });
    document.addEventListener('pointerup', handleUp, { passive: true });

    return () => {
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
      document.removeEventListener('pointerdown', handleDown);
      document.removeEventListener('pointerup', handleUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={dotRef}
      aria-hidden="true"
      className="fixed top-0 left-0 w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-white mix-blend-difference pointer-events-none z-[9999995] opacity-0"
    />
  );
};

export default CustomCursor;
