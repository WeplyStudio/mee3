import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/all';

/**
 * Single Editorial Motion Token System for jayss.id
 * Style: calm, restrained, architectural precision (no bounce).
 */
export const MOTION = {
  ease: {
    primary: 'expo.out',
    secondary: 'power4.out',
    inOut: 'expo.inOut',
    scrub: 'none',
  },
  duration: {
    fast: 0.8,
    base: 1.0,
    slow: 1.2,
    max: 1.4,
    ui: 0.35,
  },
  stagger: {
    tight: 0.05,
    base: 0.075,
    loose: 0.1,
  },
  viewport: {
    triggerStart: 'top 85%',
    mobileQuery: '(max-width: 1023px)',
    desktopQuery: '(min-width: 1024px)',
    finePointerQuery: '(pointer: fine)',
  },
  lenis: {
    duration: 1.2,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.1,
  },
} as const;

export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export const isDesktopFinePointer = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia(MOTION.viewport.desktopQuery).matches &&
    window.matchMedia(MOTION.viewport.finePointerQuery).matches
  );
};

export const isMobileViewport = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(MOTION.viewport.mobileQuery).matches;
};

/**
 * Safely refreshes GSAP ScrollTrigger after web fonts and visible images settle,
 * with a bounded timeout so slow third-party assets never block layout sync.
 */
export function refreshScrollTriggerAfterAssets(onDone?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  let cancelled = false;
  const runRefresh = () => {
    if (cancelled) return;
    window.requestAnimationFrame(() => {
      if (cancelled) return;
      ScrollTrigger.refresh();
      onDone?.();
    });
  };

  const fontPromise: Promise<unknown> =
    typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready
      ? document.fonts.ready.catch(() => undefined)
      : Promise.resolve();

  const imgs = Array.from(document.querySelectorAll('img')).filter(
    (img) => !img.complete && img.loading !== 'lazy'
  );

  const imgPromises = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        const finish = () => resolve();
        img.addEventListener('load', finish, { once: true });
        img.addEventListener('error', finish, { once: true });
      })
  );

  const fallbackTimer = window.setTimeout(runRefresh, 1200);

  Promise.all([fontPromise, ...imgPromises]).then(() => {
    window.clearTimeout(fallbackTimer);
    runRefresh();
  });

  // Also refresh on window load if still loading
  const onLoad = () => runRefresh();
  if (document.readyState !== 'complete') {
    window.addEventListener('load', onLoad, { once: true });
  }

  return () => {
    cancelled = true;
    window.clearTimeout(fallbackTimer);
    window.removeEventListener('load', onLoad);
  };
}

/**
 * Safe one-time GSAP plugin registration helper.
 */
export function getGsap(): typeof gsap {
  return gsap;
}
