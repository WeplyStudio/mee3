import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger, SplitText } from 'gsap/all';

gsap.registerPlugin(ScrollTrigger, SplitText);

interface Props {
  text: string;
  subText?: string;
  onOpenStory: () => void;
  myStoryLabel: string;
  scrollHintLabel?: string;
  scrollContinueLabel?: string;
  className?: string;
}

export const AnimatedQuote: React.FC<Props> = ({
  text,
  subText,
  onOpenStory,
  myStoryLabel,
  className = 'mt-36 sm:mt-48 md:mt-56 mb-12 sm:mb-20',
}) => {
  const cleanText = text.replace(/==/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const quoteRef = useRef<HTMLParagraphElement | null>(null);

  useLayoutEffect(() => {
    const quoteEl = quoteRef.current;
    const containerEl = containerRef.current;
    if (!quoteEl || !containerEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      gsap.set(quoteEl, { opacity: 1 });
      return;
    }

    let splitInstance: SplitText | null = null;
    const ctx = gsap.context(() => {
      splitInstance = SplitText.create(quoteEl, {
        type: 'words',
      });
      // Remove prohibited aria-label on <p> element added by SplitText to satisfy accessibility audits
      quoteEl.removeAttribute('aria-label');

      gsap.fromTo(
        splitInstance.words,
        { opacity: 0.38 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.08,
          scrollTrigger: {
            trigger: containerEl,
            start: 'top 80%',
            end: 'bottom 52%',
            scrub: 0.45,
          },
        }
      );
    }, containerEl);

    return () => {
      splitInstance?.revert();
      ctx.revert();
    };
  }, [cleanText]);

  return (
    <div ref={containerRef} className={`w-full px-4 sm:px-6 ${className}`}>
      <div className="max-w-[550px] mx-auto">
        <p
          ref={quoteRef}
          data-explanatory="true"
          className="max-w-[490px] text-left text-[15px] sm:text-[17px] md:text-[18px] leading-[1.6] font-normal tracking-[-0.01em] text-zinc-900 dark:text-zinc-100"
        >
          {cleanText}
        </p>

        {subText && (
          <p
            data-explanatory="true"
            className="mt-1.5 text-right text-[11px] sm:text-xs leading-relaxed font-normal text-zinc-600 dark:text-zinc-400"
          >
            {subText}
          </p>
        )}

        <div className="mt-14 sm:mt-16 flex flex-col items-center justify-center relative">
          <div className="relative inline-flex items-center">
            <button
              type="button"
              onClick={onOpenStory}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[7px] bg-[#0073db] hover:bg-[#0066cc] text-white text-xs font-medium tracking-tight lowercase transition-all duration-200 cursor-pointer shadow-[0_8px_22px_rgba(13,139,242,0.28)] active:scale-[0.98] whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#cce8ff] shrink-0" />
              <span>{myStoryLabel}</span>
            </button>

            {/* Osmo-style handwritten coral annotation + curved hand-drawn arrow */}
            <div className="hidden sm:flex items-center gap-1.5 absolute left-full ml-3 -top-2 pointer-events-none select-none whitespace-nowrap">
              <svg
                className="w-7 h-5 text-[#ff5a36] shrink-0 -scale-x-100 rotate-12"
                viewBox="0 0 36 24"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M32 4C24 4 14 8 6 18M6 18L13 17M6 18L8 11"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-handwriting text-[17px] text-[#ff5a36] -rotate-6 leading-none">
                Read the story!
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
