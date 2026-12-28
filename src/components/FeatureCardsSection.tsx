import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { ScrollReveal } from './ScrollReveal';

interface FeatureCardsSectionProps {
  lang?: Language;
  className?: string;
}

export const FeatureCardsSection: React.FC<FeatureCardsSectionProps> = ({
  lang = 'en',
  className = '',
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardCanvasRef = useRef<HTMLElement>(null);
  const [outputCounter, setOutputCounter] = useState<string>('1–2 / 6');
  const [prevDisabled, setPrevDisabled] = useState<boolean>(true);
  const [nextDisabled, setNextDisabled] = useState<boolean>(false);

  // Setup carousel scroll tracking & buttons
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const cards = Array.from(row.children) as HTMLElement[];
    if (cards.length === 0) return;

    const getStep = () => {
      if (cards.length > 1) {
        return cards[1].offsetLeft - cards[0].offsetLeft;
      }
      return row.clientWidth;
    };

    const update = () => {
      const step = getStep() || 1;
      const i = Math.round(row.scrollLeft / step);
      const n = Math.max(1, Math.round(row.clientWidth / step));
      const text = (n > 1 ? `${i + 1}–${Math.min(i + n, cards.length)}` : `${i + 1}`) + ` / ${cards.length}`;
      setOutputCounter(text);
      setPrevDisabled(row.scrollLeft < 4);
      setNextDisabled(row.scrollLeft > row.scrollWidth - row.clientWidth - 4);
    };

    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    return () => {
      row.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleScrollDir = (dir: number) => {
    const row = rowRef.current;
    if (!row) return;
    const cards = Array.from(row.children) as HTMLElement[];
    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth;
    row.scrollBy({ left: step * dir, behavior: 'smooth' });
  };

  // Interactive drawing canvas in Card 06
  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardCanvasRef.current;
    if (!canvas || !card) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastPos: [number, number] | null = null;

    const fitCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1273de';
      card.classList.remove('drawn');
    };

    const getPos = (e: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const drawLine = (a: [number, number], b: [number, number]) => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      lastPos = getPos(e);
      drawLine(lastPos, lastPos);
      card.classList.add('drawn');
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!lastPos) return;
      const pos = getPos(e);
      drawLine(lastPos, pos);
      lastPos = pos;
    };

    const onPointerUp = () => {
      lastPos = null;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const ro = new ResizeObserver(fitCanvas);
    ro.observe(canvas);

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      ro.disconnect();
    };
  }, []);

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const card = cardCanvasRef.current;
    if (!canvas || !card) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    card.classList.remove('drawn');
  };

  return (
    <section
      id="features"
      className={`py-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto my-12 text-left ${className}`}
    >
      <ScrollReveal distance={28}>
        <div className="jc-feature-container">
          {/* Header Row: Label [what i do] + Navigation Buttons */}
          <div className="flex justify-between items-center mb-5">
            <div className="text-xs sm:text-[13px] font-mono-code text-zinc-400 dark:text-zinc-500 tracking-wide text-left lowercase">
              {lang === 'id'
                ? '[yang saya kerjakan]'
                : lang === 'de'
                ? '[was ich mache]'
                : lang === 'ja'
                ? '[私の仕事]'
                : '[what i do]'}
            </div>

            <div className="flex items-center gap-2">
              <output aria-live="polite" className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 tabular-nums select-none mr-2">
                {outputCounter}
              </output>
              <button
                type="button"
                onClick={() => handleScrollDir(-1)}
                disabled={prevDisabled}
                aria-label="Previous cards"
                className="w-8 h-8 rounded-md bg-[#141416] dark:bg-zinc-800 text-white flex items-center justify-center text-sm font-sans cursor-pointer transition-all hover:not-disabled:bg-[#1273de] disabled:opacity-20 disabled:cursor-default"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => handleScrollDir(1)}
                disabled={nextDisabled}
                aria-label="Next cards"
                className="w-8 h-8 rounded-md bg-[#141416] dark:bg-zinc-800 text-white flex items-center justify-center text-sm font-sans cursor-pointer transition-all hover:not-disabled:bg-[#1273de] disabled:opacity-20 disabled:cursor-default"
              >
                →
              </button>
            </div>
          </div>

          {/* Slider Row */}
          <div
            ref={rowRef}
            tabIndex={0}
            aria-label="Feature cards"
            className="jc-row flex gap-4 overflow-x-auto scroll-smooth pb-4 pt-1 focus:outline-hidden"
          >
            {/* 01 · ZYLO */}
            <article className="jc-card blue shrink-0 rounded-2xl p-7 relative overflow-hidden select-none">
              <p className="jc-num font-mono-code text-xs opacity-75">01 · zylo</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-white">
                Put your website online, fast and secure.
              </h3>
              <div className="win" aria-hidden="true">
                <div className="dots flex gap-1.5 mb-6">
                  <i />
                  <i />
                  <i />
                </div>
                <p className="big font-medium">Live.</p>
                <p className="sub">my-portfolio · deployed</p>
                <div className="bar">
                  <i />
                </div>
              </div>
              <div className="toast" aria-hidden="true">
                <b>✓</b>Deploy successful
              </div>
            </article>

            {/* 02 · DESIGN + CODE */}
            <article className="jc-card dark shrink-0 rounded-2xl p-7 relative overflow-hidden select-none">
              <p className="jc-num font-mono-code text-xs opacity-75 text-zinc-400">02 · design + code</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-white">
                I design the interface, then I write the code.
              </h3>
              <div className="frame" aria-hidden="true">
                <span>● my story</span>
                <u />
                <u />
                <u />
                <u />
                <div className="cursor">jason</div>
              </div>
              <div className="code font-mono-code" aria-hidden="true">
                &lt;<em>Button</em>
                {'\n'}  tone=<s>"blue"</s>
                {'\n'}  radius={<s>8</s>}
                {'\n'}&gt;
                {'\n'}  my story
                {'\n'}&lt;/<em>Button</em>&gt;
              </div>
            </article>

            {/* 03 · AESTHETICS */}
            <article className="jc-card paper shrink-0 rounded-2xl p-7 relative overflow-hidden select-none">
              <p className="jc-num font-mono-code text-xs opacity-75 text-zinc-500">03 · aesthetics</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-zinc-900">
                Beauty comes from taking away, not adding.
              </h3>
              <div aria-hidden="true">
                <span className="t cut" style={{ '--r': '-18deg', left: '18px', top: '170px' } as any}>
                  noise
                </span>
                <span
                  className="t keep"
                  style={{ '--r': '8deg', right: '22px', top: '158px', animationDelay: '-1s' } as any}
                >
                  meaning
                </span>
                <span
                  className="t cut"
                  style={{ '--r': '12deg', left: '-12px', top: '262px', animationDelay: '-2s' } as any}
                >
                  clutter
                </span>
                <span
                  className="t cut"
                  style={{ '--r': '-10deg', right: '-10px', top: '250px', animationDelay: '-3s' } as any}
                >
                  trend
                </span>
                <span
                  className="t keep"
                  style={{ '--r': '-6deg', left: '105px', top: '222px', animationDelay: '-4s' } as any}
                >
                  space
                </span>
                <div className="center">
                  <p className="big font-medium text-zinc-900">simple</p>
                </div>
                <p className="hand">haste ruins the beautiful</p>
              </div>
            </article>

            {/* 04 · WAYNX */}
            <article className="jc-card cream shrink-0 rounded-2xl p-7 relative overflow-hidden select-none">
              <p className="jc-num font-mono-code text-xs opacity-75 text-zinc-600">04 · waynx</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-zinc-900">
                Speak once. Be heard in every language.
              </h3>
              <div aria-hidden="true">
                <p className="bubble text-zinc-900" style={{ left: '28px', top: '185px' }}>
                  Selamat pagi!
                </p>
                <p
                  className="bubble bg-zinc-900 text-white"
                  style={{ right: '28px', top: '262px', animationDelay: '-1.5s' }}
                >
                  Good morning!
                </p>
                <p
                  className="bubble text-zinc-900"
                  style={{ left: '54px', top: '345px', animationDelay: '-3s' }}
                >
                  おはようございます
                </p>
              </div>
            </article>

            {/* 05 · IMPACT */}
            <article className="jc-card dark shrink-0 rounded-2xl p-7 relative overflow-hidden select-none">
              <p className="jc-num font-mono-code text-xs opacity-75 text-zinc-400">05 · impact</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-white">
                Here's the receipt.
              </h3>
              <div className="slot" aria-hidden="true" />
              <div className="paperclip">
                <div className="receipt font-mono-code">
                  <p className="mid">*** JAYSS.ID ***</p>
                  <hr />
                  <p>
                    <span>years of craft</span>
                    <span>05+</span>
                  </p>
                  <p>
                    <span>shipped releases</span>
                    <span>30+</span>
                  </p>
                  <p>
                    <span>active users</span>
                    <span>100k+</span>
                  </p>
                  <p>
                    <span>performance score</span>
                    <span>99.9%</span>
                  </p>
                  <p>
                    <span>needless pixels</span>
                    <span>0.00</span>
                  </p>
                  <hr />
                  <p className="total font-sans">
                    <span>total</span>
                    <span>worth it</span>
                  </p>
                  <div className="barcode" aria-hidden="true" />
                </div>
              </div>
            </article>

            {/* 06 · YOUR TURN (Interactive Drawing Canvas) */}
            <article
              ref={cardCanvasRef}
              className="jc-card paper shrink-0 rounded-2xl p-7 relative overflow-hidden select-none"
            >
              <p className="jc-num font-mono-code text-xs opacity-75 text-zinc-500">06 · your turn</p>
              <h3 className="relative z-10 font-medium text-[22px] sm:text-[24px] leading-[1.22] tracking-tight mt-2.5 text-zinc-900">
                The rest has not been designed yet.
              </h3>
              <canvas ref={canvasRef} className="draw" aria-label="Drawing canvas" />
              <p className="hint" aria-hidden="true">
                draw it here ↓
              </p>
              <div className="tools">
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="font-sans text-xs sm:text-[13px] px-3.5 py-2.5 rounded-lg border-0 cursor-pointer bg-zinc-200/80 hover:bg-zinc-300 text-zinc-900 transition-colors"
                >
                  ↺ clear
                </button>
                <a
                  href="mailto:hello@jayss.id?subject=Let's%20design%20the%20rest"
                  className="font-sans text-xs sm:text-[13px] px-3.5 py-2.5 rounded-lg border-0 cursor-pointer bg-[#d5303b] hover:bg-[#b0222b] text-white no-underline transition-colors font-medium"
                >
                  let's build it →
                </a>
              </div>
            </article>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
};
