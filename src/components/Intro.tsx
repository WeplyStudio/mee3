import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types';

export interface IntroProps {
  lang?: Language;
  photoSrc?: string;
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  onOpenContact: () => void;
  onExploreProjects: () => void;
  heroVisualRef?: React.RefObject<HTMLDivElement | null>;
}

interface Particle {
  // Normalized drift seed (0..1) so resizing preserves field smoothly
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
  // Shatter burst offsets (3.3s -> 4.0s)
  burstX: number;
  burstY: number;
  // 20x20 grid target (3.3s -> 5.5s)
  gx: number;
  gy: number;
  gCol: number;
  gRow: number;
  isGridPrimary: boolean;
  // Halftone pixel color from portrait photo
  r: number;
  g: number;
  b: number;
}

const INTRO_TAGLINES: Record<Language, string> = {
  en: 'design engineer — minimal systems, deliberate craft.',
  id: 'design engineer — sistem minimal, eksekusi presisi.',
  de: 'design engineer — reduzierte systeme, präzises handwerk.',
  ja: 'design engineer — ミニマルな構造と緻密な実装。',
};

const INTRO_CORNER_LABELS: Record<Language, { contact: string; sound: string; works: string; skip: string }> = {
  en: { contact: 'contact', sound: 'sound', works: 'works', skip: 'click anywhere to skip' },
  id: { contact: 'contact', sound: 'sound', works: 'works', skip: 'klik di mana saja untuk lewati' },
  de: { contact: 'contact', sound: 'sound', works: 'works', skip: 'klicken zum überspringen' },
  ja: { contact: 'contact', sound: 'sound', works: 'works', skip: 'クリックでスキップ' },
};

const MARQUEE_TEXT = 'design • philosophy • minimalism • perfectionism • ';
const GRID_DIM = 20;
const GRID_TOTAL = GRID_DIM * GRID_DIM;
const SAMPLE_STEP = 6;
const INTRO_END_SEC = 5.5;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

function formatRealtimeClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Hand-crafted crisp pixel-art stickers (kacamata, topi, kuping) cycled every 0.35s without transition
 */
const PixelSticker: React.FC<{ variant: 0 | 1 | 2 }> = ({ variant }) => {
  if (variant === 0) {
    // 0: Kacamata (Pixel Sunglasses centered cleanly over eye level)
    return (
      <svg
        viewBox="0 0 32 10"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[30%] w-[48%] h-auto select-none drop-shadow-[0_2px_0_rgba(0,0,0,0.28)]"
      >
        {/* Bridge & arms */}
        <rect x="0" y="2" width="3" height="2" fill="#111111" />
        <rect x="29" y="2" width="3" height="2" fill="#111111" />
        <rect x="13" y="2" width="6" height="2" fill="#111111" />
        {/* Left lens */}
        <rect x="3" y="1" width="10" height="8" fill="#111111" />
        <rect x="4" y="2" width="8" height="6" fill="#09090b" />
        <rect x="5" y="3" width="2" height="1" fill="#ffffff" />
        <rect x="5" y="4" width="1" height="1" fill="#ffffff" />
        {/* Right lens */}
        <rect x="19" y="1" width="10" height="8" fill="#111111" />
        <rect x="20" y="2" width="8" height="6" fill="#09090b" />
        <rect x="21" y="3" width="2" height="1" fill="#ffffff" />
        <rect x="21" y="4" width="1" height="1" fill="#ffffff" />
      </svg>
    );
  }

  if (variant === 1) {
    // 1: Topi (Pixel Cap above brow)
    return (
      <svg
        viewBox="0 0 32 14"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[4%] w-[52%] h-auto select-none drop-shadow-[0_2px_0_rgba(0,0,0,0.25)]"
      >
        {/* Top button */}
        <rect x="14" y="0" width="4" height="1" fill="#111111" />
        {/* Crown */}
        <rect x="9" y="1" width="14" height="2" fill="#111111" />
        <rect x="7" y="3" width="18" height="3" fill="#111111" />
        <rect x="6" y="6" width="20" height="3" fill="#111111" />
        {/* White pixel crown patch */}
        <rect x="13" y="4" width="6" height="3" fill="#ffffff" />
        <rect x="14" y="5" width="4" height="1" fill="#111111" />
        {/* Visor / brim */}
        <rect x="4" y="9" width="24" height="2" fill="#1a1a1d" />
        <rect x="3" y="11" width="22" height="1" fill="#27272a" />
      </svg>
    );
  }

  // 2: Kuping (Pixel Ears peeking symmetrically near top crown)
  return (
    <svg
      viewBox="0 0 32 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[2%] w-[56%] h-auto select-none drop-shadow-[0_2px_0_rgba(0,0,0,0.2)]"
    >
      {/* Left ear */}
      <rect x="4" y="0" width="2" height="2" fill="#111111" />
      <rect x="3" y="2" width="4" height="2" fill="#111111" />
      <rect x="2" y="4" width="6" height="4" fill="#111111" />
      <rect x="1" y="8" width="8" height="3" fill="#111111" />
      <rect x="4" y="4" width="2" height="4" fill="#f4f4f5" />
      <rect x="3" y="6" width="4" height="3" fill="#e4e4e7" />
      {/* Right ear */}
      <rect x="26" y="0" width="2" height="2" fill="#111111" />
      <rect x="25" y="2" width="4" height="2" fill="#111111" />
      <rect x="24" y="4" width="6" height="4" fill="#111111" />
      <rect x="23" y="8" width="8" height="3" fill="#111111" />
      <rect x="26" y="4" width="2" height="4" fill="#f4f4f5" />
      <rect x="25" y="6" width="4" height="3" fill="#e4e4e7" />
    </svg>
  );
};

export const Intro: React.FC<IntroProps> = ({
  lang = 'en',
  photoSrc = '/profile-3.webp',
  isAudioPlaying,
  onToggleAudio,
  onOpenContact,
  onExploreProjects,
  heroVisualRef,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const photoPixelsRef = useRef<Array<[number, number, number]> | null>(null);

  // Mutable animation timeline refs (zero per-frame React state updates)
  const startTimeRef = useRef<number | null>(null);
  const skippedRef = useRef(false);

  // DOM refs for gooey corner droplets ("contact" left, "sound" right)
  const gooGroupRef = useRef<SVGGElement>(null);
  const gooLeftBlobRef = useRef<SVGCircleElement>(null);
  const gooRightBlobRef = useRef<SVGCircleElement>(null);
  const gooLeftNeckRef = useRef<SVGLineElement>(null);
  const gooRightNeckRef = useRef<SVGLineElement>(null);
  const contactBtnRef = useRef<HTMLButtonElement>(null);
  const soundBtnRef = useRef<HTMLButtonElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const skipHintRef = useRef<HTMLDivElement>(null);
  const photoRevealRef = useRef<HTMLDivElement>(null);

  const [isFinalHero, setIsFinalHero] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isGooActive, setIsGooActive] = useState(false);
  const [stickerIdx, setStickerIdx] = useState<0 | 1 | 2>(0);
  const [clockText, setClockText] = useState('');

  const labels = INTRO_CORNER_LABELS[lang] || INTRO_CORNER_LABELS.en;
  const tagline = INTRO_TAGLINES[lang] || INTRO_TAGLINES.en;

  // Populate realtime clock only after mount to guarantee zero hydration mismatch
  useEffect(() => {
    setClockText(formatRealtimeClock());
    const id = window.setInterval(() => {
      setClockText(formatRealtimeClock());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Track prefers-reduced-motion; jump immediately to Final Hero if enabled
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        skippedRef.current = true;
        setIsFinalHero(true);
        setIsGooActive(false);
      }
    };
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Cycle custom pixel-art stickers every 0.35s without transitions in Final Hero
  useEffect(() => {
    if (!isFinalHero || reducedMotion) return;
    const id = window.setInterval(() => {
      setStickerIdx((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 350);
    return () => window.clearInterval(id);
  }, [isFinalHero, reducedMotion]);

  // Pre-sample 20x20 halftone pixel colors from portrait photo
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

        // Center-crop square cover draw into 20x20
        const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = ((img.naturalWidth || img.width) - side) / 2;
        const sy = ((img.naturalHeight || img.height) - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, GRID_DIM, GRID_DIM);

        const data = ctx.getImageData(0, 0, GRID_DIM, GRID_DIM).data;
        const sampled: Array<[number, number, number]> = [];
        for (let i = 0; i < GRID_TOTAL; i++) {
          const idx = i * 4;
          // Subtle high-contrast monochrome portrait tone matching hero photo styling
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
          const boosted = Math.max(12, Math.min(242, Math.round((lum - 128) * 1.15 + 128)));
          sampled.push([boosted, boosted, boosted]);
        }
        photoPixelsRef.current = sampled;

        // Sync existing particles if already initialized
        const list = particlesRef.current;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const cellIdx = p.gRow * GRID_DIM + p.gCol;
          const col = sampled[cellIdx];
          if (col) {
            p.r = col[0];
            p.g = col[1];
            p.b = col[2];
          }
        }
      } catch {
        // Fallback portrait tonal range if cross-origin canvas read is blocked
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
    setIsGooActive(false);
    setIsFinalHero(true);
  }, [isFinalHero]);

  // Main time-based 2D canvas animation engine (Strict Mode safe, DPR aware)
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
    let gooShowing = false;
    let finalTriggered = skippedRef.current || reducedMotion;

    const buildParticles = (w: number, h: number) => {
      const isMobile = w < 640;
      const count = isMobile ? 400 : 900;
      const photoSize = isMobile ? 240 : 340;
      currentPhotoSize = photoSize;
      const cx = w / 2;
      const cy = h / 2 + (isMobile ? 24 : 6);

      // 1) Sample "[jayss]" coordinates from offscreen canvas every 6px after fonts are ready
      const textCanvas = document.createElement('canvas');
      const offW = Math.max(260, Math.min(w - 32, 720));
      const offH = isMobile ? 140 : 210;
      textCanvas.width = offW;
      textCanvas.height = offH;
      const tCtx = textCanvas.getContext('2d');
      const textTargets: Array<{ x: number; y: number }> = [];

      if (tCtx) {
        const fontSize = isMobile
          ? Math.max(54, Math.min(78, Math.floor(w * 0.18)))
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
          textTargets.push({ x: cx + Math.cos(angle) * 60, y: cy + Math.sin(angle) * 28 });
        }
      }

      let minTx = Infinity;
      let maxTx = -Infinity;
      for (let i = 0; i < textTargets.length; i++) {
        if (textTargets[i].x < minTx) minTx = textTargets[i].x;
        if (textTargets[i].x > maxTx) maxTx = textTargets[i].x;
      }
      const spanTx = Math.max(1, maxTx - minTx);

      // 2) Build 20x20 grid targets matching photoSize square
      const cellSize = photoSize / GRID_DIM;
      const gridLeft = cx - photoSize / 2;
      const gridTop = cy - photoSize / 2;

      const prev = particlesRef.current;
      const next: Particle[] = new Array(count);
      const sampledPixels = photoPixelsRef.current;

      for (let i = 0; i < count; i++) {
        const old = prev[i];
        const seedX = old ? old.seedX : Math.random();
        const seedY = old ? old.seedY : Math.random();

        const tTarget = textTargets[i % textTargets.length];
        const jitterX = i >= textTargets.length ? (Math.random() - 0.5) * 1.8 : 0;
        const jitterY = i >= textTargets.length ? (Math.random() - 0.5) * 1.8 : 0;
        const tx = tTarget.x + jitterX;
        const ty = tTarget.y + jitterY;
        const textDelay = ((tx - minTx) / spanTx) * 0.42;

        const gridIndex = i % GRID_TOTAL;
        const gRow = Math.floor(gridIndex / GRID_DIM);
        const gCol = gridIndex % GRID_DIM;
        const gx = gridLeft + (gCol + 0.5) * cellSize;
        const gy = gridTop + (gRow + 0.5) * cellSize;

        // Deterministic radial wave burst outward from center for 3.3s -> 4.0s shatter
        const dx = tx - cx;
        const dy = ty - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const burstMag = 55 + ((i * 37) % 110);
        const burstX = (dx / dist) * burstMag + Math.sin(i * 1.7) * 38;
        const burstY = (dy / dist) * burstMag - 18 + Math.cos(i * 2.1) * 38;

        const pxFallback = Math.round(60 + ((gCol + gRow) / (GRID_DIM * 2)) * 130);
        const colRgb = sampledPixels?.[gridIndex];

        const initX = seedX * w;
        const initY = seedY * h;

        next[i] = {
          seedX,
          seedY,
          x: initX,
          y: initY,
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
      buildParticles(stageW, stageH);
    };

    const updateCornerButtons = (t: number) => {
      const isMobile = stageW < 640;
      const gooWindow = !skippedRef.current && t >= 1.55 && t <= 2.75;
      if (gooWindow !== gooShowing) {
        gooShowing = gooWindow;
        setIsGooActive(gooWindow);
      }

      // Compute goo progress 0 -> 1 during 1.6s -> 2.6s (immediately 1 after 2.6s or skip)
      const gooP = skippedRef.current || reducedMotion
        ? 1
        : clamp01((t - 1.6) / 1.0);
      const easedGoo = easeOutQuart(gooP);

      const centerX = stageW / 2;
      const startY = isMobile ? 33 : 39;
      const endLeftX = isMobile ? 48 : 66;
      const endRightX = stageW - (isMobile ? 48 : 66);
      const endY = isMobile ? 79 : 39;

      const curLeftX = lerp(centerX - 30, endLeftX, easedGoo);
      const curRightX = lerp(centerX + 30, endRightX, easedGoo);
      const curY = lerp(startY, endY, easedGoo);

      // Update SVG gooey blobs during separation (1.55s..2.75s)
      if (gooLeftBlobRef.current && gooRightBlobRef.current && gooLeftNeckRef.current && gooRightNeckRef.current) {
        const blobR = gooP <= 0.01 ? 0 : lerp(18, 16, easedGoo);
        gooLeftBlobRef.current.setAttribute('cx', curLeftX.toFixed(1));
        gooLeftBlobRef.current.setAttribute('cy', curY.toFixed(1));
        gooLeftBlobRef.current.setAttribute('r', blobR.toFixed(1));

        gooRightBlobRef.current.setAttribute('cx', curRightX.toFixed(1));
        gooRightBlobRef.current.setAttribute('cy', curY.toFixed(1));
        gooRightBlobRef.current.setAttribute('r', blobR.toFixed(1));

        // Neck stays connected briefly while gooP < 0.42 then snaps
        const neckAlpha = gooP > 0 && gooP < 0.44 ? (1 - gooP / 0.44) : 0;
        const neckStroke = (neckAlpha * 14).toFixed(1);
        gooLeftNeckRef.current.setAttribute('x1', String(centerX - 42));
        gooLeftNeckRef.current.setAttribute('y1', String(startY));
        gooLeftNeckRef.current.setAttribute('x2', curLeftX.toFixed(1));
        gooLeftNeckRef.current.setAttribute('y2', curY.toFixed(1));
        gooLeftNeckRef.current.setAttribute('stroke-width', neckStroke);

        gooRightNeckRef.current.setAttribute('x1', String(centerX + 42));
        gooRightNeckRef.current.setAttribute('y1', String(startY));
        gooRightNeckRef.current.setAttribute('x2', curRightX.toFixed(1));
        gooRightNeckRef.current.setAttribute('y2', curY.toFixed(1));
        gooRightNeckRef.current.setAttribute('stroke-width', neckStroke);
      }

      // Position actual accessible buttons symmetrically with zero filter blur
      const btnOpacity = gooP < 0.1 ? 0 : clamp01((gooP - 0.1) / 0.55);
      const scale = lerp(0.65, 1, easedGoo);
      if (contactBtnRef.current) {
        const dx = curLeftX - endLeftX;
        const dy = curY - endY;
        contactBtnRef.current.style.opacity = btnOpacity.toFixed(3);
        contactBtnRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        contactBtnRef.current.style.pointerEvents = btnOpacity > 0.7 ? 'auto' : 'none';
      }
      if (soundBtnRef.current) {
        const dx = curRightX - endRightX;
        const dy = curY - endY;
        soundBtnRef.current.style.opacity = btnOpacity.toFixed(3);
        soundBtnRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        soundBtnRef.current.style.pointerEvents = btnOpacity > 0.7 ? 'auto' : 'none';
      }

      // Tagline fades in at 2.6s -> 3.3s and stays visible into Final Hero
      if (taglineRef.current) {
        const tagAlpha =
          skippedRef.current || reducedMotion ? 1 : clamp01((t - 2.6) / 0.55);
        taglineRef.current.style.opacity = tagAlpha.toFixed(3);
      }

      // Skip hint subtle prompt during 0.7s -> 5.3s
      if (skipHintRef.current) {
        const hintAlpha =
          skippedRef.current || reducedMotion || t >= 5.3
            ? 0
            : t < 0.7
            ? 0
            : Math.min(1, (t - 0.7) / 0.5) * 0.75;
        skipHintRef.current.style.opacity = hintAlpha.toFixed(3);
      }

      // Crossfade crisp portrait DOM element at tail end of halftone (5.28s -> 5.5s)
      if (photoRevealRef.current) {
        const photoAlpha =
          skippedRef.current || reducedMotion ? 1 : clamp01((t - 5.26) / 0.24);
        photoRevealRef.current.style.opacity = photoAlpha.toFixed(3);
      }
    };

    const drawFrame = (now: number) => {
      if (cancelled) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = now;
      }

      const elapsedSec = skippedRef.current || reducedMotion
        ? INTRO_END_SEC + 0.1
        : Math.max(0, (now - startTimeRef.current) / 1000);

      updateCornerButtons(elapsedSec);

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
              // 0.6 - 1.6: Particles fade in & drift slowly
              const fade = clamp01((elapsedSec - 0.6) / 0.85);
              const dtDrift = elapsedSec - 0.6;
              renderX = ((p.seedX * stageW + p.vx * dtDrift) % stageW + stageW) % stageW;
              renderY = ((p.seedY * stageH + p.vy * dtDrift) % stageH + stageH) % stageH;
              p.x = renderX;
              p.y = renderY;
              renderAlpha = fade * p.baseAlpha;
              colorStr = `rgba(${dotRgb}, ${renderAlpha.toFixed(3)})`;
            } else if (elapsedSec < 2.6) {
              // 1.6 - 2.6: Staggered left-to-right easeInOut fly to "[jayss]"
              const localP = clamp01((elapsedSec - (1.6 + p.textDelay)) / 0.58);
              const eased = easeInOutCubic(localP);
              const startX = ((p.seedX * stageW + p.vx * 1.0) % stageW + stageW) % stageW;
              const startY = ((p.seedY * stageH + p.vy * 1.0) % stageH + stageH) % stageH;
              renderX = lerp(startX, p.tx, eased);
              renderY = lerp(startY, p.ty, eased);
              renderR = lerp(p.radius, 1.55, eased);
              renderAlpha = lerp(p.baseAlpha, 0.96, eased);
              colorStr = `rgba(${dotRgb}, ${renderAlpha.toFixed(3)})`;
            } else if (elapsedSec < 3.3) {
              // 2.6 - 3.3: "[jayss]" holds steady while tagline fades in
              renderX = p.tx;
              renderY = p.ty;
              renderR = 1.55;
              renderAlpha = 0.96;
              colorStr = `rgba(${dotRgb}, 0.96)`;
            } else if (elapsedSec < 4.0) {
              // 3.3 - 4.0: Wave shatter -> 20x20 grid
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
              // 4.0 - 5.0: 20x20 grid gently waves
              if (!p.isGridPrimary) continue;
              const wave = Math.sin((elapsedSec - 4.0) * 4.2 - (p.gCol * 0.32 + p.gRow * 0.32));
              renderX = p.gx + wave * 1.4;
              renderY = p.gy + Math.cos((elapsedSec - 4.0) * 3.8 + p.gCol * 0.28) * 1.8;
              renderR = 2.0 + wave * 0.55;
              colorStr = `rgba(${dotRgb}, 0.94)`;
            } else {
              // 5.0 - 5.5: Halftone circles grow and take portrait pixel RGB colors until forming photo
              if (!p.isGridPrimary) continue;
              const hp = easeInOutCubic(clamp01((elapsedSec - 5.0) / 0.5));
              const waveFade = (1 - hp) * Math.sin(elapsedSec * 4.0 - (p.gCol + p.gRow) * 0.3);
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
          setIsGooActive(false);
          setIsFinalHero(true);
        }
        return; // Stop rAF loop once Hero Akhir has arrived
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
          if (skippedRef.current || reducedMotion) {
            updateCornerButtons(INTRO_END_SEC + 0.1);
          }
        }
      }, 120);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(section);
    window.addEventListener('resize', handleResize, { passive: true });

    void init();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [reducedMotion]);

  // Also ensure corner buttons/photo stay locked cleanly once skipped/finalized
  useEffect(() => {
    if (!isFinalHero) return;
    if (contactBtnRef.current) {
      contactBtnRef.current.style.opacity = '1';
      contactBtnRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      contactBtnRef.current.style.pointerEvents = 'auto';
    }
    if (soundBtnRef.current) {
      soundBtnRef.current.style.opacity = '1';
      soundBtnRef.current.style.transform = 'translate3d(0, 0, 0) scale(1)';
      soundBtnRef.current.style.pointerEvents = 'auto';
    }
    if (taglineRef.current) {
      taglineRef.current.style.opacity = '1';
    }
    if (photoRevealRef.current) {
      photoRevealRef.current.style.opacity = '1';
    }
    if (skipHintRef.current) {
      skipHintRef.current.style.opacity = '0';
    }
  }, [isFinalHero]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      onClick={handleSkip}
      className={`relative w-full min-h-[100svh] bg-[#f6f6f6] dark:bg-[#09090b] text-[#111111] dark:text-[#f4f4f5] overflow-hidden flex flex-col items-center justify-center transition-colors duration-200 ${
        !isFinalHero ? 'cursor-pointer' : ''
      }`}
    >
      {/* Gooey SVG liquid bridge layer active strictly during 1.55s..2.75s corner droplet split */}
      {isGooActive && !isFinalHero && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 w-full h-[140px] z-30"
        >
          <defs>
            <filter id="intro-goo-filter">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
                result="goo"
              />
              <feBlend in="SourceGraphic" in2="goo" />
            </filter>
          </defs>
          <g
            ref={gooGroupRef}
            filter="url(#intro-goo-filter)"
            className="fill-[#0e0e0e] stroke-[#0e0e0e] dark:fill-zinc-100 dark:stroke-zinc-100"
            strokeLinecap="round"
          >
            {/* Hidden bridge synced under centered MorphingMenu pill */}
            <rect
              x="50%"
              y="14"
              width="140"
              height="34"
              rx="10"
              transform="translate(-70, 0)"
              className="sm:translate-y-[6px]"
            />
            <line ref={gooLeftNeckRef} x1="0" y1="0" x2="0" y2="0" strokeWidth="0" />
            <line ref={gooRightNeckRef} x1="0" y1="0" x2="0" y2="0" strokeWidth="0" />
            <circle ref={gooLeftBlobRef} cx="0" cy="0" r="0" />
            <circle ref={gooRightBlobRef} cx="0" cy="0" r="0" />
          </g>
        </svg>
      )}

      {/* Corner Liquid Buttons ("contact" top-left, "sound" top-right) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30">
        <button
          ref={contactBtnRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenContact();
          }}
          style={{ opacity: 0 }}
          className="absolute left-4 top-[62px] sm:left-8 sm:top-[20px] inline-flex items-center justify-center px-3.5 h-[34px] sm:h-[38px] rounded-[8px] bg-[#0e0e0e] dark:bg-zinc-100 text-white dark:text-zinc-950 text-[12px] tracking-tight lowercase hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(0,0,0,0.18)]"
        >
          {labels.contact}
        </button>

        <button
          ref={soundBtnRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleAudio();
          }}
          aria-pressed={isAudioPlaying}
          style={{ opacity: 0 }}
          className="absolute right-4 top-[62px] sm:right-8 sm:top-[20px] inline-flex items-center justify-center gap-2 px-3.5 h-[34px] sm:h-[38px] rounded-[8px] bg-[#0e0e0e] dark:bg-zinc-100 text-white dark:text-zinc-950 text-[12px] tracking-tight lowercase hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(0,0,0,0.18)]"
        >
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full ${
              isAudioPlaying ? 'bg-emerald-400 dark:bg-emerald-600' : 'bg-zinc-500'
            }`}
          />
          <span>{labels.sound}</span>
        </button>
      </div>

      {/* Full-stage 2D Particle Canvas (0.6s -> 5.5s) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full z-20 ${
          isFinalHero ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Center Stage (Hero Akhir & Shared Tagline / Photo Frame) */}
      <div
        ref={heroVisualRef}
        className="relative w-full flex flex-col items-center justify-center pt-20 sm:pt-14 pb-10 will-change-transform origin-center"
      >
        {/* Top Row Above Photo: Realtime Clock (left) & Small Works Link (right) */}
        <div
          className={`w-[240px] sm:w-[340px] flex items-center justify-between text-[12px] text-[#71717a] dark:text-zinc-400 mb-3 transition-opacity duration-300 ${
            isFinalHero ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <span className="tabular-nums min-h-[16px]" suppressHydrationWarning>
            {clockText}
          </span>
          <a
            href="#projects"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onExploreProjects();
            }}
            className="text-[#111111] dark:text-zinc-200 hover:underline underline-offset-4 lowercase transition-colors"
          >
            {labels.works} ↗
          </a>
        </div>

        {/* Center Square Stage + Two-Layer Synchronized Marquee */}
        <div className="relative w-full flex items-center justify-center">
          {/* Marquee Layer 1 (Black text OUTSIDE photo; sits behind z-20 portrait) */}
          {isFinalHero && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden z-10"
            >
              <div className="relative left-1/2 -translate-x-1/2 w-screen">
                <div
                  className={`${
                    reducedMotion ? 'flex justify-center' : 'animate-marquee-infinite'
                  } whitespace-nowrap text-[14vw] sm:text-[11vw] lg:text-[9.5vw] font-story-heavy tracking-[-0.04em] leading-none lowercase text-[#111111] dark:text-[#f4f4f5]`}
                >
                  <span>{MARQUEE_TEXT}{MARQUEE_TEXT}</span>
                  <span>{MARQUEE_TEXT}{MARQUEE_TEXT}</span>
                </div>
              </div>
            </div>
          )}

          {/* Square Photo Frame (±340px desktop / ±240px mobile) */}
          <div
            ref={photoRevealRef}
            style={{ opacity: isFinalHero ? 1 : 0 }}
            className="relative z-20 w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] bg-[#1a1a1c] overflow-hidden shadow-[0_24px_70px_-28px_rgba(0,0,0,0.45)] border border-black/10 dark:border-white/15"
          >
            <img
              src={photoSrc}
              alt="Steward Jason Liuwindra"
              width={340}
              height={340}
              loading="eager"
              decoding="sync"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center grayscale contrast-115 select-none"
            />
            {/* Measured subtle scrim so white marquee layer maintains crisp contrast over portrait highlights */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/20"
            />

            {/* Cycling Pixel-Art Stickers (kacamata, topi, kuping every 0.35s, zero transition) */}
            {isFinalHero && <PixelSticker variant={stickerIdx} />}

            {/* Marquee Layer 2 (Pure WHITE text clipped strictly to exact 240/340px photo box) */}
            {isFinalHero && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 overflow-hidden z-30"
              >
                <div className="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-screen">
                  <div
                    className={`${
                      reducedMotion ? 'flex justify-center' : 'animate-marquee-infinite'
                    } whitespace-nowrap text-[14vw] sm:text-[11vw] lg:text-[9.5vw] font-story-heavy tracking-[-0.04em] leading-none lowercase text-white`}
                  >
                    <span>{MARQUEE_TEXT}{MARQUEE_TEXT}</span>
                    <span>{MARQUEE_TEXT}{MARQUEE_TEXT}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Tagline (Fades in below "[jayss]" at 2.6s and anchors cleanly under photo) */}
        <p
          ref={taglineRef}
          style={{ opacity: isFinalHero ? 1 : 0 }}
          className="mt-5 px-4 text-center text-[12.5px] sm:text-[13px] text-[#71717a] dark:text-zinc-400 tracking-[-0.01em] lowercase max-w-[340px]"
        >
          {tagline}
        </p>
      </div>

      {/* Subtle Skip Prompt while canvas intro plays */}
      {!isFinalHero && (
        <div
          ref={skipHintRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-30 text-[11px] text-[#8a8d93] dark:text-zinc-500 lowercase tracking-wide whitespace-nowrap"
        >
          {labels.skip}
        </div>
      )}
    </section>
  );
};

export default Intro;
