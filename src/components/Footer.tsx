import React, { useState, useRef, useLayoutEffect, useCallback, lazy, Suspense } from 'react';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import { AnimatedArrowUpRight } from './AnimatedIcons';
import { TRANSLATIONS } from '../data/portfolioData';
import { Language } from '../types';

const FooterLogo3D = lazy(() =>
  import('./FooterLogo3D').then((m) => ({ default: m.FooterLogo3D }))
);

interface FooterProps {
  footerProgress?: number;
  lang: Language;
  isDark?: boolean;
  onNavigateHome: () => void;
  onNavigateAboutMe: () => void;
  onNavigateNotes?: () => void;
  onNavigateBio?: () => void;
  onNavigateStore?: () => void;
  onOpenContact: () => void;
  onScrollToProjects: () => void;
  onScrollToServices?: () => void;
  onScrollToFaq?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  footerProgress = 0,
  lang,
  isDark = false,
  onNavigateHome,
  onNavigateAboutMe,
  onNavigateNotes,
  onNavigateBio,
  onNavigateStore,
  onOpenContact,
  onScrollToProjects,
  onScrollToServices,
  onScrollToFaq,
}) => {
  const t = TRANSLATIONS[lang];
  const [isEmailHovered, setIsEmailHovered] = useState<boolean>(false);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const bannerContainerRef = useRef<HTMLButtonElement | null>(null);
  const bannerTextRef = useRef<HTMLSpanElement | null>(null);
  const lastMeasuredWidthRef = useRef<number>(0);

  const emailText = 'hello@jayss.id';
  const emailDisplayText = emailText.toUpperCase();
  const emailCopyLabels: Record<Language, { hover: string; copied: string }> = {
    en: { hover: 'click to copy', copied: 'copied' },
    id: { hover: 'klik untuk salin', copied: 'tersalin' },
    de: { hover: 'zum kopieren klicken', copied: 'kopiert' },
    ja: { hover: 'クリックしてコピー', copied: 'コピーしました' },
  };
  const currentCopyLabel = emailCopyLabels[lang] || emailCopyLabels.en;

  const fitBannerText = useCallback((force = false, measuredContainerWidth?: number) => {
    const container = bannerContainerRef.current;
    const textEl = bannerTextRef.current;
    if (!container || !textEl) return;

    const availableWidth = measuredContainerWidth ?? container.clientWidth;
    if (availableWidth <= 0) return;
    if (!force && Math.abs(availableWidth - lastMeasuredWidthRef.current) < 0.5) return;

    lastMeasuredWidthRef.current = availableWidth;

    const targetWidth = availableWidth * 0.985;
    const probeSize = 200;

    // 1. Fast offscreen estimate using actual computed font metrics
    const computed = window.getComputedStyle(textEl);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    let nextSize = 0;

    if (ctx) {
      ctx.font = `${computed.fontWeight || '300'} ${probeSize}px ${computed.fontFamily}`;
      const baseWidth = ctx.measureText(emailDisplayText).width;
      const letterSpacingPx = parseFloat(computed.letterSpacing);
      const currentFontSize = parseFloat(computed.fontSize) || 1;
      const trackingEm = Number.isFinite(letterSpacingPx)
        ? letterSpacingPx / currentFontSize
        : -0.03;
      const trackingAdjust = trackingEm * probeSize * Math.max(0, emailDisplayText.length - 1);
      const measuredWidth = baseWidth + trackingAdjust;
      if (measuredWidth > 0) {
        nextSize = (targetWidth / measuredWidth) * probeSize;
      }
    }

    if (nextSize > 0) {
      textEl.style.fontSize = `${nextSize.toFixed(2)}px`;
    }

    // 2. Final safety correction against real rendered DOM width so text never clips on any device/font
    const renderedWidth = textEl.getBoundingClientRect().width;
    if (renderedWidth > 0) {
      const activeSize = parseFloat(textEl.style.fontSize) || parseFloat(computed.fontSize) || 1;
      const correctedSize = (targetWidth / renderedWidth) * activeSize;
      textEl.style.fontSize = `${Math.floor(correctedSize * 100) / 100}px`;
    }
  }, [emailDisplayText]);

  useLayoutEffect(() => {
    fitBannerText(true);

    const onFontsEvent = () => {
      fitBannerText(true);
    };
    const fonts = typeof document !== 'undefined' && 'fonts' in document ? document.fonts : null;
    if (fonts) {
      fonts.ready.then(onFontsEvent);
      fonts.addEventListener?.('loadingdone', onFontsEvent);
    }

    const container = bannerContainerRef.current;
    let rafId: number | null = null;
    let pendingWidth: number | undefined;

    const handleResize = (width?: number) => {
      pendingWidth = width;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        fitBannerText(false, pendingWidth);
      });
    };

    if (!container || typeof ResizeObserver === 'undefined') {
      const onWinResize = () => handleResize();
      window.addEventListener('resize', onWinResize);
      return () => {
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onWinResize);
      };
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const newWidth = entry?.contentRect?.width;
      if (newWidth && Math.abs(newWidth - lastMeasuredWidthRef.current) < 0.5) return;
      handleResize(newWidth);
    });
    observer.observe(container);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      fonts?.removeEventListener?.('loadingdone', onFontsEvent);
      observer.disconnect();
    };
  }, [fitBannerText]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(emailText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = emailText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {}
      document.body.removeChild(textarea);
    }
    setCopiedEmail(true);
    window.setTimeout(() => {
      setCopiedEmail(false);
    }, 2000);
  };

  const safeProgress = typeof footerProgress === 'number' && !Number.isNaN(footerProgress) ? footerProgress : 0;

  // Crisp GPU-composited footer reveal (NO optical blur)
  const translateY = Math.round((safeProgress - 1) * 56);
  const scale = 0.97 + 0.03 * safeProgress;
  const opacity = Math.min(1, 0.35 + 0.65 * safeProgress);
  const headlineProgress = Math.max(0, Math.min(1, (safeProgress - 0.12) / 0.72));
  const easedHeadline = 1 - Math.pow(1 - headlineProgress, 4); // power4.out curve
  const headlineTranslatePercent = (1 - easedHeadline) * 105;

  return (
    <footer
      id="contact"
      className="sticky bottom-0 z-0 pt-14 sm:pt-16 pb-6 sm:pb-8 px-6 sm:px-12 bg-white dark:bg-[#09090b] min-h-[390px] overflow-hidden"
    >
      <div
        className="max-w-7xl mx-auto will-change-transform"
        style={{
          transform: `translate3d(0, ${translateY}px, 0) scale3d(${scale}, ${scale}, 1)`,
          opacity: opacity,
          transformOrigin: 'top center',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >

        {/* Top Geometric Grid Columns */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-10 pb-10 sm:pb-12 border-b border-zinc-100 dark:border-zinc-800/80">
          
          {/* Left Column: [contact] & get in touch (Flush Left) */}
          <div className=" flex flex-col justify-between">
            <ScrollReveal delay={100} distance={-20}>
              <div className="text-[11px] font-mono-code text-zinc-500 dark:text-zinc-400 mb-3 lowercase tracking-wider leading-none">
                {t.contactLabel}
              </div>
            </ScrollReveal>
            
            <div className="overflow-hidden">
              <button
                type="button"
                onClick={onOpenContact}
                className="group inline-flex items-center gap-3 text-2xl sm:text-3xl font-normal tracking-tight text-zinc-900 dark:text-zinc-100 hover:text-blue-700 dark:hover:text-sky-400 transition-colors duration-300 text-left cursor-pointer lowercase leading-none will-change-transform"
                style={{
                  transform: `translate3d(0, ${headlineTranslatePercent.toFixed(2)}%, 0)`,
                }}
              >
                <span>{t.getInTouch}</span>
                <ArrowRight
                  size={22}
                  className="opacity-0 -translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-blue-700 dark:text-sky-400"
                />
              </button>
            </div>
          </div>

          {/* Right Geometric Columns: [links] & [connect] (Flush Right) */}
          <div className="grid grid-cols-2 sm:flex sm:items-start gap-10 sm:gap-16 lg:gap-24 font-mono-code text-xs">
            
            {/* [links] — 2x3 Geometric Matrix */}
            <div>
              <ScrollReveal delay={120} distance={-20}>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-3 lowercase tracking-wider leading-none">
                  {t.linksLabel}
                </div>
              </ScrollReveal>
              
              <ScrollReveal delay={200} distance={-25}>
                <div className="grid grid-cols-2 gap-x-10 sm:gap-x-12 gap-y-2 text-zinc-600 dark:text-zinc-400">
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                  >
                    <span>{t.home}</span>
                  </button>
                  {onNavigateBio && (
                    <button
                      type="button"
                      onClick={onNavigateBio}
                      className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                    >
                      <span>bio</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onNavigateAboutMe}
                    className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                  >
                    <span>{t.aboutme}</span>
                  </button>
                  {onScrollToServices && (
                    <button
                      type="button"
                      onClick={onScrollToServices}
                      className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                    >
                      <span>{t.services}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onScrollToProjects}
                    className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                  >
                    <span>{t.projects}</span>
                  </button>
                  {onNavigateNotes && (
                    <button
                      type="button"
                      onClick={onNavigateNotes}
                      className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                    >
                      <span>{lang === 'id' ? 'catatan' : 'notes'}</span>
                    </button>
                  )}
                  {onNavigateStore ? (
                    <button
                      type="button"
                      onClick={onNavigateStore}
                      className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                    >
                      <span>store</span>
                    </button>
                  ) : (
                    onScrollToFaq && (
                      <button
                        type="button"
                        onClick={onScrollToFaq}
                        className="h-5 inline-flex items-center hover:text-zinc-950 dark:hover:text-white transition-colors duration-200 cursor-pointer lowercase text-left"
                      >
                        <span>{t.faq}</span>
                      </button>
                    )
                  )}
                </div>
              </ScrollReveal>
            </div>

            {/* [connect] — 1x3 Geometric Stack matching [links] height */}
            <div>
              <ScrollReveal delay={140} distance={-20}>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-3 lowercase tracking-wider leading-none">
                  {t.connectLabel}
                </div>
              </ScrollReveal>
              
              <ScrollReveal delay={220} distance={-25}>
                <ul className="grid grid-cols-1 gap-y-2 text-zinc-600 dark:text-zinc-400">
                  <li>
                    <a
                      href="https://instagram.com/jasonn.doc"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group h-5 inline-flex items-center justify-between gap-2 hover:text-zinc-950 dark:hover:text-white transition-colors lowercase"
                    >
                      <span>{t.instagram}</span>
                      <AnimatedArrowUpRight size={11} className="text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://wa.me/6288808943176"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group h-5 inline-flex items-center justify-between gap-2 hover:text-zinc-950 dark:hover:text-white transition-colors lowercase"
                    >
                      <span>whatsapp</span>
                      <AnimatedArrowUpRight size={11} className="text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="mailto:hello@jayss.id"
                      className="group h-5 inline-flex items-center justify-between gap-2 hover:text-zinc-950 dark:hover:text-white transition-colors lowercase"
                    >
                      <span>email</span>
                      <AnimatedArrowUpRight size={11} className="text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors" />
                    </a>
                  </li>
                </ul>
              </ScrollReveal>
            </div>

          </div>
        </div>

        {/* Giant HELLO@JAYSS.ID Click-to-Copy Interactive Banner */}
        <ScrollReveal delay={100} distance={-30}>
          <div className="pt-7 sm:pt-8 pb-2 sm:pb-3 group relative">
            <div className="overflow-hidden">
              <button
                ref={bannerContainerRef}
                type="button"
                onClick={handleCopyEmail}
                onMouseEnter={() => setIsEmailHovered(true)}
                onMouseLeave={() => setIsEmailHovered(false)}
                title={currentCopyLabel.hover}
                className="w-full block text-center font-geist font-light uppercase tracking-[-0.03em] text-zinc-950 dark:text-white leading-none whitespace-nowrap select-none cursor-pointer will-change-transform"
                style={{
                  fontWeight: 300,
                  transform: `translate3d(0, ${headlineTranslatePercent.toFixed(2)}%, 0)`,
                }}
              >
                <span
                  ref={bannerTextRef}
                  className="inline-block whitespace-nowrap leading-none font-light"
                  style={{ fontSize: 'clamp(1.25rem, 10.5vw, 12rem)', fontWeight: 300 }}
                >
                  {emailDisplayText}
                </span>
              </button>
            </div>
            <div
              className={`mt-1.5 text-center text-xs font-mono-code tracking-wider transition-all duration-300 ${
                copiedEmail || isEmailHovered
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 -translate-y-1 pointer-events-none'
              } ${copiedEmail ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-500 dark:text-zinc-400'}`}
            >
              [{copiedEmail ? currentCopyLabel.copied : currentCopyLabel.hover}]
            </div>
          </div>
        </ScrollReveal>

        {/* Bottom Row: Stacked Location & Copyright (Bottom-Left) + 3D Monogram J Logo (Bottom-Right) */}
        <ScrollReveal delay={150} distance={-15}>
          <div className="pt-2 sm:pt-3 flex items-end justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400 font-mono-code lowercase">
            <div className="flex flex-col items-start gap-2 pb-2">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span>{t.designedBy.replace(/©\s*\d{4}/, `© ${new Date().getFullYear()}`)}</span>
                <span className="bg-[#0073db] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider leading-none">
                  JASON
                </span>
              </div>
            </div>
            {safeProgress > 0.02 ? (
              <Suspense fallback={<div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 shrink-0 -mr-1 sm:-mr-2" />}>
                <FooterLogo3D
                  isActive={safeProgress > 0.02}
                  isWhite={isDark}
                  className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 shrink-0 -mr-1 sm:-mr-2"
                />
              </Suspense>
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 shrink-0 -mr-1 sm:-mr-2" aria-hidden="true" />
            )}
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
};
