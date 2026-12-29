import React, { useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { ScrollReveal } from './ScrollReveal';

export const SKETCH_DRAFT_KEY = 'jayss_sketch_draft';

interface FeatureCardsSectionProps {
  lang?: Language;
  className?: string;
  onNavigateToContact?: () => void;
}

interface CardCopy {
  label: string;
  prevAria: string;
  nextAria: string;
  rowAria: string;
  canvasAria: string;
  c1Title: string;
  c1Live: string;
  c1Sub: string;
  c1Toast: string;
  c2Title: string;
  c2Btn: string;
  c3Title: string;
  c3Cut1: string;
  c3Keep1: string;
  c3Cut2: string;
  c3Cut3: string;
  c3Keep2: string;
  c3Big: string;
  c3Hand: string;
  c4Title: string;
  c5Title: string;
  c5Rows: Array<[string, string]>;
  c5Total: string;
  c5TotalVal: string;
  c6Title: string;
  c6Hint: string;
  c6Clear: string;
  c6Cta: string;
}

const FEATURE_COPY: Record<Language, CardCopy> = {
  en: {
    label: '[what i do]',
    prevAria: 'Previous cards',
    nextAria: 'Next cards',
    rowAria: 'Feature cards',
    canvasAria: 'Drawing canvas',
    c1Title: 'Put your website online, fast and secure.',
    c1Live: 'Live.',
    c1Sub: 'my-portfolio · deployed',
    c1Toast: 'Deploy successful',
    c2Title: 'I design the interface, then I write the code.',
    c2Btn: 'my story',
    c3Title: 'Beauty comes from taking away, not adding.',
    c3Cut1: 'noise',
    c3Keep1: 'meaning',
    c3Cut2: 'clutter',
    c3Cut3: 'trend',
    c3Keep2: 'space',
    c3Big: 'simple',
    c3Hand: 'haste ruins the beautiful',
    c4Title: 'Speak once. Be heard in every language.',
    c5Title: "Here's the receipt.",
    c5Rows: [
      ['years of craft', '05+'],
      ['shipped releases', '30+'],
      ['active users', '100k+'],
      ['performance score', '99.9%'],
      ['needless pixels', '0.00'],
    ],
    c5Total: 'total',
    c5TotalVal: 'worth it',
    c6Title: 'The rest has not been designed yet.',
    c6Hint: 'draw it here ↓',
    c6Clear: '↺ clear',
    c6Cta: "let's build it →",
  },
  id: {
    label: '[yang saya kerjakan]',
    prevAria: 'Kartu sebelumnya',
    nextAria: 'Kartu berikutnya',
    rowAria: 'Kartu fitur',
    canvasAria: 'Kanvas gambar',
    c1Title: 'Online-kan website Anda, cepat dan aman.',
    c1Live: 'Aktif.',
    c1Sub: 'portofolio-saya · rilis',
    c1Toast: 'Deploy berhasil',
    c2Title: 'Saya desain UI-nya, lalu saya tulis kodenya.',
    c2Btn: 'cerita saya',
    c3Title: 'Keindahan lahir dari mengurangi, bukan menambah.',
    c3Cut1: 'bising',
    c3Keep1: 'makna',
    c3Cut2: 'ramai',
    c3Cut3: 'tren',
    c3Keep2: 'ruang',
    c3Big: 'simpel',
    c3Hand: 'tergesa merusak yang indah',
    c4Title: 'Bicara sekali. Dipahami di setiap bahasa.',
    c5Title: 'Ini buktinya.',
    c5Rows: [
      ['pengalaman berkarya', '05+'],
      ['rilis proyek', '30+'],
      ['pengguna aktif', '100k+'],
      ['skor performa', '99.9%'],
      ['piksel tak perlu', '0.00'],
    ],
    c5Total: 'total',
    c5TotalVal: 'sepadan',
    c6Title: 'Sisanya belum didesain.',
    c6Hint: 'gambar di sini ↓',
    c6Clear: '↺ hapus',
    c6Cta: 'mari bangun →',
  },
  de: {
    label: '[was ich mache]',
    prevAria: 'Vorherige Karten',
    nextAria: 'Nächste Karten',
    rowAria: 'Feature-Karten',
    canvasAria: 'Zeichenfläche',
    c1Title: 'Website schnell und sicher online bringen.',
    c1Live: 'Live.',
    c1Sub: 'mein-portfolio · online',
    c1Toast: 'Deploy erfolgreich',
    c2Title: 'Ich gestalte das UI und schreibe den Code.',
    c2Btn: 'meine story',
    c3Title: 'Schönheit entsteht durch Weglassen.',
    c3Cut1: 'lärm',
    c3Keep1: 'sinn',
    c3Cut2: 'ballast',
    c3Cut3: 'trend',
    c3Keep2: 'raum',
    c3Big: 'einfach',
    c3Hand: 'eile verdirbt das schöne',
    c4Title: 'Einmal sprechen. Überall verstanden.',
    c5Title: 'Hier ist der Beleg.',
    c5Rows: [
      ['jahre handwerk', '05+'],
      ['live-releases', '30+'],
      ['aktive nutzer', '100k+'],
      ['performance', '99.9%'],
      ['unnötige pixel', '0.00'],
    ],
    c5Total: 'gesamt',
    c5TotalVal: 'lohnt sich',
    c6Title: 'Der Rest ist noch nicht entworfen.',
    c6Hint: 'hier skizzieren ↓',
    c6Clear: '↺ leeren',
    c6Cta: 'lass uns bauen →',
  },
  ja: {
    label: '[私の仕事]',
    prevAria: '前のカード',
    nextAria: '次のカード',
    rowAria: '機能カード',
    canvasAria: '描画キャンバス',
    c1Title: 'サイトを速く、安全に公開する。',
    c1Live: '公開中',
    c1Sub: 'my-portfolio · 公開完了',
    c1Toast: 'デプロイ完了',
    c2Title: 'UIを設計し、そのままコードを書く。',
    c2Btn: 'ストーリー',
    c3Title: '美しさは足すのではなく、引くことから。',
    c3Cut1: 'ノイズ',
    c3Keep1: '意味',
    c3Cut2: '装飾',
    c3Cut3: '流行',
    c3Keep2: '余白',
    c3Big: 'シンプル',
    c3Hand: '急ぐと美しさが損なわれる',
    c4Title: '一度話せば、あらゆる言語で届く。',
    c5Title: 'これが実績のレシート。',
    c5Rows: [
      ['制作歴（年）', '05+'],
      ['公開リリース', '30+'],
      ['アクティブ数', '100k+'],
      ['パフォーマンス', '99.9%'],
      ['無駄なピクセル', '0.00'],
    ],
    c5Total: '合計',
    c5TotalVal: '価値あり',
    c6Title: '残りはまだデザインされていない。',
    c6Hint: 'ここに描いてみる ↓',
    c6Clear: '↺ クリア',
    c6Cta: '一緒に作る →',
  },
};

export const FeatureCardsSection: React.FC<FeatureCardsSectionProps> = ({
  lang = 'en',
  className = '',
  onNavigateToContact,
}) => {
  const t = FEATURE_COPY[lang] || FEATURE_COPY.en;
  const rowRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardCanvasRef = useRef<HTMLElement>(null);
  const hasDrawnRef = useRef<boolean>(false);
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
      hasDrawnRef.current = false;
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
      hasDrawnRef.current = true;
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
    hasDrawnRef.current = false;
    card.classList.remove('drawn');
  };

  const exportSketchDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawnRef.current || canvas.width === 0 || canvas.height === 0) return null;
    try {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const octx = out.getContext('2d');
      if (!octx) return null;

      const dpr = window.devicePixelRatio || 1;
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, out.width, out.height);

      octx.fillStyle = '#d6d6d6';
      const step = 18 * dpr;
      const radius = Math.max(1, 1.2 * dpr);
      for (let y = 0; y < out.height; y += step) {
        for (let x = 0; x < out.width; x += step) {
          octx.beginPath();
          octx.arc(x, y, radius, 0, Math.PI * 2);
          octx.fill();
        }
      }

      octx.drawImage(canvas, 0, 0);
      return out.toDataURL('image/png');
    } catch {
      return null;
    }
  };

  const handleBuildItClick = () => {
    try {
      const sketchDataUrl = exportSketchDataUrl();
      if (sketchDataUrl) {
        sessionStorage.setItem(SKETCH_DRAFT_KEY, sketchDataUrl);
      }
    } catch {
      // Ignore storage quota issues gracefully
    }

    if (onNavigateToContact) {
      onNavigateToContact();
    } else {
      window.location.href = '/contact';
    }
  };

  return (
    <section
      id="features"
      className={`pt-4 pb-2 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto my-2 text-left ${className}`}
    >
      <ScrollReveal distance={28}>
        <div className="jc-feature-container">
          {/* Header Row: Label [what i do] + Navigation Buttons */}
          <div className="jc-head">
            <p className="jc-label">{t.label}</p>

            <div className="jc-nav">
              <output aria-live="polite">{outputCounter}</output>
              <button
                type="button"
                onClick={() => handleScrollDir(-1)}
                disabled={prevDisabled}
                aria-label={t.prevAria}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => handleScrollDir(1)}
                disabled={nextDisabled}
                aria-label={t.nextAria}
              >
                →
              </button>
            </div>
          </div>

          {/* Slider Row */}
          <div
            ref={rowRef}
            tabIndex={0}
            aria-label={t.rowAria}
            className="jc-row"
          >
            {/* 01 · ZYLO */}
            <article className="jc-card blue" data-aos="fade-up" data-aos-delay="0">
              <p className="jc-num">01 · zylo</p>
              <h3>{t.c1Title}</h3>
              <div className="win" aria-hidden="true">
                <div className="dots">
                  <i />
                  <i />
                  <i />
                </div>
                <p className="big">{t.c1Live}</p>
                <p className="sub">{t.c1Sub}</p>
                <div className="bar">
                  <i />
                </div>
              </div>
              <div className="toast" aria-hidden="true">
                <b>✓</b>
                {t.c1Toast}
              </div>
            </article>

            {/* 02 · DESIGN + CODE */}
            <article className="jc-card dark" data-aos="fade-up" data-aos-delay="80">
              <p className="jc-num">02 · design + code</p>
              <h3>{t.c2Title}</h3>
              <div className="frame" aria-hidden="true">
                <span>● {t.c2Btn}</span>
                <u />
                <u />
                <u />
                <u />
                <div className="cursor">jason</div>
              </div>
              <div className="code" aria-hidden="true">
                &lt;<em>Button</em>
                {'\n'}  tone=<s>"blue"</s>
                {'\n'}  radius={'{'}<s>8</s>{'}'}
                {'\n'}&gt;
                {'\n'}  {t.c2Btn}
                {'\n'}&lt;/<em>Button</em>&gt;
              </div>
            </article>

            {/* 03 · AESTHETICS */}
            <article className="jc-card paper" data-aos="fade-up" data-aos-delay="160">
              <p className="jc-num">03 · aesthetics</p>
              <h3>{t.c3Title}</h3>
              <div aria-hidden="true">
                <span className="t cut" style={{ '--r': '-18deg', left: '18px', top: '170px' } as React.CSSProperties}>
                  {t.c3Cut1}
                </span>
                <span
                  className="t keep"
                  style={{ '--r': '8deg', right: '22px', top: '158px', animationDelay: '-1s' } as React.CSSProperties}
                >
                  {t.c3Keep1}
                </span>
                <span
                  className="t cut"
                  style={{ '--r': '12deg', left: '-12px', top: '262px', animationDelay: '-2s' } as React.CSSProperties}
                >
                  {t.c3Cut2}
                </span>
                <span
                  className="t cut"
                  style={{ '--r': '-10deg', right: '-10px', top: '250px', animationDelay: '-3s' } as React.CSSProperties}
                >
                  {t.c3Cut3}
                </span>
                <span
                  className="t keep"
                  style={{ '--r': '-6deg', left: '95px', top: '222px', animationDelay: '-4s' } as React.CSSProperties}
                >
                  {t.c3Keep2}
                </span>
                <div className="center">
                  <p className="big">{t.c3Big}</p>
                </div>
                <p className="hand">{t.c3Hand}</p>
              </div>
            </article>

            {/* 04 · WAYNX */}
            <article className="jc-card cream" data-aos="fade-up" data-aos-delay="240">
              <p className="jc-num">04 · waynx</p>
              <h3>{t.c4Title}</h3>
              <div aria-hidden="true">
                <p className="bubble" style={{ left: '24px', top: '185px' }}>
                  Selamat pagi!
                </p>
                <p
                  className="bubble is-dark"
                  style={{ right: '24px', top: '262px', animationDelay: '-1.5s' }}
                >
                  Good morning!
                </p>
                <p
                  className="bubble"
                  style={{ left: '28px', top: '345px', animationDelay: '-3s' }}
                >
                  おはようございます
                </p>
              </div>
            </article>

            {/* 05 · IMPACT */}
            <article className="jc-card dark" data-aos="fade-up" data-aos-delay="320">
              <p className="jc-num">05 · impact</p>
              <h3>{t.c5Title}</h3>
              <div className="slot" aria-hidden="true" />
              <div className="paperclip">
                <div className="receipt">
                  <p className="mid">*** JAYSS.ID ***</p>
                  <hr />
                  {t.c5Rows.map(([label, value]) => (
                    <p key={label}>
                      <span>{label}</span>
                      <span>{value}</span>
                    </p>
                  ))}
                  <hr />
                  <p className="total">
                    <span>{t.c5Total}</span>
                    <span>{t.c5TotalVal}</span>
                  </p>
                  <div className="barcode" aria-hidden="true" />
                </div>
              </div>
            </article>

            {/* 06 · YOUR TURN (Interactive Drawing Canvas) */}
            <article ref={cardCanvasRef} className="jc-card paper" data-aos="fade-up" data-aos-delay="400">
              <p className="jc-num">06 · your turn</p>
              <h3>{t.c6Title}</h3>
              <canvas ref={canvasRef} className="draw" aria-label={t.canvasAria} />
              <p className="hint" aria-hidden="true">
                {t.c6Hint}
              </p>
              <div className="tools">
                <button type="button" onClick={handleClearCanvas}>
                  {t.c6Clear}
                </button>
                <button type="button" className="is-primary" onClick={handleBuildItClick}>
                  {t.c6Cta}
                </button>
              </div>
            </article>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
};
