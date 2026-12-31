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
    let lastTime = performance.now();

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

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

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
          // Frame-rate-independent smoothing keeps scroll ticks silky while staying strictly reversible
          const alpha = 1 - Math.exp(-11 * dt);
          smoothedP += (targetP - smoothedP) * alpha;
          if (Math.abs(targetP - smoothedP) < 0.0004) {
            smoothedP = targetP;
          }
        }

        const p = smoothedP;

        // Keep texts cleanly centered at all times so there is no blank screen gap entering or leaving
        el1.style.transform = 'translate3d(0, 0px, 0)';
        el2.style.transform = 'translate3d(0, 0px, 0)';

        // Extended pinned choreography (p 0.03 -> 0.96 across 380vh pinned scroll)
        // Box 1: draw p 0.03-0.29 clockwise, erase p 0.29-0.57 clockwise
        const h1 = easeInOutCubic(seg(p, 0.03, 0.29));
        const t1 = easeInOutCubic(seg(p, 0.29, 0.57));

        // Box 2: draw p 0.29-0.57 clockwise, hold p 0.57-0.67, erase p 0.67-0.96 clockwise
        const h2 = easeInOutCubic(seg(p, 0.29, 0.57));
        const t2 = easeInOutCubic(seg(p, 0.67, 0.96));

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
        className="relative w-full py-16 sm:py-24 px-6 bg-white dark:bg-[#09090b] transition-colors duration-200"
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
      className="relative h-[480vh] w-full bg-white dark:bg-[#09090b] transition-colors duration-200"
    >
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden px-6 bg-white dark:bg-[#09090b]">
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
