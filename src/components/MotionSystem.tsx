import React, { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger, SplitText } from 'gsap/all';
import { useGSAP } from '@gsap/react';
import {
  MOTION,
  isDesktopFinePointer,
  prefersReducedMotion,
  refreshScrollTriggerAfterAssets,
} from '../lib/motionTokens';

// Register GSAP plugins once at module level
gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export { prefersReducedMotion };

interface MotionSystemProps {
  pageKey: string;
  lang: string;
}

/**
 * MotionSystem
 * Unified GSAP-only choreography coordinator (AOS removed):
 * - Uses centralized editorial tokens from src/lib/motionTokens.ts (expo.out / power4.out)
 * - Splits `[data-split-heading="true"]` headings by words (scroll triggered once)
 * - Splits `[data-split-hero="true"]` display headlines by lines with overflow mask
 * - Applies restrained desktop-only ScrollTrigger parallax to `[data-parallax-media="true"]`
 * - Applies calm, non-bouncy desktop-only magnetic pull to `[data-magnetic="true"]`
 * - Refreshes ScrollTrigger after fonts & eager images finish loading
 */
export const MotionSystem: React.FC<MotionSystemProps> = ({ pageKey, lang }) => {
  // Refresh ScrollTrigger cleanly after fonts, eager images, and route transitions finish
  useEffect(() => {
    const cancelAssetRefresh = refreshScrollTriggerAfterAssets();

    const handleTransitionComplete = () => {
      window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    window.addEventListener('page-transition-complete', handleTransitionComplete);

    return () => {
      cancelAssetRefresh();
      window.removeEventListener('page-transition-complete', handleTransitionComplete);
    };
  }, [pageKey, lang]);

  // Scoped GSAP choreography (word SplitText headings + line-masked hero titles + parallax)
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      const splits: SplitText[] = [];
      const mm = gsap.matchMedia();

      // 1. Section headings: split by words, restrained slide up + fade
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
          y: 18,
          opacity: 0,
          duration: MOTION.duration.fast,
          stagger: MOTION.stagger.tight,
          ease: MOTION.ease.primary,
          clearProps: 'transform,opacity,willChange',
          scrollTrigger: {
            trigger: heading,
            start: MOTION.viewport.triggerStart,
            once: true,
          },
        });
      });

      // 2. Display page headlines: split by lines with overflow mask, y 110% -> 0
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
          duration: MOTION.duration.slow,
          stagger: MOTION.stagger.base,
          ease: MOTION.ease.secondary,
          clearProps: 'transform,willChange',
        });
      });

      // 3. Parallax offset on media (desktop only for smoother mobile scrolling)
      mm.add(MOTION.viewport.desktopQuery, () => {
        const parallaxEls = gsap.utils.toArray<HTMLElement>(
          '[data-parallax-media="true"]'
        );

        parallaxEls.forEach((el) => {
          gsap.fromTo(
            el,
            { y: -24 },
            {
              y: 24,
              ease: MOTION.ease.scrub,
              scrollTrigger: {
                trigger: el.parentElement || el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        });
      });

      return () => {
        mm.revert();
        splits.forEach((s) => s.revert());
      };
    },
    { dependencies: [pageKey, lang], revertOnUpdate: true }
  );

  // Desktop-only calm magnetic pull (non-bouncy expo.out return, disabled on mobile/touch)
  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    if (!isDesktopFinePointer()) return;

    const MAX_RADIUS = 10;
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
        duration: MOTION.duration.fast,
        ease: MOTION.ease.primary,
        clearProps: 'willChange',
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDesktopFinePointer()) {
        releaseActive();
        return;
      }
      const target = e.target as HTMLElement | null;
      const magnet = target?.closest<HTMLElement>('[data-magnetic="true"]') || null;

      if (magnet !== activeBtn) {
        releaseActive();
        if (magnet) {
          activeBtn = magnet;
          activeBtn.style.willChange = 'transform';
          quickX = gsap.quickTo(magnet, 'x', {
            duration: MOTION.duration.ui,
            ease: MOTION.ease.primary,
          });
          quickY = gsap.quickTo(magnet, 'y', {
            duration: MOTION.duration.ui,
            ease: MOTION.ease.primary,
          });
        }
      }

      if (activeBtn && quickX && quickY) {
        const rect = activeBtn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const factor = dist > 0 ? Math.min(MAX_RADIUS, dist * 0.24) / dist : 0;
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
