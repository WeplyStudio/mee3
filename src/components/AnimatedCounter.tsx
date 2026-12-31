import React, { useEffect, useState, useRef, useCallback } from 'react';

interface AnimatedCounterProps {
  value: string;
  duration?: number;
  delay?: number;
  triggerReplay?: boolean;
  className?: string;
}

export function AnimatedCounter({
  value,
  duration = 1400,
  delay = 0,
  triggerReplay = false,
  className = '',
}: AnimatedCounterProps) {
  // Check if string contains leading zeros (e.g., '05')
  const isPadded = value.startsWith('0') && value.length > 1;
  const targetNum = parseInt(value, 10);
  const isNumeric = !isNaN(targetNum);

  const initialDisplay = isNumeric
    ? isPadded
      ? '0'.repeat(value.length)
      : '0'
    : value;

  const [displayValue, setDisplayValue] = useState<string>(initialDisplay);
  const hasStartedRef = useRef<boolean>(false);
  const elementRef = useRef<HTMLSpanElement>(null);
  const isAnimatingRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runAnimation = useCallback(
    (animDuration: number = duration) => {
      if (!isNumeric) {
        setDisplayValue(value);
        return;
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        setDisplayValue(value);
        return;
      }

      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }

      isAnimatingRef.current = true;
      const startTime = performance.now();
      const startVal = 0;

      const tick = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / animDuration, 1);

        // Smooth easeOutExpo formula for crisp deceleration
        const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const current = Math.round(startVal + (targetNum - startVal) * ease);

        let formatted = current.toString();
        if (isPadded) {
          formatted = formatted.padStart(value.length, '0');
        }
        setDisplayValue(formatted);

        if (progress < 1) {
          rafIdRef.current = requestAnimationFrame(tick);
        } else {
          setDisplayValue(value);
          rafIdRef.current = null;
          isAnimatingRef.current = false;
        }
      };

      rafIdRef.current = requestAnimationFrame(tick);
    },
    [value, targetNum, isNumeric, isPadded, duration]
  );

  // IntersectionObserver to trigger promptly as the card enters the viewport
  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && !hasStartedRef.current) {
          hasStartedRef.current = true;
          observer.disconnect();
          if (delay > 0) {
            timerRef.current = setTimeout(() => {
              timerRef.current = null;
              runAnimation(duration);
            }, delay);
          } else {
            runAnimation(duration);
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px 80px 0px',
      }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [delay, duration, runAnimation]);

  // Re-run if value changes (e.g. language or prop change)
  useEffect(() => {
    if (hasStartedRef.current) {
      runAnimation(duration * 0.8);
    }
  }, [value, duration, runAnimation]);

  // Handle external replay trigger (e.g. card hover)
  useEffect(() => {
    if (triggerReplay && hasStartedRef.current && !isAnimatingRef.current) {
      runAnimation(450); // Snappy replay on hover
    }
  }, [triggerReplay, runAnimation]);

  return (
    <span className="inline-block">
      <span
        ref={elementRef}
        aria-hidden="true"
        className={`tabular-nums font-mono-code select-none inline-block ${className}`}
      >
        {displayValue}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
