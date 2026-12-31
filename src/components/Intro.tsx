'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { TRANSLATIONS } from '../data/portfolioData';
import { AnimatedSoundWave } from './AnimatedIcons';

export interface IntroProps {
  lang?: Language;
  photoSrc?: string;
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  heroVisualRef?: React.RefObject<HTMLDivElement | null>;
  skipIntro?: boolean;
  onIntroComplete?: () => void;
}

interface Particle {
  seedX: number;
  seedY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  // Text target ("[jayss]")
  tx: number;
  ty: number;
  textDelay: number;
  // Shatter wave offsets (3.3s -> 4.0s)
  burstX: number;
  burstY: number;
  // 20x20 grid target (3.3s -> 5.6s)
  gx: number;
  gy: number;
  gCol: number;
  gRow: number;
  gridDelay: number;
  isGridPrimary: boolean;
  // Halftone pixel RGB sampled from portrait
  r: number;
  g: number;
  b: number;
}

const GRID_DIM = 20;
const GRID_TOTAL = GRID_DIM * GRID_DIM;
const SAMPLE_STEP = 6;
const INTRO_END_SEC = 6.2;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smootherstep = (t: number) => {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
const easeInOutQuart = (t: number) => {
  const c = clamp01(t);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
};

function formatClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function forceScrollTopInstant() {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch {
    window.scrollTo(0, 0);
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function measureRelativeBox(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft - node.scrollLeft;
    y += node.offsetTop - node.scrollTop;
    node = node.offsetParent as HTMLElement | null;
  }
  if (node === ancestor && el.offsetWidth > 0 && el.offsetHeight > 0) {
    return {
      left: x,
      top: y,
      width: el.offsetWidth,
      height: el.offsetHeight,
      borderLeft: el.clientLeft || 0,
      borderTop: el.clientTop || 0,
    };
  }
  const aRect = ancestor.getBoundingClientRect();
  const eRect = el.getBoundingClientRect();
  return {
    left: eRect.left - aRect.left,
    top: eRect.top - aRect.top,
    width: eRect.width,
    height: eRect.height,
    borderLeft: el.clientLeft || 0,
    borderTop: el.clientTop || 0,
  };
}

export const Intro: React.FC<IntroProps> = ({
  lang = 'en',
  photoSrc = '/profile-3.webp',
  isAudioPlaying,
  onToggleAudio,
  heroVisualRef,
  skipIntro = false,
  onIntroComplete,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const photoPixelsRef = useRef<Array<[number, number, number]> | null>(null);
  const decodedPhotoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const skippedRef = useRef(skipIntro);
  const onIntroCompleteRef = useRef(onIntroComplete);

  useEffect(() => {
    onIntroCompleteRef.current = onIntroComplete;
  }, [onIntroComplete]);

  // Direct DOM refs updated during timeline to avoid per-frame React re-renders
  const taglineRef = useRef<HTMLDivElement>(null);
  const photoFrameRef = useRef<HTMLDivElement>(null);
  const photoBoundsRef = useRef({ left: 0, top: 0, size: 480, borderLeft: 1, borderTop: 1 });

  const [isFinalHero, setIsFinalHero] = useState(skipIntro);
  const [marqueeVisible, setMarqueeVisible] = useState(skipIntro);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [clockText, setClockText] = useState('');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  // Populate clock strictly after mount to avoid hydration mismatch
  useEffect(() => {
    setClockText(formatClock());
    const id = window.setInterval(() => {
      setClockText(formatClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Respect prefers-reduced-motion: jump directly to Hero Akhir
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        skippedRef.current = true;
        setIsFinalHero(true);
        setMarqueeVisible(true);
        onIntroCompleteRef.current?.();
      }
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Pre-decode & pre-bake grayscale/contrast square portrait + 20x20 halftone pixel palette
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      if (cancelled) return;
      try {
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
        if (cancelled) return;

        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const side = Math.min(w, h);
        const sx = (w - side) / 2;
        const sy = (h - side) / 2;

        // 1) Pre-bake high-res square portrait matching exact CSS grayscale contrast(1.15) + scrim
        const bakeSize = Math.min(720, Math.max(480, side));
        const bakeCanvas = document.createElement('canvas');
        bakeCanvas.width = bakeSize;
        bakeCanvas.height = bakeSize;
        const bCtx = bakeCanvas.getContext('2d');
        if (bCtx) {
          bCtx.drawImage(img, sx, sy, side, side, 0, 0, bakeSize, bakeSize);
          const bData = bCtx.getImageData(0, 0, bakeSize, bakeSize);
          const px = bData.data;
          for (let i = 0; i < px.length; i += 4) {
            const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
            // Apply contrast 1.15 + 15% dark scrim matching DOM photo frame
            const contrasted = Math.max(0, Math.min(255, (lum - 128) * 1.15 + 128));
            const scrimmed = Math.round(contrasted * 0.85);
            px[i] = scrimmed;
            px[i + 1] = scrimmed;
            px[i + 2] = scrimmed;
          }
          bCtx.putImageData(bData, 0, 0);
          decodedPhotoCanvasRef.current = bakeCanvas;
        }

        // 2) Sample exact 20x20 halftone pixel colors from the pre-baked portrait
        const off = document.createElement('canvas');
        off.width = GRID_DIM;
        off.height = GRID_DIM;
        const ctx = off.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(bakeCanvas, 0, 0, GRID_DIM, GRID_DIM);

        const data = ctx.getImageData(0, 0, GRID_DIM, GRID_DIM).data;
        const sampled: Array<[number, number, number]> = [];
        for (let i = 0; i < GRID_TOTAL; i++) {
          const idx = i * 4;
          const v = data[idx];
          sampled.push([v, v, v]);
        }
        photoPixelsRef.current = sampled;

        const list = particlesRef.current;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const col = sampled[p.gRow * GRID_DIM + p.gCol];
          if (col) {
            p.r = col[0];
            p.g = col[1];
            p.b = col[2];
          }
        }
      } catch {
        // Fallback tonal ramp already populated if canvas pixel read is blocked
      }
    };
    img.src = photoSrc;
    return () => {
      cancelled = true;
    };
  }, [photoSrc]);

  const handleSkip = useCallback(() => {
    if (skippedRef.current || isFinalHero) return;
    skippedRef.current = true;
    setIsFinalHero(true);
    setMarqueeVisible(true);
    onIntroCompleteRef.current?.();
  }, [isFinalHero]);

  // Completely prevent scrolling & keep viewport strictly pinned at top while intro animation is active
  useLayoutEffect(() => {
    if (isFinalHero) {
      onIntroCompleteRef.current?.();
      return;
    }

    const htmlEl = document.documentElement;
    const bodyEl = document.body;

    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevHtmlOverscroll = htmlEl.style.overscrollBehavior;
    const prevBodyOverscroll = bodyEl.style.overscrollBehavior;
    const prevHtmlScrollBehavior = htmlEl.style.scrollBehavior;

    htmlEl.style.scrollBehavior = 'auto';
    htmlEl.style.overflow = 'hidden';
    bodyEl.style.overflow = 'hidden';
    htmlEl.style.overscrollBehavior = 'none';
    bodyEl.style.overscrollBehavior = 'none';

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    forceScrollTopInstant();

    const pinTopIfDrifted = () => {
      if ((window.scrollY || document.documentElement.scrollTop || 0) !== 0) {
        forceScrollTopInstant();
      }
    };

    const preventScroll = (e: Event) => {
      e.preventDefault();
    };

    const preventKeys = (e: KeyboardEvent) => {
      const scrollKeys = [
        'Space',
        ' ',
        'ArrowUp',
        'ArrowDown',
        'PageUp',
        'PageDown',
        'Home',
        'End',
      ];
      if (scrollKeys.includes(e.key)) {
        e.preventDefault();
      }
    };

    // Non-passive event listeners to guarantee cancellation of scroll on all devices
    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('keydown', preventKeys, { passive: false });
    window.addEventListener('scroll', pinTopIfDrifted, { passive: true });
    window.addEventListener('pageshow', pinTopIfDrifted);

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
      htmlEl.style.overscrollBehavior = prevHtmlOverscroll;
      bodyEl.style.overscrollBehavior = prevBodyOverscroll;
      htmlEl.style.scrollBehavior = prevHtmlScrollBehavior;

      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('keydown', preventKeys);
      window.removeEventListener('scroll', pinTopIfDrifted);
      window.removeEventListener('pageshow', pinTopIfDrifted);
    };
  }, [isFinalHero]);

  // Smoothly trigger marquee CSS fade-in on next animation frame once Hero Akhir lands
  useEffect(() => {
    if (!isFinalHero) {
      setMarqueeVisible(false);
      return;
    }
    if (reducedMotion || skippedRef.current) {
      setMarqueeVisible(true);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setMarqueeVisible(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isFinalHero, reducedMotion]);

  // Time-based 2D canvas particle timeline (Strict Mode safe, DPR aware, C1 continuous)
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let cancelled = false;
    let rafId = 0;
    let resizeTimeout: number | undefined;
    let stageW = 0;
    let stageH = 0;
    let dpr = 1;
    let finalTriggered = skippedRef.current || reducedMotion;

    const buildParticles = (
      w: number,
      h: number,
      targetCx: number,
      targetCy: number,
      measuredPhotoSize: number,
      borderLeft = 1,
      borderTop = 1
    ) => {
      const isMobile = w < 640;
      const count = isMobile ? 400 : 900;
      const photoSize = measuredPhotoSize || (isMobile ? 340 : 480);
      const gridLeft = targetCx - photoSize / 2;
      const gridTop = targetCy - photoSize / 2;
      photoBoundsRef.current = { left: gridLeft, top: gridTop, size: photoSize, borderLeft, borderTop };

      // Offscreen canvas text sampling for "[jayss]" every 6px after document.fonts.ready
      const textCanvas = document.createElement('canvas');
      const offW = Math.max(260, Math.min(w - 32, 720));
      const offH = isMobile ? 140 : 210;
      textCanvas.width = offW;
      textCanvas.height = offH;
      const tCtx = textCanvas.getContext('2d');
      const textTargets: Array<{ x: number; y: number }> = [];

      if (tCtx) {
        const fontSize = isMobile
          ? Math.max(52, Math.min(76, Math.floor(w * 0.175)))
          : Math.max(92, Math.min(136, Math.floor(w * 0.105)));
        tCtx.clearRect(0, 0, offW, offH);
        tCtx.fillStyle = '#000000';
        tCtx.textAlign = 'center';
        tCtx.textBaseline = 'middle';
        tCtx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
        tCtx.fillText('[jayss]', offW / 2, offH / 2);

        const imgData = tCtx.getImageData(0, 0, offW, offH).data;
        const offsetX = targetCx - offW / 2;
        const offsetY = targetCy - offH / 2;
        for (let py = 0; py < offH; py += SAMPLE_STEP) {
          for (let px = 0; px < offW; px += SAMPLE_STEP) {
            if (imgData[(py * offW + px) * 4 + 3] > 95) {
              textTargets.push({ x: offsetX + px, y: offsetY + py });
            }
          }
        }
      }

      if (textTargets.length === 0) {
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          textTargets.push({
            x: targetCx + Math.cos(angle) * 60,
            y: targetCy + Math.sin(angle) * 28,
          });
        }
      }

      let minTx = Infinity;
      let maxTx = -Infinity;
      for (let i = 0; i < textTargets.length; i++) {
        if (textTargets[i].x < minTx) minTx = textTargets[i].x;
        if (textTargets[i].x > maxTx) maxTx = textTargets[i].x;
      }
      const spanTx = Math.max(1, maxTx - minTx);

      const cellSize = photoSize / GRID_DIM;
      const prev = particlesRef.current;
      const sampledPixels = photoPixelsRef.current;
      const next: Particle[] = new Array(count);

      for (let i = 0; i < count; i++) {
        const old = prev[i];
        const seedX = old ? old.seedX : Math.random();
        const seedY = old ? old.seedY : Math.random();

        const target = textTargets[i % textTargets.length];
        const jitterX = i >= textTargets.length ? (Math.random() - 0.5) * 1.4 : 0;
        const jitterY = i >= textTargets.length ? (Math.random() - 0.5) * 1.4 : 0;
        const tx = target.x + jitterX;
        const ty = target.y + jitterY;
        const textDelay = ((tx - minTx) / spanTx) * 0.4;

        const gridIndex = i % GRID_TOTAL;
        const gRow = Math.floor(gridIndex / GRID_DIM);
        const gCol = gridIndex % GRID_DIM;
        const gx = gridLeft + (gCol + 0.5) * cellSize;
        const gy = gridTop + (gRow + 0.5) * cellSize;
        // Subtle diagonal sweep stagger for silky halftone inflation (0..0.14s)
        const gridDelay = ((gCol + gRow) / ((GRID_DIM - 1) * 2)) * 0.14;

        // Smooth radial shatter arc for 3.3s -> 4.0s
        const dx = tx - targetCx;
        const dy = ty - targetCy;
        const dist = Math.hypot(dx, dy) || 1;
        const burstMag = 52 + ((i * 37) % 105);
        const burstX = (dx / dist) * burstMag + Math.sin(i * 1.7) * 34;
        const burstY = (dy / dist) * burstMag - 14 + Math.cos(i * 2.1) * 34;

        const pxFallback = Math.round(40 + ((gCol + gRow) / (GRID_DIM * 2)) * 120);
        const colRgb = sampledPixels?.[gridIndex];

        next[i] = {
          seedX,
          seedY,
          x: seedX * w,
          y: seedY * h,
          vx: old ? old.vx : (Math.random() - 0.5) * 16,
          vy: old ? old.vy : (Math.random() - 0.5) * 16,
          radius: old ? old.radius : 1 + Math.random() * 1.0,
          baseAlpha: old ? old.baseAlpha : 0.65 + Math.random() * 0.35,
          tx,
          ty,
          textDelay,
          burstX,
          burstY,
          gx,
          gy,
          gCol,
          gRow,
          gridDelay,
          isGridPrimary: i < GRID_TOTAL,
          r: colRgb ? colRgb[0] : pxFallback,
          g: colRgb ? colRgb[1] : pxFallback,
          b: colRgb ? colRgb[2] : pxFallback,
        };
      }

      particlesRef.current = next;
    };

    const syncCanvasSize = () => {
      if (finalTriggered) return;
      stageW = Math.max(1, Math.round(section.clientWidth || section.getBoundingClientRect().width));
      stageH = Math.max(1, Math.round(section.clientHeight || section.getBoundingClientRect().height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(stageW * dpr);
      canvas.height = Math.round(stageH * dpr);
      canvas.style.width = `${stageW}px`;
      canvas.style.height = `${stageH}px`;

      const frameEl = photoFrameRef.current;
      let targetCx = stageW / 2;
      let targetCy = stageH / 2;
      let measuredPhotoSize =
        stageW < 640 ? 340 : stageW < 768 ? 440 : stageW < 1024 ? 500 : 560;
      let borderLeft = 1;
      let borderTop = 1;
      if (frameEl) {
        const box = measureRelativeBox(frameEl, section);
        if (box.width > 0 && box.height > 0) {
          targetCx = box.left + box.width / 2;
          targetCy = box.top + box.height / 2;
          measuredPhotoSize = Math.round(box.width);
          borderLeft = box.borderLeft;
          borderTop = box.borderTop;
        }
      }

      buildParticles(stageW, stageH, targetCx, targetCy, measuredPhotoSize, borderLeft, borderTop);
    };

    const drawFrame = (now: number) => {
      if (cancelled) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = now;
      }

      const elapsedSec =
        skippedRef.current || reducedMotion
          ? INTRO_END_SEC + 0.1
          : Math.max(0, (now - startTimeRef.current) / 1000);

      // Smoothly reveal muted tagline below "[jayss]" during 2.6s -> 3.3s
      if (taglineRef.current) {
        const tagAlpha =
          skippedRef.current || reducedMotion ? 1 : smootherstep((elapsedSec - 2.6) / 0.6);
        taglineRef.current.style.opacity = tagAlpha.toFixed(3);
      }

      // Crossfade crisp DOM portrait smoothly near the end of halftone blend (5.38s -> 5.6s)
      if (photoFrameRef.current) {
        const photoAlpha =
          skippedRef.current || reducedMotion ? 1 : smootherstep((elapsedSec - 5.38) / 0.22);
        photoFrameRef.current.style.opacity = photoAlpha.toFixed(3);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, stageW, stageH);

        const isDark = document.documentElement.classList.contains('dark');
        const dotRgb = isDark ? '244, 244, 245' : '17, 17, 17';
        const list = particlesRef.current;
        const {
          left: gridLeft,
          top: gridTop,
          size: photoSize,
          borderLeft,
          borderTop,
        } = photoBoundsRef.current;

        if (elapsedSec >= 0.6 && elapsedSec < INTRO_END_SEC) {
          const cellSize = photoSize / GRID_DIM;
          const maxHalfRadius = cellSize * 0.78;

          if (elapsedSec < 1.6) {
            // 0.6 - 1.6: ~900 (desktop) / ~400 (mobile) dots fade in & drift gently
            const fade = smootherstep((elapsedSec - 0.6) / 0.85);
            const dtDrift = elapsedSec - 0.6;
            for (let i = 0; i < list.length; i++) {
              const p = list[i];
              const renderX = (((p.seedX * stageW + p.vx * dtDrift) % stageW) + stageW) % stageW;
              const renderY = (((p.seedY * stageH + p.vy * dtDrift) % stageH) + stageH) % stageH;
              const alpha = fade * p.baseAlpha;
              if (alpha <= 0.01) continue;
              ctx.beginPath();
              ctx.arc(renderX, renderY, p.radius, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
              ctx.fill();
            }
          } else if (elapsedSec < 2.6) {
            // 1.6 - 2.6: Staggered left-to-right silky ease-in-out flight to "[jayss]"
            for (let i = 0; i < list.length; i++) {
              const p = list[i];
              const eased = easeInOutQuart((elapsedSec - (1.6 + p.textDelay)) / 0.6);
              const startX = (((p.seedX * stageW + p.vx * 1.0) % stageW) + stageW) % stageW;
              const startY = (((p.seedY * stageH + p.vy * 1.0) % stageH) + stageH) % stageH;
              const renderX = lerp(startX, p.tx, eased);
              const renderY = lerp(startY, p.ty, eased);
              const renderR = lerp(p.radius, 1.55, eased);
              const alpha = lerp(p.baseAlpha, 0.96, eased);
              ctx.beginPath();
              ctx.arc(renderX, renderY, renderR, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
              ctx.fill();
            }
          } else if (elapsedSec < 3.3) {
            // 2.6 - 3.3: "[jayss]" holds crisp (single batched path = ultra-fast 120fps)
            ctx.beginPath();
            for (let i = 0; i < list.length; i++) {
              const p = list[i];
              ctx.moveTo(p.tx + 1.55, p.ty);
              ctx.arc(p.tx, p.ty, 1.55, 0, Math.PI * 2);
            }
            ctx.fillStyle = `rgba(${dotRgb}, 0.96)`;
            ctx.fill();
          } else if (elapsedSec < 4.0) {
            // 3.3 - 4.0: Smooth radial wave shatter -> 20x20 grid sized exactly to portrait
            const sp = clamp01((elapsedSec - 3.3) / 0.7);
            const waveArc = Math.sin(sp * Math.PI);
            const assemble = easeInOutQuart(clamp01((sp - 0.08) / 0.92));
            for (let i = 0; i < list.length; i++) {
              const p = list[i];
              const midX = p.tx + p.burstX * waveArc;
              const midY = p.ty + p.burstY * waveArc;
              const renderX = lerp(midX, p.gx, assemble);
              const renderY = lerp(midY, p.gy, assemble);
              const renderR = lerp(1.55, 2.0, assemble);
              // Continuous opacity from 0.96 -> 0.95 (primary) or 0.96 -> 0 (extra dots)
              const alpha = p.isGridPrimary ? lerp(0.96, 0.95, assemble) : (1 - assemble) * 0.96;
              if (alpha <= 0.01) continue;
              ctx.beginPath();
              ctx.arc(renderX, renderY, renderR, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
              ctx.fill();
            }
          } else if (elapsedSec < 5.0) {
            // 4.0 - 5.0: Smooth C1 wave bell envelope (zero jolt entering at 4.0 and exiting at 5.0)
            const localT = clamp01((elapsedSec - 4.0) / 1.0);
            const envelope = Math.sin(localT * Math.PI);
            ctx.fillStyle = `rgba(${dotRgb}, 0.95)`;
            ctx.beginPath();
            for (let i = 0; i < GRID_TOTAL && i < list.length; i++) {
              const p = list[i];
              const wave = Math.sin(localT * Math.PI * 2.2 - (p.gCol * 0.28 + p.gRow * 0.28));
              const renderX = p.gx + wave * 1.6 * envelope;
              const renderY =
                p.gy +
                Math.cos(localT * Math.PI * 2.0 + p.gCol * 0.24) * 1.8 * envelope;
              const renderR = 2.0 + wave * 0.6 * envelope;
              ctx.moveTo(renderX + renderR, renderY);
              ctx.arc(renderX, renderY, Math.max(0.5, renderR), 0, Math.PI * 2);
            }
            ctx.fill();
          } else {
            // 5.0 - 5.6: Clipped square halftone inflation seamlessly morphing into decoded profile-3.webp
            const phaseP = clamp01((elapsedSec - 5.0) / 0.6);

            ctx.save();
            ctx.beginPath();
            ctx.rect(gridLeft, gridTop, photoSize, photoSize);
            ctx.clip();

            // 1) Deep studio backdrop softly fills square gaps behind growing halftone dots
            const backdropAlpha = smootherstep((elapsedSec - 5.02) / 0.26);
            if (backdropAlpha > 0.005) {
              ctx.fillStyle = `rgba(32, 29, 28, ${backdropAlpha.toFixed(3)})`;
              ctx.fillRect(gridLeft, gridTop, photoSize, photoSize);
            }

            // 2) Pre-baked portrait smoothly resolves inside exact inner DOM img bounds (5.18s -> 5.52s)
            const photoAlpha = smootherstep((elapsedSec - 5.18) / 0.34);
            const bakedPhoto = decodedPhotoCanvasRef.current;
            if (photoAlpha > 0.005 && bakedPhoto) {
              const innerSize = Math.max(1, photoSize - borderLeft * 2);
              ctx.save();
              ctx.globalAlpha = photoAlpha;
              ctx.drawImage(bakedPhoto, gridLeft + borderLeft, gridTop + borderTop, innerSize, innerSize);
              ctx.restore();
            }

            // 3) Halftone circles grow with staggered diagonal ripple & melt into crisp photo
            const dotFadeOut = 1 - smootherstep((elapsedSec - 5.3) / 0.24);
            if (dotFadeOut > 0.005) {
              const baseVal = isDark ? 244 : 17;
              ctx.save();
              ctx.globalAlpha = dotFadeOut;
              for (let i = 0; i < GRID_TOTAL && i < list.length; i++) {
                const p = list[i];
                const hp = smootherstep((elapsedSec - (5.0 + p.gridDelay)) / 0.4);
                const renderR = lerp(2.0, maxHalfRadius, hp);
                const cr = Math.round(lerp(baseVal, p.r, hp));
                const cg = Math.round(lerp(baseVal, p.g, hp));
                const cb = Math.round(lerp(baseVal, p.b, hp));
                ctx.beginPath();
                ctx.arc(p.gx, p.gy, renderR, 0, Math.PI * 2);
                ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
                ctx.fill();
              }
              ctx.restore();
            }

            // Subtle hairline border fading in around square frame to match DOM border seamlessly
            const borderAlpha = smootherstep(phaseP * 1.4) * 0.1;
            ctx.strokeStyle = isDark
              ? `rgba(255, 255, 255, ${(borderAlpha * 1.5).toFixed(3)})`
              : `rgba(24, 24, 27, ${borderAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(gridLeft + 0.5, gridTop + 0.5, photoSize - 1, photoSize - 1);

            ctx.restore();
          }
        }
      }

      if (elapsedSec >= INTRO_END_SEC) {
        if (!finalTriggered) {
          finalTriggered = true;
          skippedRef.current = true;
          setIsFinalHero(true);
        }
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const init = async () => {
      if (finalTriggered) {
        if (taglineRef.current) taglineRef.current.style.opacity = '1';
        if (photoFrameRef.current) photoFrameRef.current.style.opacity = '1';
        return;
      }
      try {
        if ('fonts' in document && document.fonts?.ready) {
          await document.fonts.ready;
        }
      } catch {}
      if (cancelled || finalTriggered) return;
      syncCanvasSize();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleResize = () => {
      if (finalTriggered) return;
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        if (!cancelled && !finalTriggered) {
          syncCanvasSize();
        }
      }, 60);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(section);
    if (photoFrameRef.current) {
      ro.observe(photoFrameRef.current);
    }
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    void init();

    return () => {
      cancelled = true;
      startTimeRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [reducedMotion]);

  // Lock final opacity cleanly once skipped or finalized
  useEffect(() => {
    if (!isFinalHero) return;
    if (taglineRef.current) taglineRef.current.style.opacity = '1';
    if (photoFrameRef.current) photoFrameRef.current.style.opacity = '1';
  }, [isFinalHero]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      onClick={handleSkip}
      className={`relative w-full min-h-[100svh] bg-white dark:bg-[#09090b] text-[#111111] dark:text-[#f4f4f5] overflow-hidden flex flex-col items-center justify-center transition-colors duration-200 ${
        !isFinalHero ? 'cursor-pointer' : ''
      }`}
    >
      {/* Full-stage 2D Particle Canvas (0.6s -> 5.6s) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full z-10 transition-opacity duration-300 ${
          isFinalHero ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Hero Center Stage */}
      <div
        ref={heroVisualRef}
        className="relative z-20 w-full flex flex-col items-center justify-center pt-16 sm:pt-14 pb-10 will-change-transform origin-center"
      >
        {/* Top Metadata Row Above Photo (Clock left + Ambient sound toggle right, matches existing hero) */}
        <div
          className={`w-[340px] sm:w-[440px] md:w-[500px] lg:w-[560px] flex justify-between items-center text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 font-mono-code mb-3 transition-opacity duration-500 ease-out ${
            marqueeVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <span className="tabular-nums min-h-[18px] select-none" suppressHydrationWarning>
            {clockText}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleAudio();
            }}
            aria-pressed={isAudioPlaying}
            className="group flex items-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-[#111111] dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <AnimatedSoundWave isPlaying={isAudioPlaying} size={13} />
            <span>{t.lendAnEar}</span>
          </button>
        </div>

        {/* Center Square Photo & Synchronized Two-Layer Hero Marquee */}
        <div className="relative w-full flex items-center justify-center">
          {/* Layer 1: Black marquee text outside photo (sits behind portrait at z-10) */}
          {isFinalHero && (
            <div
              aria-hidden="true"
              className={`pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden z-10 transition-opacity duration-500 ease-out ${
                marqueeVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="relative left-1/2 -translate-x-1/2 w-screen">
                <div
                  className={`${
                    reducedMotion ? 'flex justify-center' : 'animate-marquee-infinite'
                  } flex whitespace-nowrap text-[13vw] sm:text-[14vw] font-story-heavy tracking-tighter leading-none uppercase text-[#111111] dark:text-[#f4f4f5]`}
                >
                  <span>{t.marqueeWord}</span>
                  <span>{t.marqueeWord}</span>
                </div>
              </div>
            </div>
          )}

          {/* Square Photo Frame */}
          <div
            ref={photoFrameRef}
            style={{ opacity: isFinalHero ? 1 : 0 }}
            className="relative z-20 w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] md:w-[500px] md:h-[500px] lg:w-[560px] lg:h-[560px] rounded-none bg-[#201d1c] overflow-hidden shadow-2xl border border-zinc-900/10 dark:border-white/15"
          >
            <img
              src={photoSrc}
              srcSet="/profile-3-400.webp 360w, /profile-3-600.webp 540w, /profile-3.webp 720w"
              sizes="(max-width: 640px) 340px, (max-width: 768px) 440px, (max-width: 1024px) 500px, 560px"
              alt="Steward Jason Liuwindra"
              width={560}
              height={560}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center grayscale contrast-115 select-none"
            />
            {/* Measured subtle scrim so white clipped marquee layer reads crisply across highlight beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/15"
            />

            {/* Layer 2: Pure white marquee text clipped strictly inside exact photo bounds */}
            {isFinalHero && (
              <div
                aria-hidden="true"
                className={`pointer-events-none select-none absolute inset-0 overflow-hidden z-30 transition-opacity duration-500 ease-out ${
                  marqueeVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-screen">
                  <div
                    className={`${
                      reducedMotion ? 'flex justify-center' : 'animate-marquee-infinite'
                    } flex whitespace-nowrap text-[13vw] sm:text-[14vw] font-story-heavy tracking-tighter leading-none uppercase text-white`}
                  >
                    <span>{t.marqueeWord}</span>
                    <span>{t.marqueeWord}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Small Muted Tagline Below ("[steward jason liuwindra]", fades in at 2.6s -> 3.3s) */}
        <div
          ref={taglineRef}
          style={{ opacity: isFinalHero ? 1 : 0 }}
          className="mt-4 px-4 text-center text-[11px] sm:text-xs font-mono-code text-zinc-500 dark:text-zinc-400 tracking-wide"
        >
          {t.nameBracket}
        </div>
      </div>
    </section>
  );
};

export default Intro;
