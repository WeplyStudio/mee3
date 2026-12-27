import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../types';

interface WhyDoPeopleActSectionProps {
  lang: Language;
}

const COPY: Record<Language, { left: string; right: string }> = {
  en: {
    left: 'why do people click that?',
    right: 'why did i design it this way?',
  },
  id: {
    left: 'kenapa orang mengeklik itu?',
    right: 'kenapa aku mendesainnya begini?',
  },
  de: {
    left: 'warum klicken menschen darauf?',
    right: 'warum habe ich es so gestaltet?',
  },
  ja: {
    left: '人はなぜそれをクリックするのか？',
    right: '自分はなぜこうデザインしたのか？',
  },
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (p: number, start: number, end: number) =>
  clamp01((p - start) / Math.max(0.0001, end - start));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface MeasuredBox {
  w: number;
  h: number;
}

export const WhyDoPeopleActSection: React.FC<WhyDoPeopleActSectionProps> = ({
  lang,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const item1Ref = useRef<HTMLDivElement>(null);
  const item2Ref = useRef<HTMLDivElement>(null);
  const visibleRect1Ref = useRef<SVGRectElement>(null);
  const visibleRect2Ref = useRef<SVGRectElement>(null);
  const maskRect1Ref = useRef<SVGRectElement>(null);
  const maskRect2Ref = useRef<SVGRectElement>(null);

  const [box1, setBox1] = useState<MeasuredBox>({ w: 0, h: 0 });
  const [box2, setBox2] = useState<MeasuredBox>({ w: 0, h: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  const copy = COPY[lang] || COPY.en;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Measure each text box accurately on mount, resize, language change, and after fonts load
  useEffect(() => {
    const el1 = item1Ref.current;
    const el2 = item2Ref.current;
    if (!el1 || !el2) return;

    const measure = () => {
      const r1 = el1.getBoundingClientRect();
      const r2 = el2.getBoundingClientRect();
      const w1 = Math.ceil(r1.width);
      const h1 = Math.ceil(r1.height);
      const w2 = Math.ceil(r2.width);
      const h2 = Math.ceil(r2.height);
      setBox1((prev) => (prev.w === w1 && prev.h === h1 ? prev : { w: w1, h: h1 }));
      setBox2((prev) => (prev.w === w2 && prev.h === h2 ? prev : { w: w2, h: h2 }));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el1);
    ro.observe(el2);
    window.addEventListener('resize', measure, { passive: true });

    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) measure();
      });
    }

    return () => {
      active = false;
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [lang, reducedMotion]);

  // Direct DOM rAF loop driven by section scroll progress (p = 0 -> 1, fully reversible)
  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;
    let smoothedP = -1;

    const applyMask = (
      visibleRect: SVGRectElement | null,
      maskRect: SVGRectElement | null,
      head: number,
      tail: number
    ) => {
      if (!visibleRect || !maskRect) return;
      const len = Math.max(0, head - tail);
      if (len <= 0.0005) {
        visibleRect.style.visibility = 'hidden';
      } else {
        visibleRect.style.visibility = 'visible';
        maskRect.setAttribute('stroke-dasharray', `${len.toFixed(4)} 1`);
        maskRect.setAttribute('stroke-dashoffset', `${(-tail).toFixed(4)}`);
      }
    };

    const tick = () => {
      const section = sectionRef.current;
      const el1 = item1Ref.current;
      const el2 = item2Ref.current;

      if (section && el1 && el2) {
        const rect = section.getBoundingClientRect();
        const maxScroll = Math.max(1, section.offsetHeight - window.innerHeight);
        const targetP = clamp01(-rect.top / maxScroll);

        if (smoothedP < 0) {
          smoothedP = targetP;
        } else {
          // Slight smoothing keeps wheel ticks silky while staying tightly responsive & reversible
          smoothedP += (targetP - smoothedP) * 0.22;
          if (Math.abs(targetP - smoothedP) < 0.0005) {
            smoothedP = targetP;
          }
        }

        const p = smoothedP;
        const enterDist = Math.round(window.innerHeight * 0.56);
        const exitDist = Math.round(window.innerHeight * 0.56);

        // p 0.00-0.20: Both texts rise from below to center; text 2 slightly delayed
        // p 0.80-1.00: Both texts rise up off screen; text 1 faster
        let y1 = 0;
        let y2 = 0;

        if (p < 0.2) {
          const e1 = easeOutCubic(seg(p, 0.0, 0.16));
          const e2 = easeOutCubic(seg(p, 0.04, 0.2));
          y1 = (1 - e1) * enterDist;
          y2 = (1 - e2) * enterDist;
        } else if (p > 0.8) {
          const x1 = easeInCubic(seg(p, 0.8, 0.94));
          const x2 = easeInCubic(seg(p, 0.83, 1.0));
          y1 = -x1 * exitDist;
          y2 = -x2 * exitDist;
        }

        el1.style.transform = `translate3d(0, ${y1.toFixed(2)}px, 0)`;
        el2.style.transform = `translate3d(0, ${y2.toFixed(2)}px, 0)`;

        // Box 1: draw p 0.20-0.40 clockwise from top-left, erase p 0.40-0.60 clockwise
        const h1 = easeInOutCubic(seg(p, 0.2, 0.4));
        const t1 = easeInOutCubic(seg(p, 0.4, 0.6));

        // Box 2: draw p 0.40-0.60 clockwise from top-left, erase p 0.60-0.80 clockwise
        const h2 = easeInOutCubic(seg(p, 0.4, 0.6));
        const t2 = easeInOutCubic(seg(p, 0.6, 0.8));

        applyMask(visibleRect1Ref.current, maskRect1Ref.current, h1, t1);
        applyMask(visibleRect2Ref.current, maskRect2Ref.current, h2, t2);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, box1.w, box1.h, box2.w, box2.h]);

  if (reducedMotion) {
    return (
      <section
        data-gsap-custom="true"
        aria-label={copy.left}
        className="relative w-full py-28 sm:py-36 px-6 bg-white dark:bg-[#09090b] transition-colors duration-200"
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-[48px] text-[15px] lowercase font-normal tracking-[-0.01em]">
          <div className="px-4 py-[10px] text-zinc-900 dark:text-zinc-100">
            {copy.left}
          </div>
          <div className="px-4 py-[10px] text-zinc-400 dark:text-zinc-500">
            {copy.right}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-gsap-custom="true"
      aria-label={copy.left}
      className="relative h-[300vh] w-full bg-white dark:bg-[#09090b] transition-colors duration-200"
    >
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden px-6">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-[48px]">
          {/* Text 1: Brighter ink */}
          <div
            ref={item1Ref}
            className="relative px-4 py-[10px] text-[15px] lowercase font-normal tracking-[-0.01em] text-zinc-900 dark:text-zinc-100 whitespace-nowrap will-change-transform"
          >
            {box1.w > 1 && box1.h > 1 && (
              <svg
                aria-hidden="true"
                width={box1.w}
                height={box1.h}
                viewBox={`0 0 ${box1.w} ${box1.h}`}
                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible text-zinc-400 dark:text-zinc-500"
              >
                <defs>
                  <mask id="why-click-mask-1">
                    <rect
                      ref={maskRect1Ref}
                      x={0.5}
                      y={0.5}
                      width={box1.w - 1}
                      height={box1.h - 1}
                      fill="none"
                      stroke="white"
                      strokeWidth={3}
                      pathLength={1}
                      strokeDasharray="0 1"
                      strokeDashoffset="0"
                    />
                  </mask>
                </defs>
                <rect
                  ref={visibleRect1Ref}
                  x={0.5}
                  y={0.5}
                  width={box1.w - 1}
                  height={box1.h - 1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  mask="url(#why-click-mask-1)"
                  style={{ visibility: 'hidden' }}
                />
              </svg>
            )}
            <span className="relative z-10">{copy.left}</span>
          </div>

          {/* Text 2: Dimmer ink */}
          <div
            ref={item2Ref}
            className="relative px-4 py-[10px] text-[15px] lowercase font-normal tracking-[-0.01em] text-zinc-400 dark:text-zinc-500 whitespace-nowrap will-change-transform"
          >
            {box2.w > 1 && box2.h > 1 && (
              <svg
                aria-hidden="true"
                width={box2.w}
                height={box2.h}
                viewBox={`0 0 ${box2.w} ${box2.h}`}
                className="pointer-events-none absolute inset-0 w-full h-full overflow-visible text-zinc-400 dark:text-zinc-500"
              >
                <defs>
                  <mask id="why-click-mask-2">
                    <rect
                      ref={maskRect2Ref}
                      x={0.5}
                      y={0.5}
                      width={box2.w - 1}
                      height={box2.h - 1}
                      fill="none"
                      stroke="white"
                      strokeWidth={3}
                      pathLength={1}
                      strokeDasharray="0 1"
                      strokeDashoffset="0"
                    />
                  </mask>
                </defs>
                <rect
                  ref={visibleRect2Ref}
                  x={0.5}
                  y={0.5}
                  width={box2.w - 1}
                  height={box2.h - 1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  mask="url(#why-click-mask-2)"
                  style={{ visibility: 'hidden' }}
                />
              </svg>
            )}
            <span className="relative z-10">{copy.right}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
