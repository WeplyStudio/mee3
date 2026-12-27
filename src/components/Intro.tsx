'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Language } from '../types';
import { TRANSLATIONS } from '../data/portfolioData';
import { AnimatedSoundWave } from './AnimatedIcons';

export interface IntroProps {
  lang?: Language;
  photoSrc?: string;
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  heroVisualRef?: React.RefObject<HTMLDivElement | null>;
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
  // 20x20 grid target (3.3s -> 5.5s)
  gx: number;
  gy: number;
  gCol: number;
  gRow: number;
  isGridPrimary: boolean;
  // Halftone pixel RGB sampled from portrait
  r: number;
  g: number;
  b: number;
}

const GRID_DIM = 20;
const GRID_TOTAL = GRID_DIM * GRID_DIM;
const SAMPLE_STEP = 6;
const INTRO_END_SEC = 5.5;
const PHOTO_SWAP_MS = 350;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function formatClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export const Intro: React.FC<IntroProps> = ({
  lang = 'en',
  photoSrc = '/profile-3.webp',
  isAudioPlaying,
  onToggleAudio,
  heroVisualRef,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const photoPixelsRef = useRef<Array<[number, number, number]> | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const skippedRef = useRef(false);

  // Direct DOM refs updated during timeline to avoid per-frame React re-renders
  const taglineRef = useRef<HTMLDivElement>(null);
  const photoFrameRef = useRef<HTMLDivElement>(null);

  const [isFinalHero, setIsFinalHero] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [clockText, setClockText] = useState('');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const photoSequence = useMemo(() => {
    const primary = photoSrc || '/profile-3.webp';
    const candidates = [primary, '/profile-2.webp', '/profile.webp'];
    return Array.from(new Set(candidates));
  }, [photoSrc]);

  // Populate clock strictly after mount to avoid hydration mismatch
  useEffect(() => {
    setClockText(formatClock());
    const id = window.setInterval(() => {
      setClockText(formatClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Preload portrait sequence for instantaneous 0.35s cuts with zero flash
  useEffect(() => {
    if (typeof window === 'undefined') return;
    photoSequence.forEach((src) => {
      const preload = new Image();
      preload.src = src;
    });
  }, [photoSequence]);

  // Respect prefers-reduced-motion: jump directly to Hero Akhir
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        skippedRef.current = true;
        setIsFinalHero(true);
      }
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Swap portrait photo every 0.35s (350ms) with zero CSS transition in Hero Akhir
  useEffect(() => {
    if (!isFinalHero || reducedMotion || photoSequence.length <= 1) return;
    const id = window.setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % photoSequence.length);
    }, PHOTO_SWAP_MS);
    return () => window.clearInterval(id);
  }, [isFinalHero, reducedMotion, photoSequence.length]);

  // Sample 20x20 halftone pixel RGB values from primary portrait photo
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const off = document.createElement('canvas');
        off.width = GRID_DIM;
        off.height = GRID_DIM;
        const ctx = off.getContext('2d');
        if (!ctx) return;

        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const side = Math.min(w, h);
        const sx = (w - side) / 2;
        const sy = (h - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, GRID_DIM, GRID_DIM);

        const data = ctx.getImageData(0, 0, GRID_DIM, GRID_DIM).data;
        const sampled: Array<[number, number, number]> = [];
        for (let i = 0; i < GRID_TOTAL; i++) {
          const idx = i * 4;
          // Preserve subtle monochrome tonal contrast matching portrait aesthetic
          const lum = Math.round(
            0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
          );
          const tone = Math.max(12, Math.min(242, Math.round((lum - 128) * 1.15 + 128)));
          sampled.push([tone, tone, tone]);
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
        // Fallback shading already populated per particle if pixel read is blocked
      }
    };
    img.src = photoSequence[0];
    return () => {
      cancelled = true;
    };
  }, [photoSequence]);

  const handleSkip = useCallback(() => {
    if (skippedRef.current || isFinalHero) return;
    skippedRef.current = true;
    setIsFinalHero(true);
  }, [isFinalHero]);

  // Time-based 2D canvas particle timeline (Strict Mode safe, DPR aware)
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
    let currentPhotoSize = 340;
    let finalTriggered = skippedRef.current || reducedMotion;

    const buildParticles = (
      w: number,
      h: number,
      targetCx: number,
      targetCy: number,
      measuredPhotoSize: number
    ) => {
      const isMobile = w < 640;
      const count = isMobile ? 400 : 900;
      const photoSize = measuredPhotoSize || (isMobile ? 240 : 340);
      currentPhotoSize = photoSize;

      const cx = targetCx;
      const cy = targetCy;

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
        const offsetX = cx - offW / 2;
        const offsetY = cy - offH / 2;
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
            x: cx + Math.cos(angle) * 60,
            y: cy + Math.sin(angle) * 28,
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
      const gridLeft = cx - photoSize / 2;
      const gridTop = cy - photoSize / 2;
      const prev = particlesRef.current;
      const sampledPixels = photoPixelsRef.current;
      const next: Particle[] = new Array(count);

      for (let i = 0; i < count; i++) {
        const old = prev[i];
        const seedX = old ? old.seedX : Math.random();
        const seedY = old ? old.seedY : Math.random();

        const target = textTargets[i % textTargets.length];
        const jitterX = i >= textTargets.length ? (Math.random() - 0.5) * 1.6 : 0;
        const jitterY = i >= textTargets.length ? (Math.random() - 0.5) * 1.6 : 0;
        const tx = target.x + jitterX;
        const ty = target.y + jitterY;
        const textDelay = ((tx - minTx) / spanTx) * 0.42;

        const gridIndex = i % GRID_TOTAL;
        const gRow = Math.floor(gridIndex / GRID_DIM);
        const gCol = gridIndex % GRID_DIM;
        const gx = gridLeft + (gCol + 0.5) * cellSize;
        const gy = gridTop + (gRow + 0.5) * cellSize;

        // Deterministic radial wave shatter for 3.3s -> 4.0s
        const dx = tx - cx;
        const dy = ty - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const burstMag = 55 + ((i * 37) % 110);
        const burstX = (dx / dist) * burstMag + Math.sin(i * 1.7) * 38;
        const burstY = (dy / dist) * burstMag - 18 + Math.cos(i * 2.1) * 38;

        const pxFallback = Math.round(52 + ((gCol + gRow) / (GRID_DIM * 2)) * 135);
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
          isGridPrimary: i < GRID_TOTAL,
          r: colRgb ? colRgb[0] : pxFallback,
          g: colRgb ? colRgb[1] : pxFallback,
          b: colRgb ? colRgb[2] : pxFallback,
        };
      }

      particlesRef.current = next;
    };

    const syncCanvasSize = () => {
      const rect = section.getBoundingClientRect();
      stageW = Math.max(320, Math.round(rect.width));
      stageH = Math.max(520, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(stageW * dpr);
      canvas.height = Math.round(stageH * dpr);
      canvas.style.width = `${stageW}px`;
      canvas.style.height = `${stageH}px`;

      const frameEl = photoFrameRef.current;
      let targetCx = stageW / 2;
      let targetCy = stageH / 2;
      let measuredPhotoSize = stageW < 640 ? 240 : 340;
      if (frameEl) {
        const frameRect = frameEl.getBoundingClientRect();
        if (frameRect.width > 0 && frameRect.height > 0) {
          targetCx = frameRect.left - rect.left + frameRect.width / 2;
          targetCy = frameRect.top - rect.top + frameRect.height / 2;
          measuredPhotoSize = Math.round(frameRect.width);
        }
      }

      buildParticles(stageW, stageH, targetCx, targetCy, measuredPhotoSize);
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

      // Fade small muted tagline below "[jayss]" at 2.6s -> 3.3s
      if (taglineRef.current) {
        const tagAlpha =
          skippedRef.current || reducedMotion ? 1 : clamp01((elapsedSec - 2.6) / 0.55);
        taglineRef.current.style.opacity = tagAlpha.toFixed(3);
      }

      // Crossfade crisp square portrait cleanly at tail of halftone expansion (5.26s -> 5.5s)
      if (photoFrameRef.current) {
        const photoAlpha =
          skippedRef.current || reducedMotion ? 1 : clamp01((elapsedSec - 5.26) / 0.24);
        photoFrameRef.current.style.opacity = photoAlpha.toFixed(3);
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, stageW, stageH);

        const isDark = document.documentElement.classList.contains('dark');
        const dotRgb = isDark ? '244, 244, 245' : '17, 17, 17';
        const list = particlesRef.current;

        if (elapsedSec >= 0.6 && elapsedSec < INTRO_END_SEC) {
          const cellSize = currentPhotoSize / GRID_DIM;
          const maxHalfRadius = cellSize * 0.76;

          for (let i = 0; i < list.length; i++) {
            const p = list[i];
            let renderX = p.x;
            let renderY = p.y;
            let renderR = p.radius;
            let renderAlpha = p.baseAlpha;
            let colorStr = '';

            if (elapsedSec < 1.6) {
              // 0.6 - 1.6: ~900 (desktop) / ~400 (mobile) dots fade in and drift gently
              const fade = clamp01((elapsedSec - 0.6) / 0.85);
              const dtDrift = elapsedSec - 0.6;
              renderX = (((p.seedX * stageW + p.vx * dtDrift) % stageW) + stageW) % stageW;
              renderY = (((p.seedY * stageH + p.vy * dtDrift) % stageH) + stageH) % stageH;
              p.x = renderX;
              p.y = renderY;
              renderAlpha = fade * p.baseAlpha;
              colorStr = `rgba(${dotRgb}, ${renderAlpha.toFixed(3)})`;
            } else if (elapsedSec < 2.6) {
              // 1.6 - 2.6: Staggered left-to-right ease-in-out flight to form "[jayss]"
              const localP = clamp01((elapsedSec - (1.6 + p.textDelay)) / 0.58);
              const eased = easeInOutCubic(localP);
              const startX = (((p.seedX * stageW + p.vx * 1.0) % stageW) + stageW) % stageW;
              const startY = (((p.seedY * stageH + p.vy * 1.0) % stageH) + stageH) % stageH;
              renderX = lerp(startX, p.tx, eased);
              renderY = lerp(startY, p.ty, eased);
              renderR = lerp(p.radius, 1.55, eased);
              renderAlpha = lerp(p.baseAlpha, 0.96, eased);
              colorStr = `rgba(${dotRgb}, ${renderAlpha.toFixed(3)})`;
            } else if (elapsedSec < 3.3) {
              // 2.6 - 3.3: Text holds steady while muted tagline fades in below
              renderX = p.tx;
              renderY = p.ty;
              renderR = 1.55;
              renderAlpha = 0.96;
              colorStr = `rgba(${dotRgb}, 0.96)`;
            } else if (elapsedSec < 4.0) {
              // 3.3 - 4.0: Text shatters in a wave and forms 20x20 grid sized to portrait
              const sp = clamp01((elapsedSec - 3.3) / 0.7);
              const waveArc = Math.sin(sp * Math.PI);
              const assemble = easeInOutCubic(clamp01((sp - 0.14) / 0.86));
              const midX = p.tx + p.burstX * waveArc;
              const midY = p.ty + p.burstY * waveArc;
              renderX = lerp(midX, p.gx, assemble);
              renderY = lerp(midY, p.gy, assemble);
              renderR = lerp(1.55, 2.0, assemble);
              renderAlpha = p.isGridPrimary ? 0.95 : (1 - assemble) * 0.85;
              colorStr = `rgba(${dotRgb}, ${renderAlpha.toFixed(3)})`;
            } else if (elapsedSec < 5.0) {
              // 4.0 - 5.0: 20x20 grid holds with smooth wave motion
              if (!p.isGridPrimary) continue;
              const wave = Math.sin((elapsedSec - 4.0) * 4.2 - (p.gCol * 0.32 + p.gRow * 0.32));
              renderX = p.gx + wave * 1.4;
              renderY = p.gy + Math.cos((elapsedSec - 4.0) * 3.8 + p.gCol * 0.28) * 1.8;
              renderR = 2.0 + wave * 0.55;
              colorStr = `rgba(${dotRgb}, 0.94)`;
            } else {
              // 5.0 - 5.5: Halftone circles grow with portrait pixel RGB colors until forming photo
              if (!p.isGridPrimary) continue;
              const hp = easeInOutCubic(clamp01((elapsedSec - 5.0) / 0.5));
              const waveFade =
                (1 - hp) * Math.sin(elapsedSec * 4.0 - (p.gCol + p.gRow) * 0.3);
              renderX = p.gx;
              renderY = p.gy + waveFade * 1.2;
              renderR = lerp(2.0, maxHalfRadius, hp);
              const baseVal = isDark ? 244 : 17;
              const cr = Math.round(lerp(baseVal, p.r, hp));
              const cg = Math.round(lerp(baseVal, p.g, hp));
              const cb = Math.round(lerp(baseVal, p.b, hp));
              colorStr = `rgb(${cr}, ${cg}, ${cb})`;
            }

            if (renderAlpha <= 0.01) continue;
            ctx.beginPath();
            ctx.arc(renderX, renderY, Math.max(0.5, renderR), 0, Math.PI * 2);
            ctx.fillStyle = colorStr;
            ctx.fill();
          }
        }
      }

      if (elapsedSec >= INTRO_END_SEC) {
        if (!finalTriggered) {
          finalTriggered = true;
          setIsFinalHero(true);
        }
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const init = async () => {
      try {
        if ('fonts' in document && document.fonts?.ready) {
          await document.fonts.ready;
        }
      } catch {}
      if (cancelled) return;
      syncCanvasSize();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleResize = () => {
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        if (!cancelled) {
          syncCanvasSize();
        }
      }, 120);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(section);
    window.addEventListener('resize', handleResize, { passive: true });

    void init();

    return () => {
      cancelled = true;
      startTimeRef.current = null;
      window.cancelAnimationFrame(rafId);
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [reducedMotion]);

  // Lock final opacity cleanly once skipped or finalized
  useEffect(() => {
    if (!isFinalHero) return;
    if (taglineRef.current) taglineRef.current.style.opacity = '1';
    if (photoFrameRef.current) photoFrameRef.current.style.opacity = '1';
  }, [isFinalHero]);

  const activePhotoSrc = photoSequence[photoIndex % photoSequence.length] || photoSrc;
  const isIllustratedFrame = activePhotoSrc.includes('profile.webp');

  return (
    <section
      ref={sectionRef}
      id="hero"
      onClick={handleSkip}
      className={`relative w-full min-h-[100svh] bg-[#f6f6f6] dark:bg-[#09090b] text-[#111111] dark:text-[#f4f4f5] overflow-hidden flex flex-col items-center justify-center transition-colors duration-200 ${
        !isFinalHero ? 'cursor-pointer' : ''
      }`}
    >
      {/* Full-stage 2D Particle Canvas (0.6s -> 5.5s) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full z-20 ${
          isFinalHero ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Hero Center Stage */}
      <div
        ref={heroVisualRef}
        className="relative w-full flex flex-col items-center justify-center pt-16 sm:pt-14 pb-10 will-change-transform origin-center"
      >
        {/* Top Metadata Row Above Photo (Clock left + Ambient sound toggle right, matches existing hero) */}
        <div
          className={`w-[240px] sm:w-[340px] flex justify-between items-center text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 font-mono-code mb-3 transition-opacity duration-300 ${
            isFinalHero ? 'opacity-100' : 'opacity-0 pointer-events-none'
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
              className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden z-10"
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

          {/* Square Photo Frame (±340px desktop / ±240px mobile), photo swaps every 0.35s without transition */}
          <div
            ref={photoFrameRef}
            style={{ opacity: isFinalHero ? 1 : 0 }}
            className="relative z-20 w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] rounded-none bg-[#201d1c] overflow-hidden shadow-2xl border border-zinc-900/10 dark:border-white/15"
          >
            <img
              src={activePhotoSrc}
              alt="Steward Jason Liuwindra"
              width={340}
              height={340}
              loading="eager"
              decoding="sync"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover object-center grayscale select-none ${
                isIllustratedFrame
                  ? 'brightness-[0.58] contrast-125'
                  : 'contrast-115'
              }`}
            />
            {/* Measured dark scrim so white clipped marquee layer remains crisp across every 0.35s photo frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/20"
            />

            {/* Layer 2: Pure white marquee text clipped strictly inside exact photo bounds */}
            {isFinalHero && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 overflow-hidden z-30"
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
