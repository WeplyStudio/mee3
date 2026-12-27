import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Language } from '../types';
import { uiSfx } from '../utils/audio';

interface CursorTrailCtaSectionProps {
  lang: Language;
  onGetInTouch: () => void;
}

type CardKind = 'banner' | 'login' | 'chart' | 'photo' | 'pricing' | 'widget';

interface CardTemplate {
  kind: CardKind;
  width: number;
  height: number;
}

const CARD_TEMPLATES: CardTemplate[] = [
  { kind: 'banner', width: 176, height: 92 },   // landscape (blue)
  { kind: 'login', width: 96, height: 148 },    // portrait (purple)
  { kind: 'chart', width: 120, height: 118 },   // square (orange)
  { kind: 'photo', width: 110, height: 138 },   // portrait (green)
  { kind: 'pricing', width: 184, height: 112 }, // landscape (yellow)
  { kind: 'widget', width: 116, height: 116 },  // square (teal/cyan)
];

const MAX_ITEMS = 20;
const SPAWN_DISTANCE_PX = 120;
const MOBILE_SPAWN_INTERVAL_MS = 700;
const ITEM_TTL_MS = 2000;
const EXIT_ANIM_MS = 260;

const COPY: Record<Language, { title: string; subtitle: string; cta: string }> = {
  en: {
    title: "let's build something meaningful.",
    subtitle: "my door is open. if you have a good idea or a problem to solve, let's talk.",
    cta: 'get in touch',
  },
  id: {
    title: 'ayo bangun sesuatu yang bermakna.',
    subtitle: 'pintu selalu terbuka. kalau ada ide seru atau masalah yang mau dipecahkan, yuk ngobrol.',
    cta: 'get in touch',
  },
  de: {
    title: 'lass uns etwas sinnvolles bauen.',
    subtitle: 'meine tür steht offen. wenn du eine gute idee oder ein problem hast, lass uns reden.',
    cta: 'get in touch',
  },
  ja: {
    title: '意味のあるものを、一緒につくろう。',
    subtitle: 'いつでも歓迎します。良いアイデアや解決したい課題があれば、気軽に話しましょう。',
    cta: 'get in touch',
  },
};

interface TrailItem {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: CardKind;
  rotation: number;
  entered: boolean;
  designed: boolean;
  exiting: boolean;
}

const MiniMockup: React.FC<{ kind: CardKind }> = ({ kind }) => {
  switch (kind) {
    case 'banner':
      return (
        <div className="w-full h-full rounded-xl bg-blue-600 p-3.5 flex flex-col justify-between shadow-lg border border-blue-400/40 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white/90" />
              <span className="w-10 h-1.5 rounded-full bg-white/50" />
            </div>
            <span className="w-6 h-1.5 rounded-full bg-blue-300/70" />
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="space-y-1.5 flex-1">
              <div className="w-full h-2.5 rounded-sm bg-white" />
              <div className="w-3/4 h-2 rounded-sm bg-blue-200/80" />
            </div>
            <div className="w-9 h-9 rounded-full bg-sky-300 shrink-0 flex items-center justify-center">
              <div className="w-3.5 h-3.5 rounded-full bg-blue-700" />
            </div>
          </div>
        </div>
      );

    case 'login':
      return (
        <div className="w-full h-full rounded-2xl bg-violet-100 p-2.5 flex flex-col justify-between shadow-lg border border-violet-300/70 overflow-hidden">
          <div className="w-8 h-1 rounded-full bg-violet-400/70 mx-auto" />
          <div className="flex flex-col items-center gap-1.5 my-1">
            <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-white" />
            </div>
            <div className="w-10 h-1.5 rounded-full bg-violet-900/30" />
          </div>
          <div className="space-y-1.5">
            <div className="w-full h-4 rounded-md bg-white border border-violet-200" />
            <div className="w-full h-4 rounded-md bg-white border border-violet-200" />
          </div>
          <div className="w-full h-5 rounded-md bg-violet-600 flex items-center justify-center">
            <div className="w-8 h-1.5 rounded-full bg-white/95" />
          </div>
        </div>
      );

    case 'chart':
      return (
        <div className="w-full h-full rounded-xl bg-amber-100 p-3 flex flex-col justify-between shadow-lg border border-orange-300/70 overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="w-10 h-2 rounded-sm bg-orange-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
          </div>
          <div className="flex items-end justify-between gap-1.5 h-16 pt-2">
            <div className="flex-1 h-[42%] rounded-t-sm bg-orange-300" />
            <div className="flex-1 h-[76%] rounded-t-sm bg-orange-500" />
            <div className="flex-1 h-[58%] rounded-t-sm bg-amber-400" />
            <div className="flex-1 h-[96%] rounded-t-sm bg-orange-600" />
            <div className="flex-1 h-[66%] rounded-t-sm bg-orange-400" />
          </div>
          <div className="w-full h-px bg-orange-300/80" />
        </div>
      );

    case 'photo':
      return (
        <div className="w-full h-full rounded-xl bg-emerald-200 p-2.5 flex flex-col justify-between shadow-lg border border-emerald-400/50 overflow-hidden">
          <div className="relative w-full flex-1 rounded-lg bg-emerald-950 overflow-hidden mb-2">
            <svg viewBox="0 0 100 80" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
              <rect width="100" height="80" fill="#14532d" />
              <circle cx="72" cy="24" r="10" fill="#facc15" />
              <path d="M0 62 Q28 32 54 58 T100 46 L100 80 L0 80 Z" fill="#22c55e" />
              <path d="M0 70 Q40 48 100 66 L100 80 L0 80 Z" fill="#16a34a" />
            </svg>
          </div>
          <div className="space-y-1.5">
            <div className="w-4/5 h-2 rounded-sm bg-emerald-950/80" />
            <div className="w-1/2 h-1.5 rounded-sm bg-emerald-800/45" />
          </div>
        </div>
      );

    case 'pricing':
      return (
        <div className="w-full h-full rounded-xl bg-yellow-300 p-3.5 flex flex-col justify-between shadow-lg border border-yellow-200/80 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-3.5 rounded-xs bg-amber-950/80" />
              <div className="w-12 h-2 rounded-sm bg-amber-950/40" />
            </div>
            <div className="w-5 h-5 rounded-full bg-amber-950/15 flex items-center justify-center">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="w-2/5 h-3.5 rounded-sm bg-amber-950" />
            <div className="w-3/4 h-1.5 rounded-sm bg-amber-950/40" />
          </div>
          <div className="flex items-center justify-between">
            <div className="w-14 h-4.5 rounded-md bg-rose-500" />
            <div className="w-8 h-1.5 rounded-sm bg-amber-950/45" />
          </div>
        </div>
      );

    case 'widget':
    default:
      return (
        <div className="w-full h-full rounded-xl bg-cyan-400 p-3 flex flex-col justify-between shadow-lg border border-cyan-200/70 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="w-8 h-2 rounded-sm bg-slate-950/75" />
            <div className="w-9 h-4.5 rounded-full bg-slate-950 p-0.5 flex justify-end items-center">
              <div className="w-3.5 h-3.5 rounded-full bg-white" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="w-full h-2.5 rounded-full bg-slate-950/20 overflow-hidden">
              <div className="w-2/3 h-full rounded-full bg-slate-950" />
            </div>
            <div className="flex gap-1.5">
              <div className="flex-1 h-6 rounded-md bg-white/85" />
              <div className="w-7 h-6 rounded-md bg-slate-950" />
            </div>
          </div>
        </div>
      );
  }
};

export const CursorTrailCtaSection: React.FC<CursorTrailCtaSectionProps> = ({
  lang,
  onGetInTouch,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const centerSafeRef = useRef<HTMLDivElement>(null);
  const jasonCursorRef = useRef<HTMLDivElement>(null);

  const [items, setItems] = useState<TrailItem[]>([]);
  const itemsRef = useRef<TrailItem[]>([]);
  itemsRef.current = items;

  const idCounterRef = useRef(0);
  const lastSpawnRef = useRef<{ x: number; y: number } | null>(null);
  const templateIndexRef = useRef(0);
  const isVisibleRef = useRef(false);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showJasonCursor, setShowJasonCursor] = useState(false);

  // Timers tracked per item ID for clean teardown
  const timersRef = useRef<Map<number, number[]>>(new Map());
  const cursorPosRef = useRef({ x: 0, y: 0, initialized: false });
  const targetIdRef = useRef<number | null>(null);
  const dwellUntilRef = useRef<number>(0);

  const copy = COPY[lang] || COPY.en;

  const clearItemTimers = useCallback((id: number) => {
    const arr = timersRef.current.get(id);
    if (arr) {
      arr.forEach((t) => window.clearTimeout(t));
      timersRef.current.delete(id);
    }
  }, []);

  const scheduleExit = useCallback(
    (id: number, delayMs: number) => {
      clearItemTimers(id);
      const shrinkTimer = window.setTimeout(() => {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, exiting: true } : item))
        );
        const removeTimer = window.setTimeout(() => {
          setItems((prev) => prev.filter((item) => item.id !== id));
          clearItemTimers(id);
        }, EXIT_ANIM_MS);
        timersRef.current.set(id, [removeTimer]);
      }, delayMs);
      timersRef.current.set(id, [shrinkTimer]);
    },
    [clearItemTimers]
  );

  const spawnItemAt = useCallback(
    (x: number, y: number) => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();

      const tplIdx = templateIndexRef.current % CARD_TEMPLATES.length;
      templateIndexRef.current += 1;
      const tpl = CARD_TEMPLATES[tplIdx];

      const halfW = tpl.width / 2;
      const halfH = tpl.height / 2;
      const clampedX = Math.max(halfW + 16, Math.min(rect.width - halfW - 16, x));
      const clampedY = Math.max(halfH + 16, Math.min(rect.height - halfH - 16, y));
      const rotation = (Math.random() - 0.5) * 8; // subtle -4° to +4° drift

      const id = ++idCounterRef.current;
      const nextItem: TrailItem = {
        id,
        x: clampedX,
        y: clampedY,
        width: tpl.width,
        height: tpl.height,
        kind: tpl.kind,
        rotation,
        entered: false,
        designed: false,
        exiting: false,
      };

      setItems((prev) => {
        const next = [...prev, nextItem];
        if (next.length > MAX_ITEMS) {
          const overflow = next.length - MAX_ITEMS;
          const dropped = next.slice(0, overflow);
          dropped.forEach((d) => clearItemTimers(d.id));
          return next.slice(overflow);
        }
        return next;
      });

      // Trigger scale 0 -> 1 on next frame
      requestAnimationFrame(() => {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, entered: true } : item))
        );
      });

      // Schedule removal ~2s after appearing (resets when designed!)
      scheduleExit(id, ITEM_TTL_MS);

      // Initialize the "jason" cursor near the first spawn
      if (!cursorPosRef.current.initialized) {
        cursorPosRef.current = {
          x: clampedX + 40,
          y: clampedY + 36,
          initialized: true,
        };
        setShowJasonCursor(true);
      }
    },
    [clearItemTimers, scheduleExit]
  );

  // Detect prefers-reduced-motion & coarse pointer (touch devices)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchMq = window.matchMedia('(hover: none), (pointer: coarse)');

    const sync = () => {
      setReducedMotion(motionMq.matches);
      setIsTouchDevice(touchMq.matches);
    };
    sync();

    motionMq.addEventListener?.('change', sync);
    touchMq.addEventListener?.('change', sync);
    return () => {
      motionMq.removeEventListener?.('change', sync);
      touchMq.removeEventListener?.('change', sync);
    };
  }, []);

  // Track visibility via IntersectionObserver so effects pause when offscreen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        isVisibleRef.current = visible;
        setIsVisible(visible);
      },
      { threshold: 0.1 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Clear all timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((arr) => arr.forEach((t) => window.clearTimeout(t)));
      timersRef.current.clear();
    };
  }, []);

  // Second cursor ("jason") rAF lerp loop — only runs while section is visible & motion allowed
  useEffect(() => {
    if (!isVisible || reducedMotion) return;

    let rafId = 0;

    const tick = (now: number) => {
      const cursorEl = jasonCursorRef.current;
      const list = itemsRef.current;

      // Find the oldest un-designed, non-exiting gray placeholder
      let target: TrailItem | undefined;
      if (targetIdRef.current !== null) {
        target = list.find(
          (item) => item.id === targetIdRef.current && !item.designed && !item.exiting
        );
      }
      if (!target) {
        target = list.find((item) => !item.designed && !item.exiting);
        targetIdRef.current = target ? target.id : null;
      }

      if (target && now >= dwellUntilRef.current) {
        // Aim at top-left quadrant of the box so the circle reveal feels triggered directly by Jason's cursor
        const tx = target.x - target.width * 0.3;
        const ty = target.y - target.height * 0.3;

        const pos = cursorPosRef.current;
        if (!pos.initialized) {
          pos.x = tx;
          pos.y = ty;
          pos.initialized = true;
        }

        const lerpFactor = 0.13;
        pos.x += (tx - pos.x) * lerpFactor;
        pos.y += (ty - pos.y) * lerpFactor;

        if (cursorEl) {
          cursorEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
        }

        const dist = Math.hypot(tx - pos.x, ty - pos.y);
        if (dist < 10) {
          const hitId = target.id;
          targetIdRef.current = null;
          dwellUntilRef.current = now + 90;

          setItems((prev) =>
            prev.map((item) => (item.id === hitId ? { ...item, designed: true } : item))
          );

          // Reset TTL so the newly designed card stays visible for ~2s
          scheduleExit(hitId, ITEM_TTL_MS);
        }
      } else if (cursorEl && cursorPosRef.current.initialized) {
        cursorEl.style.transform = `translate3d(${cursorPosRef.current.x.toFixed(1)}px, ${cursorPosRef.current.y.toFixed(1)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, reducedMotion, scheduleExit]);

  // Mobile / touch auto-spawner every 700ms avoiding the center CTA safe zone
  useEffect(() => {
    if (!isTouchDevice || !isVisible || reducedMotion) return;

    const timer = window.setInterval(() => {
      const section = sectionRef.current;
      const safe = centerSafeRef.current;
      if (!section) return;

      const sRect = section.getBoundingClientRect();
      const safeRect = safe?.getBoundingClientRect();
      const padX = safeRect ? safeRect.left - sRect.left - 56 : sRect.width * 0.15;
      const safeRight = safeRect ? safeRect.right - sRect.left + 56 : sRect.width * 0.85;
      const safeTop = safeRect ? safeRect.top - sRect.top - 64 : sRect.height * 0.3;
      const safeBottom = safeRect ? safeRect.bottom - sRect.top + 64 : sRect.height * 0.7;

      // Try up to 12 times to pick a spot outside the center text/button area
      let rx = sRect.width * 0.5;
      let ry = sRect.height * 0.18;
      for (let i = 0; i < 12; i++) {
        const cx = 64 + Math.random() * Math.max(40, sRect.width - 128);
        const cy = 72 + Math.random() * Math.max(40, sRect.height - 144);
        const inSafeX = cx > padX && cx < safeRight;
        const inSafeY = cy > safeTop && cy < safeBottom;
        if (!(inSafeX && inSafeY)) {
          rx = cx;
          ry = cy;
          break;
        }
      }

      spawnItemAt(rx, ry);
    }, MOBILE_SPAWN_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isTouchDevice, isVisible, reducedMotion, spawnItemAt]);

  // Desktop mouse trail listener relative to the section
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (reducedMotion || isTouchDevice || !isVisibleRef.current) return;
      const section = sectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (!lastSpawnRef.current) {
        lastSpawnRef.current = { x, y };
        spawnItemAt(x, y);
        return;
      }

      const dist = Math.hypot(x - lastSpawnRef.current.x, y - lastSpawnRef.current.y);
      if (dist >= SPAWN_DISTANCE_PX) {
        lastSpawnRef.current = { x, y };
        spawnItemAt(x, y);
      }
    },
    [reducedMotion, isTouchDevice, spawnItemAt]
  );

  const handleMouseLeave = useCallback(() => {
    lastSpawnRef.current = null;
  }, []);

  return (
    <section
      ref={sectionRef}
      id="cta-trail"
      data-gsap-custom="true"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative h-screen min-h-[600px] w-full overflow-hidden bg-white dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex items-center justify-center select-none transition-colors duration-200"
    >
      {/* Subtle top hairline separating from light/dark canvas above */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-zinc-200/80 dark:bg-zinc-800/80"
      />

      {/* Interactive Cursor-Trail Effect Layer (strictly pointer-events-none) */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        >
          {items.map((item) => {
            const scale = item.exiting ? 0 : item.entered ? 1 : 0;
            const transitionMs = item.exiting ? EXIT_ANIM_MS : 250;
            const transitionEase = item.exiting
              ? 'cubic-bezier(0.4, 0, 1, 1)'
              : 'cubic-bezier(0.16, 1, 0.3, 1)';

            return (
              <div
                key={item.id}
                style={{
                  position: 'absolute',
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  height: item.height,
                  transform: `translate(-50%, -50%) scale(${scale}) rotate(${item.rotation}deg)`,
                  transition: `transform ${transitionMs}ms ${transitionEase}, opacity ${transitionMs}ms ease-out`,
                  opacity: item.exiting ? 0 : 1,
                  transformOrigin: 'center center',
                  willChange: 'transform, opacity',
                }}
              >
                {/* Gray Wireframe Placeholder */}
                <div className="w-full h-full rounded-xl bg-zinc-200/90 dark:bg-zinc-800/90 border border-zinc-300/80 dark:border-zinc-700/70 shadow-sm transition-colors duration-200" />

                {/* Bright UI Card Revealed via Expanding Circle Clip-Path from Top-Left */}
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: item.designed
                      ? 'circle(150% at 0% 0%)'
                      : 'circle(0% at 0% 0%)',
                    transition: 'clip-path 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                    willChange: 'clip-path',
                  }}
                >
                  <MiniMockup kind={item.kind} />
                </div>
              </div>
            );
          })}

          {/* Second Red Cursor ("jason") driven by rAF + lerp using transform only */}
          <div
            ref={jasonCursorRef}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              opacity: showJasonCursor ? 1 : 0,
              transition: 'opacity 220ms ease-out',
              willChange: 'transform',
              zIndex: 30,
            }}
            className="flex flex-col items-start"
          >
            {/* Red Arrow Pointer */}
            <svg
              width="16"
              height="18"
              viewBox="0 0 16 18"
              fill="none"
              className="drop-shadow-md -ml-0.5 -mt-0.5"
            >
              <path
                d="M1 1L14 7.5L7.5 9.5L5.5 16L1 1Z"
                fill="#ef4444"
                stroke="#ffffff"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
            {/* Label Tag */}
            <span className="ml-3 -mt-1 inline-block rounded-md bg-[#ef4444] px-2 py-0.5 text-[11px] font-mono-code font-medium leading-tight tracking-tight text-white shadow-md whitespace-nowrap">
              jason
            </span>
          </div>
        </div>
      )}

      {/* Center CTA Content — Always Above Effect Layer & Always Clickable */}
      <div
        ref={centerSafeRef}
        className="pointer-events-none relative z-20 mx-auto max-w-md px-6 text-center space-y-5"
      >
        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white leading-tight [text-wrap:balance]">
            {copy.title}
          </h2>
          <p className="text-sm sm:text-[15px] text-zinc-500 dark:text-zinc-400 leading-relaxed font-normal max-w-sm mx-auto">
            {copy.subtitle}
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => {
              uiSfx.playClick();
              onGetInTouch();
            }}
            className="pointer-events-auto inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-zinc-100 hover:bg-zinc-900 dark:bg-zinc-900 dark:hover:bg-zinc-100 text-zinc-900 hover:text-white dark:text-zinc-100 dark:hover:text-zinc-950 border border-zinc-300 hover:border-zinc-900 dark:border-zinc-700 dark:hover:border-zinc-100 text-sm font-medium tracking-tight transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090b]"
          >
            <span>{copy.cta}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
