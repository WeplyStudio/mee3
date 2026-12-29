import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger, SplitText } from 'gsap/all';
import { useGSAP } from '@gsap/react';
import AOS from 'aos';

// Register GSAP plugins once at module level
gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

interface MotionSystemProps {
  pageKey: string;
  lang: string;
}

/**
 * MotionSystem
 * Unified choreography coordinator for AOS + GSAP (ScrollTrigger & SplitText):
 * - Initializes AOS once with reduced-motion safeguard and refreshes on route/lang changes
 * - Splits `[data-split-heading="true"]` headings by words (stagger 0.04, start top 85%, once)
 * - Adds subtle ScrollTrigger parallax (max 60px) to `[data-parallax-media="true"]`
 * - Adds desktop-only magnetic cursor pull (12px radius, elastic.out return) to `[data-magnetic="true"]`
 * - Renders nothing into layout flow; cleans up all GSAP/ScrollTrigger instances via useGSAP
 */
export const MotionSystem: React.FC<MotionSystemProps> = ({ pageKey, lang }) => {
  const aosReadyRef = useRef(false);

  // Initialize AOS once and refresh cleanly on route/language changes
  useEffect(() => {
    const isReduced = prefersReducedMotion();

    if (!aosReadyRef.current) {
      aosReadyRef.current = true;
      AOS.init({
        duration: 800,
        easing: 'ease-out-cubic',
        once: true,
        offset: 80,
        disable: () => prefersReducedMotion(),
      });
    } else if (!isReduced) {
      AOS.refreshHard();
    }

    const refreshTimer = window.setTimeout(() => {
      if (!prefersReducedMotion()) {
        AOS.refresh();
      }
      ScrollTrigger.refresh();
    }, 650);

    const handleTransitionComplete = () => {
      if (!prefersReducedMotion()) {
        AOS.refreshHard();
      }
      ScrollTrigger.refresh();
    };

    window.addEventListener('page-transition-complete', handleTransitionComplete);

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener('page-transition-complete', handleTransitionComplete);
    };
  }, [pageKey, lang]);

  // Scoped GSAP choreography (word SplitText headings + parallax images)
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      const splits: SplitText[] = [];

      // 1. Section headings: split by words, slide up + fade (stagger 0.04, start top 85%, once)
      const headings = gsap.utils.toArray<HTMLElement>(
        '[data-split-heading="true"]'
      );

      headings.forEach((heading) => {
        if (!heading.getAttribute('aria-label') && heading.textContent) {
          heading.setAttribute('aria-label', heading.textContent.trim());
        }

        const split = SplitText.create(heading, {
          type: 'words',
          wordsClass: 'split-word inline-block will-change-transform',
        });
        splits.push(split);

        gsap.from(split.words, {
          y: 24,
          opacity: 0,
          duration: 0.72,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'transform,opacity,willChange',
          scrollTrigger: {
            trigger: heading,
            start: 'top 85%',
            once: true,
          },
        });
      });

      // 2. Hero/page display headlines: split by lines with overflow mask, y 110% -> 0
      const heroLines = gsap.utils.toArray<HTMLElement>(
        '[data-split-hero="true"]'
      );

      heroLines.forEach((el) => {
        if (!el.getAttribute('aria-label') && el.textContent) {
          el.setAttribute('aria-label', el.textContent.trim());
        }

        const split = SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'split-line will-change-transform',
        });
        splits.push(split);

        gsap.from(split.lines, {
          y: '110%',
          duration: 1.1,
          stagger: 0.08,
          ease: 'power4.out',
          clearProps: 'transform,willChange',
        });
      });

      // 3. Parallax offset on large images (max 60px vertical travel)
      const parallaxEls = gsap.utils.toArray<HTMLElement>(
        '[data-parallax-media="true"]'
      );

      parallaxEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: -30 },
          {
            y: 30,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement || el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      });

      return () => {
        splits.forEach((s) => s.revert());
      };
    },
    { dependencies: [pageKey, lang], revertOnUpdate: true }
  );

  // Desktop-only magnetic cursor pull (12px radius max, elastic.out return)
  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const MAX_RADIUS = 12;
    let activeBtn: HTMLElement | null = null;
    let quickX: gsap.QuickToFunc | null = null;
    let quickY: gsap.QuickToFunc | null = null;

    const releaseActive = () => {
      if (!activeBtn) return;
      const el = activeBtn;
      activeBtn = null;
      quickX = null;
      quickY = null;
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.65,
        ease: 'elastic.out(1, 0.45)',
        clearProps: 'willChange',
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const magnet = target?.closest<HTMLElement>('[data-magnetic="true"]') || null;

      if (magnet !== activeBtn) {
        releaseActive();
        if (magnet) {
          activeBtn = magnet;
          activeBtn.style.willChange = 'transform';
          quickX = gsap.quickTo(magnet, 'x', { duration: 0.35, ease: 'power3.out' });
          quickY = gsap.quickTo(magnet, 'y', { duration: 0.35, ease: 'power3.out' });
        }
      }

      if (activeBtn && quickX && quickY) {
        const rect = activeBtn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const factor = dist > 0 ? Math.min(MAX_RADIUS, dist * 0.28) / dist : 0;
        quickX(dx * factor);
        quickY(dy * factor);
      }
    };

    const handlePointerLeaveWindow = () => {
      releaseActive();
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeaveWindow, { passive: true });

    return () => {
      releaseActive();
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeaveWindow);
    };
  }, []);

  return null;
};

export default MotionSystem;
