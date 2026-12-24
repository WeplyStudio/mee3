import React, { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger, SplitText, Flip } from 'gsap/all';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

interface Props {
  pageKey: string;
  lang: string;
}

/**
 * GsapGlobalAnimator
 * Registers GSAP plugins (ScrollTrigger, SplitText, Flip), eliminates all global
 * on-scroll optical blur filters, applies crisp transform/opacity reveals with
 * expo.out / power4.out easing, respects prefers-reduced-motion, and cleans up
 * every ScrollTrigger instance on unmount / route change.
 */
export const GsapGlobalAnimator: React.FC<Props> = ({ pageKey, lang }) => {
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Crisp GPU-composited micro-reveals ONLY for opt-in generic sections (no blur!)
      if (!prefersReducedMotion) {
        const revealTargets = gsap.utils.toArray<HTMLElement>(
          '[data-gsap-reveal="true"]:not(#hero *):not(#projects *):not(footer *)'
        );

        revealTargets.forEach((el) => {
          gsap.fromTo(
            el,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.9,
              ease: 'expo.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });
      }
    });

    // Subtle interactive micro-feedback on header/footer controls (transform-only, 60fps)
    const handlePointerOver = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.mix-blend-difference') || target.closest('.animate-marquee-infinite')) {
        return;
      }

      const interactiveEl = target.closest<HTMLElement>('header button, header a, footer button, footer a');
      if (interactiveEl) {
        gsap.to(interactiveEl, {
          y: -1.5,
          duration: 0.24,
          ease: 'power4.out',
          overwrite: 'auto',
        });
      }
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.mix-blend-difference') || target.closest('.animate-marquee-infinite')) {
        return;
      }

      const interactiveEl = target.closest<HTMLElement>('header button, header a, footer button, footer a');
      if (interactiveEl) {
        gsap.to(interactiveEl, {
          y: 0,
          duration: 0.3,
          ease: 'power4.out',
          overwrite: 'auto',
          clearProps: 'transform',
        });
      }
    };

    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    document.addEventListener('pointerout', handlePointerOut, { passive: true });

    // Refresh ScrollTrigger measurements after route transitions settle & fonts load
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 850);

    const handleTransitionComplete = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener('page-transition-complete', handleTransitionComplete);

    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener('page-transition-complete', handleTransitionComplete);
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      ctx.revert();
    };
  }, [pageKey, lang]);

  return null;
};
