import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/all';
import { Language } from '../types';

gsap.registerPlugin(ScrollTrigger);

interface WhyDoPeopleActSectionProps {
  lang: Language;
}

const COPY: Record<Language, { left: string; right: string }> = {
  en: {
    left: 'why do people act that way?',
    right: 'why do i think this way?',
  },
  id: {
    left: 'kenapa orang bertindak seperti itu?',
    right: 'kenapa aku berpikir seperti ini?',
  },
  de: {
    left: 'warum handeln menschen so?',
    right: 'warum denke ich so?',
  },
  ja: {
    left: '人はなぜそう行動するのだろう？',
    right: '自分はなぜこう考えるのだろう？',
  },
};

interface DashedFrameProps {
  idSuffix: string;
  activeProgress?: 'draw' | 'undraw' | null;
  isFocused: boolean;
  onMeasure?: (perimeter: number) => void;
  maskPathRef: React.RefObject<SVGRectElement | null>;
}

const DashedFrameSvg: React.FC<DashedFrameProps> = ({
  idSuffix,
  isFocused,
  onMeasure,
  maskPathRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(0, Math.round(rect.width));
      const h = Math.max(0, Math.round(rect.height));
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const strokeWidth = 1;
  const inset = 0.5;
  const rw = Math.max(0, size.w - strokeWidth);
  const rh = Math.max(0, size.h - strokeWidth);
  const perimeter = rw > 0 && rh > 0 ? 2 * (rw + rh) : 0;

  useEffect(() => {
    if (perimeter > 0 && onMeasure) {
      onMeasure(perimeter);
    }
  }, [perimeter, onMeasure]);

  const maskId = `why-dash-mask-${idSuffix}`;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
    >
      {rw > 0 && rh > 0 && (
        <svg
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          className="block w-full h-full overflow-visible"
        >
          <defs>
            <mask id={maskId}>
              <rect
                ref={maskPathRef}
                x={inset}
                y={inset}
                width={rw}
                height={rh}
                fill="none"
                stroke="white"
                strokeWidth={2.5}
                strokeDasharray={perimeter}
              />
            </mask>
          </defs>
          {/* Underlying static hover/focus dashed stroke when hovered */}
          <rect
            x={inset}
            y={inset}
            width={rw}
            height={rh}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray="3 3"
            className={`transition-opacity duration-200 text-zinc-400 dark:text-zinc-500 ${
              isFocused ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {/* Scroll / loop masked animated dashed stroke */}
          <rect
            x={inset}
            y={inset}
            width={rw}
            height={rh}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeDasharray="3 3"
            mask={`url(#${maskId})`}
            className="text-zinc-400 dark:text-zinc-500"
          />
        </svg>
      )}
    </div>
  );
};

// Delicate radial ink burst inspired by the quiet editorial divider below the questions
const RADIAL_RAYS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const rInner = 4 + (i % 3) * 3;
  const rOuter = 13 + (i % 4) * 3.5;
  return {
    x1: 24 + Math.cos(angle) * rInner,
    y1: 24 + Math.sin(angle) * rInner,
    x2: 24 + Math.cos(angle) * rOuter,
    y2: 24 + Math.sin(angle) * rOuter,
    dash: i % 2 === 0 ? '2 2.5' : '3 2',
  };
});

export const WhyDoPeopleActSection: React.FC<WhyDoPeopleActSectionProps> = ({
  lang,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const leftMaskRef = useRef<SVGRectElement>(null);
  const rightMaskRef = useRef<SVGRectElement>(null);
  const leftTextRef = useRef<HTMLButtonElement>(null);
  const rightTextRef = useRef<HTMLButtonElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);

  const [hoveredSide, setHoveredSide] = useState<'left' | 'right' | null>(null);
  const [activeSide, setActiveSide] = useState<'left' | 'right' | null>('left');
  const [leftPerimeter, setLeftPerimeter] = useState(0);
  const [rightPerimeter, setRightPerimeter] = useState(0);

  const text = COPY[lang] || COPY.en;

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const leftMask = leftMaskRef.current;
    const rightMask = rightMaskRef.current;
    if (!section) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setActiveSide(null);
      if (leftMask && leftPerimeter > 0) {
        gsap.set(leftMask, { strokeDashoffset: leftPerimeter });
      }
      if (rightMask && rightPerimeter > 0) {
        gsap.set(rightMask, { strokeDashoffset: rightPerimeter });
      }
      return;
    }

    const ctx = gsap.context(() => {
      // Gentle editorial fade-in when entering viewport
      if (leftTextRef.current && rightTextRef.current) {
        gsap.fromTo(
          [leftTextRef.current, rightTextRef.current],
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.14,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      // Subtle scroll-linked rotation on the delicate radial mark leading into [principles]
      if (dividerRef.current) {
        gsap.fromTo(
          dividerRef.current,
          { scale: 0.72, rotation: -35, opacity: 0.25 },
          {
            scale: 1,
            rotation: 65,
            opacity: 0.85,
            ease: 'none',
            scrollTrigger: {
              trigger: dividerRef.current,
              start: 'top 95%',
              end: 'bottom 25%',
              scrub: 0.6,
            },
          }
        );
      }
    }, section);

    return () => {
      ctx.revert();
    };
  }, [lang, leftPerimeter, rightPerimeter]);

  // Sequential clockwise dashed-outline loop when visible and not hovered
  useEffect(() => {
    const section = sectionRef.current;
    const leftMask = leftMaskRef.current;
    const rightMask = rightMaskRef.current;
    if (!section || !leftMask || !rightMask) return;
    if (leftPerimeter <= 0 || rightPerimeter <= 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || hoveredSide !== null) {
      gsap.killTweensOf([leftMask, rightMask]);
      gsap.set(leftMask, { strokeDashoffset: leftPerimeter });
      gsap.set(rightMask, { strokeDashoffset: rightPerimeter });
      return;
    }

    let tl: gsap.core.Timeline | null = null;
    let isInView = false;

    const startLoop = () => {
      if (tl) tl.kill();
      gsap.set(leftMask, { strokeDashoffset: leftPerimeter });
      gsap.set(rightMask, { strokeDashoffset: rightPerimeter });

      tl = gsap.timeline({
        repeat: -1,
        repeatDelay: 0.55,
      });

      // 1. Draw clockwise around "why do people act that way?"
      tl.call(() => setActiveSide('left'))
        .to(leftMask, {
          strokeDashoffset: 0,
          duration: 1.55,
          ease: 'power2.inOut',
        })
        // 2. Start drawing clockwise around "why do i think this way?" as left begins to erase clockwise
        .call(() => setActiveSide('right'), [], '>-0.25')
        .to(
          leftMask,
          {
            strokeDashoffset: -leftPerimeter,
            duration: 1.25,
            ease: 'power2.inOut',
          },
          '<'
        )
        .to(
          rightMask,
          {
            strokeDashoffset: 0,
            duration: 1.55,
            ease: 'power2.inOut',
          },
          '<0.15'
        )
        // 3. Hold gently then undraw right box clockwise
        .to(rightMask, {
          strokeDashoffset: -rightPerimeter,
          duration: 1.25,
          ease: 'power2.inOut',
        }, '+=0.35')
        .call(() => setActiveSide(null));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!isInView) {
            isInView = true;
            startLoop();
          } else if (tl) {
            tl.resume();
          }
        } else if (tl) {
          tl.pause();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      if (tl) tl.kill();
      gsap.killTweensOf([leftMask, rightMask]);
    };
  }, [leftPerimeter, rightPerimeter, hoveredSide, lang]);

  const effectiveLeftActive = hoveredSide === 'left' || (hoveredSide === null && activeSide === 'left');
  const effectiveRightActive = hoveredSide === 'right' || (hoveredSide === null && activeSide === 'right');

  return (
    <section
      ref={sectionRef}
      data-gsap-custom="true"
      aria-label={text.left}
      className="relative w-full py-28 sm:py-36 md:py-44 px-6 bg-white dark:bg-[#09090b] transition-colors duration-200 overflow-x-clip"
    >
      <div className="max-w-3xl mx-auto flex flex-col items-center">
        {/* Two quiet reflective questions sharing a central seam */}
        <div className="inline-flex flex-col sm:flex-row items-center justify-center max-w-full">
          <button
            ref={leftTextRef}
            type="button"
            onMouseEnter={() => setHoveredSide('left')}
            onMouseLeave={() => setHoveredSide(null)}
            onFocus={() => setHoveredSide('left')}
            onBlur={() => setHoveredSide(null)}
            onClick={() => setHoveredSide((prev) => (prev === 'left' ? null : 'left'))}
            className="relative px-4 py-2.5 sm:px-5 sm:py-3 text-[13px] sm:text-[14.5px] font-normal tracking-[-0.01em] whitespace-nowrap cursor-pointer bg-transparent focus-visible:outline-none transition-colors duration-300"
          >
            <DashedFrameSvg
              idSuffix="left"
              isFocused={hoveredSide === 'left'}
              onMeasure={setLeftPerimeter}
              maskPathRef={leftMaskRef}
            />
            <span
              className={`relative z-10 transition-colors duration-300 ${
                effectiveLeftActive
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {text.left}
            </span>
          </button>

          <button
            ref={rightTextRef}
            type="button"
            onMouseEnter={() => setHoveredSide('right')}
            onMouseLeave={() => setHoveredSide(null)}
            onFocus={() => setHoveredSide('right')}
            onBlur={() => setHoveredSide(null)}
            onClick={() => setHoveredSide((prev) => (prev === 'right' ? null : 'right'))}
            className="relative sm:-ml-px -mt-px sm:mt-0 px-4 py-2.5 sm:px-5 sm:py-3 text-[13px] sm:text-[14.5px] font-normal tracking-[-0.01em] whitespace-nowrap cursor-pointer bg-transparent focus-visible:outline-none transition-colors duration-300"
          >
            <DashedFrameSvg
              idSuffix="right"
              isFocused={hoveredSide === 'right'}
              onMeasure={setRightPerimeter}
              maskPathRef={rightMaskRef}
            />
            <span
              className={`relative z-10 transition-colors duration-300 ${
                effectiveRightActive
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              {text.right}
            </span>
          </button>
        </div>

        {/* Quiet radial ink mark bridging into [principles] */}
        <div
          ref={dividerRef}
          aria-hidden="true"
          className="mt-20 sm:mt-28 md:mt-32 w-12 h-12 flex items-center justify-center text-zinc-400 dark:text-zinc-500 will-change-transform"
        >
          <svg
            viewBox="0 0 48 48"
            width={48}
            height={48}
            className="w-full h-full overflow-visible"
          >
            {RADIAL_RAYS.map((ray, idx) => (
              <line
                key={idx}
                x1={ray.x1}
                y1={ray.y1}
                x2={ray.x2}
                y2={ray.y2}
                stroke="currentColor"
                strokeWidth="0.9"
                strokeLinecap="round"
                strokeDasharray={ray.dash}
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
};
