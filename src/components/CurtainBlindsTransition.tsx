import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Language } from '../types';

export type BlindsTransitionStage = 'idle' | 'closing' | 'opening';

interface CurtainBlindsTransitionProps {
  stage: BlindsTransitionStage;
  targetPageName?: string;
  lang?: Language;
  menuLabel?: string;
  onClosed?: () => void;
  onOpened?: () => void;
}

interface CollectedTargets {
  headings: HTMLElement[];
  media: HTMLElement[];
  items: HTMLElement[];
  fadeOnly: HTMLElement[];
}

const SKIP_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'meta',
  'link',
  'br',
  'wbr',
  'source',
  'defs',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
]);

function isExcludedSubtree(el: HTMLElement): boolean {
  const tag = el.tagName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return true;
  if (
    tag === 'header' ||
    tag === 'footer' ||
    el.getAttribute('data-transition-clone') === 'true' ||
    el.getAttribute('role') === 'dialog' ||
    el.getAttribute('aria-modal') === 'true' ||
    el.classList.contains('sr-only')
  ) {
    return true;
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return true;
  if (style.position === 'fixed') return true;
  return false;
}

function hasAnyCollectedAncestor(el: HTMLElement, set: Set<HTMLElement>): boolean {
  let curr = el.parentElement;
  while (curr) {
    if (set.has(curr)) return true;
    curr = curr.parentElement;
  }
  return false;
}

function sortByVisualOrder(elements: HTMLElement[]): HTMLElement[] {
  return [...elements].sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    const rowDiff = Math.round(ra.top / 24) - Math.round(rb.top / 24);
    if (rowDiff !== 0) return rowDiff;
    return ra.left - rb.left;
  });
}

function collectVisibleEditorialTargets(root: HTMLElement): CollectedTargets {
  const vh = window.innerHeight || 800;
  const vw = window.innerWidth || 1280;
  const headings: HTMLElement[] = [];
  const media: HTMLElement[] = [];
  const items: HTMLElement[] = [];
  const fadeOnly: HTMLElement[] = [];
  const claimed = new Set<HTMLElement>();

  const isInViewport = (rect: DOMRect) =>
    rect.width > 1 &&
    rect.height > 1 &&
    rect.bottom >= -60 &&
    rect.top <= vh + 110 &&
    rect.right >= -40 &&
    rect.left <= vw + 40;

  // 1. Collect marquee / centered overlay elements for fade-only (preserves Tailwind translate-y-1/2)
  root.querySelectorAll<HTMLElement>('.mix-blend-difference').forEach((el) => {
    if (isExcludedSubtree(el)) return;
    const rect = el.getBoundingClientRect();
    if (!isInViewport(rect)) return;
    claimed.add(el);
    fadeOnly.push(el);
  });

  // 2. Collect media cards & prominent visual frames first so inner imgs don't double-animate
  const mediaSelectors = [
    '.aspect-\\[4\\/3\\]',
    '.aspect-video',
    '.aspect-square',
    '#hero .shadow-2xl',
    '#about .bg-zinc-100',
    '[data-transition-media="true"]',
    'img',
    'video',
    'canvas',
  ].join(',');

  root.querySelectorAll<HTMLElement>(mediaSelectors).forEach((el) => {
    if (isExcludedSubtree(el) || claimed.has(el) || hasAnyCollectedAncestor(el, claimed)) return;
    const rect = el.getBoundingClientRect();
    if (!isInViewport(rect)) return;
    // Skip tiny avatars/icons (< 44px) — let them animate with their parent button/text row
    if (rect.width < 44 && rect.height < 44) return;
    // Avoid grabbing a full-viewport canvas/globe container larger than 92% of screen if it wraps other UI
    if (el.tagName.toLowerCase() === 'div' && el.querySelector('h1, h2, p')) return;

    claimed.add(el);
    media.push(el);
  });

  // 3. Collect editorial headings (display headlines & section titles)
  root.querySelectorAll<HTMLElement>('h1, h2, h3').forEach((el) => {
    if (isExcludedSubtree(el) || claimed.has(el) || hasAnyCollectedAncestor(el, claimed)) return;
    const rect = el.getBoundingClientRect();
    if (!isInViewport(rect)) return;
    if ((el.textContent || '').trim().length === 0) return;

    claimed.add(el);
    headings.push(el);
  });

  // 4. Collect leaf text rows, metadata blocks, list items, buttons, links, inputs
  const itemSelectors = [
    'h4',
    'h5',
    'h6',
    'p',
    'blockquote',
    'li',
    'button',
    'a',
    'label',
    'input',
    'textarea',
    '[class*="font-mono-code"]',
    'hr',
  ].join(',');

  root.querySelectorAll<HTMLElement>(itemSelectors).forEach((el) => {
    if (isExcludedSubtree(el) || claimed.has(el) || hasAnyCollectedAncestor(el, claimed)) return;
    // Do not grab full card wrappers that contain headings or already-claimed media
    if (el.querySelector('h1, h2, h3, .aspect-\\[4\\/3\\], .aspect-video')) return;

    const rect = el.getBoundingClientRect();
    if (!isInViewport(rect)) return;
    const tag = el.tagName.toLowerCase();
    if (tag !== 'hr' && tag !== 'input' && tag !== 'textarea' && (el.textContent || '').trim().length === 0 && !el.querySelector('svg')) {
      return;
    }

    claimed.add(el);
    items.push(el);
  });

  // Also capture standalone leaf text divs (e.g. project title/client rows or metadata cells)
  root.querySelectorAll<HTMLElement>('div, span').forEach((el) => {
    if (isExcludedSubtree(el) || claimed.has(el) || hasAnyCollectedAncestor(el, claimed)) return;
    if (el.children.length > 2) return;
    if (el.querySelector('h1, h2, h3, h4, p, button, a, img, video, canvas, input, textarea, ul, ol')) return;
    const rect = el.getBoundingClientRect();
    if (!isInViewport(rect)) return;
    if (rect.height > 160 || rect.width > vw * 0.96) return;

    let hasDirectNonEmptyText = false;
    for (let i = 0; i < el.childNodes.length; i++) {
      const child = el.childNodes[i];
      if (child.nodeType === Node.TEXT_NODE && (child.nodeValue || '').trim().length > 0) {
        hasDirectNonEmptyText = true;
        break;
      }
    }
    if (!hasDirectNonEmptyText) return;

    claimed.add(el);
    const fontSize = parseFloat(window.getComputedStyle(el).fontSize || '14');
    if (fontSize >= 26) {
      headings.push(el);
    } else {
      items.push(el);
    }
  });

  return {
    headings: sortByVisualOrder(headings),
    media: sortByVisualOrder(media),
    items: sortByVisualOrder(items),
    fadeOnly,
  };
}

function clearTransitionInlineProps(elements: HTMLElement[]) {
  if (elements.length === 0) return;
  gsap.set(elements, {
    clearProps: 'transform,opacity,clipPath,willChange',
  });
}

export const CurtainBlindsTransition: React.FC<CurtainBlindsTransitionProps> = ({
  stage,
  onClosed,
  onOpened,
}) => {
  const onClosedRef = useRef(onClosed);
  const onOpenedRef = useRef(onOpened);
  useEffect(() => {
    onClosedRef.current = onClosed;
    onOpenedRef.current = onOpened;
  });

  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const animatedElsRef = useRef<HTMLElement[]>([]);

  const clearTimers = () => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const cleanupAllProps = () => {
    const liveViewport = document.getElementById('page-transition-viewport');
    const liveContent = document.getElementById('page-transition-content');
    const liveFooter = document.getElementById('contact');

    clearTransitionInlineProps(animatedElsRef.current);
    animatedElsRef.current = [];

    if (liveContent) {
      gsap.set(liveContent, { clearProps: 'opacity,transform,clipPath,willChange' });
    }
    if (liveFooter) {
      gsap.set(liveFooter, { clearProps: 'opacity' });
    }
    if (liveViewport) {
      liveViewport.removeAttribute('data-page-transitioning');
    }
  };

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (stage === 'idle') {
      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
      cleanupAllProps();
      window.dispatchEvent(new CustomEvent('page-transition-complete'));
      return;
    }

    const liveViewport = document.getElementById('page-transition-viewport');
    const liveContent = document.getElementById('page-transition-content');
    const liveFooter = document.getElementById('contact');

    if (!liveViewport || !liveContent) {
      if (stage === 'closing') {
        onClosedRef.current?.();
      } else if (stage === 'opening') {
        onOpenedRef.current?.();
      }
      return;
    }

    if (stage === 'closing') {
      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      liveViewport.setAttribute('data-page-transitioning', 'true');

      if (prefersReducedMotion) {
        gsap.set(liveContent, { opacity: 0 });
        onClosedRef.current?.();
        return;
      }

      const { headings, media, items, fadeOnly } = collectVisibleEditorialTargets(liveContent);
      const allTargets = [...headings, ...media, ...items, ...fadeOnly];
      animatedElsRef.current = allTargets;

      const tl = gsap.timeline({
        onComplete: () => {
          clearTimers();
          // Hide outgoing shell cleanly before React swaps routes to prevent any 1-frame flash
          gsap.set(liveContent, { opacity: 0 });
          clearTransitionInlineProps(allTargets);
          animatedElsRef.current = [];
          onClosedRef.current?.();
        },
      });
      tlRef.current = tl;

      // Step 1: Project cards & images drop/retract cleanly first (as in 00:00 -> 00:01)
      if (media.length > 0) {
        tl.to(
          media,
          {
            y: 34,
            scale: 0.95,
            opacity: 0,
            clipPath: 'inset(0% 0% 100% 0%)',
            duration: 0.3,
            stagger: { each: 0.024, from: 'start' },
            ease: 'power3.in',
            force3D: true,
          },
          0
        );
      }

      // Step 2: Text blocks, list rows, metadata & buttons mask upward cleanly
      if (items.length > 0) {
        tl.to(
          items,
          {
            y: -14,
            opacity: 0,
            clipPath: 'inset(100% 0% 0% 0%)',
            duration: 0.25,
            stagger: { each: 0.008, from: 'start' },
            ease: 'power3.inOut',
            force3D: true,
          },
          0.07
        );
      }

      // Step 3: Main page headings mask upward cleanly
      if (headings.length > 0) {
        tl.to(
          headings,
          {
            y: -22,
            opacity: 0,
            clipPath: 'inset(100% 0% 0% 0%)',
            duration: 0.28,
            stagger: { each: 0.02, from: 'start' },
            ease: 'power3.inOut',
            force3D: true,
          },
          0.11
        );
      }

      if (fadeOnly.length > 0) {
        tl.to(
          fadeOnly,
          {
            opacity: 0,
            duration: 0.22,
            ease: 'power2.in',
          },
          0.04
        );
      }

      if (liveFooter) {
        tl.to(
          liveFooter,
          {
            opacity: 0,
            duration: 0.2,
            ease: 'power2.in',
          },
          0
        );
      }

      // Ensure at least a brief beat even if few elements matched
      if (allTargets.length === 0) {
        tl.to(liveContent, { opacity: 0, duration: 0.24, ease: 'power2.inOut' }, 0);
      }

      safetyTimerRef.current = window.setTimeout(() => {
        tl.progress(1);
      }, 1200);
    }

    if (stage === 'opening') {
      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }

      // Wait one animation frame so React has finished committing Page B DOM at scrollY = 0
      rafRef.current = window.requestAnimationFrame(() => {
        if (prefersReducedMotion) {
          gsap.set(liveContent, { opacity: 1 });
          cleanupAllProps();
          onOpenedRef.current?.();
          return;
        }

        const { headings, media, items, fadeOnly } = collectVisibleEditorialTargets(liveContent);
        const allTargets = [...headings, ...media, ...items, ...fadeOnly];
        animatedElsRef.current = allTargets;

        // Prime initial masked/offset state BEFORE revealing liveContent (zero flash)
        if (headings.length > 0) {
          gsap.set(headings, {
            y: 36,
            opacity: 0,
            clipPath: 'inset(0% 0% 100% 0%)',
            willChange: 'transform, opacity, clip-path',
            force3D: true,
          });
        }
        if (items.length > 0) {
          gsap.set(items, {
            y: 22,
            opacity: 0,
            clipPath: 'inset(0% 0% 100% 0%)',
            willChange: 'transform, opacity, clip-path',
            force3D: true,
          });
        }
        if (media.length > 0) {
          gsap.set(media, {
            y: 52,
            scale: 0.94,
            opacity: 0,
            clipPath: 'inset(100% 0% 0% 0%)',
            willChange: 'transform, opacity, clip-path',
            force3D: true,
          });
        }
        if (fadeOnly.length > 0) {
          gsap.set(fadeOnly, { opacity: 0 });
        }

        // Now reveal the white page canvas with targets cleanly masked for stagger entrance
        gsap.set(liveContent, { opacity: 1 });

        const tl = gsap.timeline({
          onComplete: () => {
            clearTimers();
            cleanupAllProps();
            onOpenedRef.current?.();
          },
        });
        tlRef.current = tl;

        // Step 1: Display headings unmask cleanly up (as in 00:02)
        if (headings.length > 0) {
          tl.to(
            headings,
            {
              y: 0,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.54,
              stagger: { each: 0.045, from: 'start' },
              ease: 'expo.out',
              force3D: true,
            },
            0
          );
        }

        // Step 2: Columns, metadata, text lines & controls cascade cleanly (00:02 -> 00:04)
        if (items.length > 0) {
          tl.to(
            items,
            {
              y: 0,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.48,
              stagger: { each: 0.018, from: 'start' },
              ease: 'power4.out',
              force3D: true,
            },
            0.06
          );
        }

        // Step 3: Project cards & media sweep up staggered across the grid (as in 00:05)
        if (media.length > 0) {
          tl.to(
            media,
            {
              y: 0,
              scale: 1,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.6,
              stagger: { each: 0.052, from: 'start' },
              ease: 'expo.out',
              force3D: true,
            },
            0.1
          );
        }

        if (fadeOnly.length > 0) {
          tl.to(
            fadeOnly,
            {
              opacity: 1,
              duration: 0.48,
              ease: 'power3.out',
            },
            0.12
          );
        }

        if (liveFooter) {
          tl.to(
            liveFooter,
            {
              opacity: 1,
              duration: 0.36,
              ease: 'power2.out',
            },
            0.22
          );
        }

        if (allTargets.length === 0) {
          tl.fromTo(liveContent, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 0);
        }

        safetyTimerRef.current = window.setTimeout(() => {
          tl.progress(1);
        }, 1600);
      });
    }
  }, [stage]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (tlRef.current) {
        tlRef.current.kill();
      }
      cleanupAllProps();
    };
  }, []);

  if (stage === 'idle' || typeof document === 'undefined') return null;

  // Transparent interaction guard while editorial exit/enter choreography runs on the live white page
  return createPortal(
    <div
      data-transition-clone="true"
      style={{ zIndex: 9999990 }}
      className="fixed inset-0 bg-transparent pointer-events-auto cursor-wait select-none"
      aria-hidden="true"
    />,
    document.body
  );
};
