import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/all';
import { useGSAP } from '@gsap/react';
import { prefersReducedMotion } from './MotionSystem';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface AnimatedCounterProps {
  value: string;
  duration?: number;
  delay?: number;
  triggerReplay?: boolean;
  className?: string;
}

/**
 * AnimatedCounter
 * Counts numeric stats (e.g. 100, 30, 05, 99.9) smoothly using a GSAP `snap` tween
 * triggered once by ScrollTrigger when entering the viewport, with full cleanup
 * and instant rendering under `prefers-reduced-motion: reduce`.
 */
export function AnimatedCounter({
  value,
  duration = 1000,
  delay = 0,
  triggerReplay = false,
  className = '',
}: AnimatedCounterProps) {
  const cleaned = value.replace(/,/g, '').trim();
  const parsed = parseFloat(cleaned);
  const isNumeric = !Number.isNaN(parsed);
  const decimalMatch = cleaned.match(/\.(\d+)/);
  const decimals = decimalMatch ? decimalMatch[1].length : 0;
  const isPadded = decimals === 0 && cleaned.startsWith('0') && cleaned.length > 1;
  const snapStep = decimals > 0 ? Math.pow(10, -decimals) : 1;

  const formatNumber = (num: number): string => {
    if (decimals > 0) return num.toFixed(decimals);
    const rounded = Math.round(num);
    return isPadded ? String(rounded).padStart(cleaned.length, '0') : String(rounded);
  };

  // Start with the real target value so text stays intact without JS
  const [displayValue, setDisplayValue] = useState<string>(value);
  const elementRef = useRef<HTMLSpanElement>(null);
  const hasPlayedRef = useRef(false);
  const isTweeningRef = useRef(false);

  const playTween = (el: HTMLSpanElement, animMs: number, waitMs: number) => {
    if (!isNumeric || prefersReducedMotion()) {
      setDisplayValue(value);
      return;
    }

    const proxy = { val: 0 };
    isTweeningRef.current = true;
    const durSec = Math.max(0.4, Math.min(1.2, animMs / 1000));

    gsap.to(proxy, {
      val: parsed,
      duration: durSec,
      delay: Math.max(0, waitMs / 1000),
      ease: 'power3.out',
      snap: { val: snapStep },
      onStart: () => {
        el.textContent = formatNumber(0);
      },
      onUpdate: () => {
        el.textContent = formatNumber(proxy.val);
      },
      onComplete: () => {
        el.textContent = value;
        setDisplayValue(value);
        isTweeningRef.current = false;
      },
    });
  };

  useGSAP(
    () => {
      const el = elementRef.current;
      if (!el || !isNumeric || prefersReducedMotion()) {
        setDisplayValue(value);
        return;
      }

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          hasPlayedRef.current = true;
          playTween(el, duration, delay);
        },
      });
    },
    { dependencies: [value, duration, delay], scope: elementRef, revertOnUpdate: true }
  );

  // Subtle replay on card hover once initial count has finished
  useGSAP(
    () => {
      const el = elementRef.current;
      if (!el || !triggerReplay || !hasPlayedRef.current || isTweeningRef.current) return;
      playTween(el, 550, 0);
    },
    { dependencies: [triggerReplay], scope: elementRef }
  );

  return (
    <span
      ref={elementRef}
      aria-label={value}
      className={`tabular-nums font-mono-code select-none inline-block ${className}`}
    >
      {displayValue}
    </span>
  );
}
