import React, { useState, useEffect, useRef } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { Sun, Moon, Monitor, ArrowUpRight } from 'lucide-react';
import { Language } from '../types';
import { uiSfx } from '../utils/audio';
import { ThemeMode } from '../utils/theme';

interface Props {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  lang?: Language;
  onSelectLang?: (l: Language) => void;
  themeMode?: ThemeMode;
  onChangeTheme?: (mode: ThemeMode) => void;
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  onOpenContact: () => void;
  onOpenStory: () => void;
  onOpenNotes?: () => void;
  onOpenBio?: () => void;
  onOpenStore?: () => void;
  onOpenStorePath?: (path: string) => void;
  isStoreActive?: boolean;
  onScrollTo: (id: string) => void;
  menuLabel: string;
}

const EXTREME_FAST_TO_SLOW = [0.0, 0.98, 0.02, 1.0] as const;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      type: 'tween' as const,
      duration: 0.4,
      ease: EXTREME_FAST_TO_SLOW,
      staggerChildren: 0.045,
      delayChildren: 0.04,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      type: 'tween' as const,
      duration: 0.2,
      ease: EXTREME_FAST_TO_SLOW,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'tween' as const,
      duration: 0.42,
      ease: EXTREME_FAST_TO_SLOW,
    },
  },
};

interface MenuLocaleStrings {
  lendAnEar: string;
  close: string;
  portfolio: string;
  aboutMe: string;
  notes: string;
  store: string;
  contactMe: string;
  storeCatalog: string;
  storeDashboard: string;
  storeTransactions: string;
  storeReviews: string;
  storeCart: string;
  backToPortfolio: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
}

const MENU_LOCALE_LABELS: Record<Language, MenuLocaleStrings> = {
  id: {
    lendAnEar: 'dengarkan suasana',
    close: 'tutup',
    portfolio: 'karya',
    aboutMe: 'tentang saya',
    notes: 'catatan',
    store: 'toko digital',
    contactMe: 'hubungi saya',
    storeCatalog: 'katalog',
    storeDashboard: 'dashboard',
    storeTransactions: 'transaksi',
    storeReviews: 'ulasan',
    storeCart: 'keranjang',
    backToPortfolio: 'portofolio',
    themeLight: 'terang',
    themeDark: 'gelap',
    themeSystem: 'sistem',
  },
  en: {
    lendAnEar: 'lend an ear',
    close: 'close',
    portfolio: 'portfolio',
    aboutMe: 'about me',
    notes: 'notes',
    store: 'store',
    contactMe: 'contact me',
    storeCatalog: 'catalog',
    storeDashboard: 'dashboard',
    storeTransactions: 'transactions',
    storeReviews: 'reviews',
    storeCart: 'cart',
    backToPortfolio: 'portfolio',
    themeLight: 'light',
    themeDark: 'dark',
    themeSystem: 'system',
  },
  de: {
    lendAnEar: 'hintergrundsound',
    close: 'schließen',
    portfolio: 'portfolio',
    aboutMe: 'über mich',
    notes: 'notizen',
    store: 'store',
    contactMe: 'kontakt',
    storeCatalog: 'katalog',
    storeDashboard: 'dashboard',
    storeTransactions: 'transaktionen',
    storeReviews: 'bewertungen',
    storeCart: 'warenkorb',
    backToPortfolio: 'portfolio',
    themeLight: 'hell',
    themeDark: 'dunkel',
    themeSystem: 'system',
  },
  ja: {
    lendAnEar: '環境音を聴く',
    close: '閉じる',
    portfolio: '実績',
    aboutMe: 'プロフィール',
    notes: 'ノート',
    store: 'ストア',
    contactMe: 'お問い合わせ',
    storeCatalog: 'カタログ',
    storeDashboard: 'ダッシュボード',
    storeTransactions: '取引履歴',
    storeReviews: 'レビュー',
    storeCart: 'カート',
    backToPortfolio: 'ポートフォリオ',
    themeLight: 'ライト',
    themeDark: 'ダーク',
    themeSystem: 'システム',
  },
};

export const MorphingMenu: React.FC<Props> = ({
  isOpen,
  setIsOpen,
  lang = 'en',
  onSelectLang,
  themeMode = 'system',
  onChangeTheme,
  isAudioPlaying,
  onToggleAudio,
  onOpenContact,
  onOpenStory,
  onOpenNotes,
  onOpenBio,
  onOpenStore,
  onOpenStorePath,
  isStoreActive = false,
  onScrollTo,
  menuLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [isNameToggled, setIsNameToggled] = useState<boolean>(false);
  const [isNameHovered, setIsNameHovered] = useState<boolean>(false);
  const labels = MENU_LOCALE_LABELS[lang] || MENU_LOCALE_LABELS.en;

  const handleCycleLanguage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onSelectLang) return;
    uiSfx.playSwitch();
    const languages: Language[] = ['en', 'id', 'de', 'ja'];
    const currentIndex = languages.indexOf(lang as Language);
    const nextIdx = (currentIndex + 1) % languages.length;
    onSelectLang(languages[nextIdx]);
  };

  const langBgColor =
    lang === 'en'
      ? 'bg-[#cc2b36] hover:bg-[#b8242e] text-white'
      : lang === 'id'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
      : lang === 'de'
      ? 'bg-slate-700 hover:bg-slate-800 text-white'
      : 'bg-[#0073db] hover:bg-[#0066cc] text-white';

  // Reset hover state when closed & support Escape key
  useEffect(() => {
    if (!isOpen) {
      setHoveredItem(null);
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        uiSfx.playClick();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen]);

  const handleNav = (action: () => void) => {
    uiSfx.playClick();
    setIsOpen(false);
    action();
  };

  const handleStoreNav = (path: string) => {
    if (onOpenStorePath) {
      handleNav(() => onOpenStorePath(path));
    } else if (onOpenStore) {
      handleNav(onOpenStore);
    }
  };

  const navItems = !isStoreActive
    ? [
        { id: 'portfolio', label: labels.portfolio, onClick: () => handleNav(() => onScrollTo('projects')) },
        { id: 'about', label: labels.aboutMe, onClick: () => handleNav(onOpenStory) },
        {
          id: 'notes',
          label: labels.notes,
          onClick: () => {
            if (onOpenNotes) handleNav(onOpenNotes);
            else handleNav(() => onScrollTo('notes'));
          },
        },
        ...(onOpenStore
          ? [{ id: 'store', label: labels.store, onClick: () => handleStoreNav('/store') }]
          : []),
        ...(onOpenBio && !onOpenStore
          ? [{ id: 'bio', label: 'bio', onClick: () => handleNav(onOpenBio) }]
          : []),
        { id: 'contact', label: labels.contactMe, onClick: () => handleNav(onOpenContact) },
      ]
    : [
        { id: 'catalog', label: labels.storeCatalog, onClick: () => handleStoreNav('/store') },
        { id: 'dashboard', label: labels.storeDashboard, onClick: () => handleStoreNav('/store/dashboard') },
        { id: 'transactions', label: labels.storeTransactions, onClick: () => handleStoreNav('/store/transaksi') },
        { id: 'reviews', label: labels.storeReviews, onClick: () => handleStoreNav('/ulasan') },
        { id: 'cart', label: labels.storeCart, onClick: () => handleStoreNav('/cart') },
        { id: 'home', label: labels.backToPortfolio, onClick: () => handleNav(() => onScrollTo('home')) },
      ];

  const activeHighlightId = hoveredItem || navItems[0]?.id;
  const bracketBrand = isNameHovered || isNameToggled ? '[steward jason]' : '[jason]';

  return (
    <>
      {/* Backdrop Overlay */}
      <AnimatePresence>
        {isOpen && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 bg-black/45 backdrop-blur-[3px] z-45 pointer-events-auto"
            onClick={() => {
              uiSfx.playClick();
              setIsOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Centered Compact Morphing Pill + Language Button */}
      <div className="relative pointer-events-auto z-50 flex items-start justify-center gap-1.5">
        <m.div
          ref={containerRef}
          data-morphing-menu-box="true"
          layout
          transition={{
            layout: {
              type: 'tween',
              duration: 0.42,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          style={{
            transformOrigin: 'top center',
            borderRadius: isOpen ? 20 : 8,
          }}
          className={`relative bg-[#0e0e0e] dark:bg-[#141417] text-white border border-white/[0.07] dark:border-white/[0.14] shadow-[0_20px_60px_rgba(0,0,0,0.42)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] overflow-hidden select-none ${
            isOpen ? 'w-[308px] sm:w-[344px]' : 'w-[184px]'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {!isOpen ? (
            /* Closed Compact Pill (184x38, radius 8) */
            <div className="flex items-center justify-between px-3.5 h-[38px]">
              <button
                type="button"
                onClick={() => {
                  uiSfx.playClick();
                  onScrollTo('home');
                }}
                onMouseEnter={() => uiSfx.playHover()}
                className="text-[12.5px] font-medium tracking-tight text-white hover:text-zinc-300 transition-colors cursor-pointer lowercase whitespace-nowrap"
                aria-label="Go to homepage"
              >
                jason
              </button>

              <button
                type="button"
                onClick={() => {
                  uiSfx.playClick();
                  setIsOpen(true);
                }}
                onMouseEnter={() => uiSfx.playHover()}
                aria-expanded={false}
                className="inline-flex items-center gap-2 text-[12px] font-mono-code text-zinc-300 hover:text-white transition-colors cursor-pointer lowercase whitespace-nowrap shrink-0"
              >
                <span>{menuLabel}</span>
                <span className="relative w-3 h-3 flex items-center justify-center shrink-0" aria-hidden="true">
                  <span className="absolute h-[1.4px] w-3 bg-current rounded-full -translate-y-[2.5px]" />
                  <span className="absolute h-[1.4px] w-3 bg-current rounded-full translate-y-[2.5px]" />
                </span>
              </button>
            </div>
          ) : (
            /* Expanded Menu Card matching the reference screenshot */
            <m.div
              key="expanded-menu-card"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="px-5 py-5 flex flex-col justify-between min-h-[380px]"
            >
              {/* Top Row: ○ lend an ear  |  close */}
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    uiSfx.playSwitch();
                    onToggleAudio();
                  }}
                  onMouseEnter={() => uiSfx.playHover()}
                  className="inline-flex items-center gap-2 text-[11.5px] text-zinc-400 hover:text-white transition-colors cursor-pointer lowercase whitespace-nowrap"
                >
                  <span
                    className={`w-[7px] h-[7px] rounded-full transition-colors ${
                      isAudioPlaying
                        ? 'bg-emerald-400 border border-emerald-400'
                        : 'border border-zinc-400 bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{labels.lendAnEar}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    uiSfx.playClick();
                    setIsOpen(false);
                  }}
                  onMouseEnter={() => uiSfx.playHover()}
                  aria-expanded={true}
                  className="text-[12.5px] font-medium tracking-tight text-white hover:text-zinc-300 transition-colors cursor-pointer lowercase whitespace-nowrap"
                >
                  {labels.close}
                </button>
              </div>

              {/* Center Navigation Stack with Editorial Sliding Row Highlight */}
              <nav
                className="my-6 flex flex-col gap-0.5"
                onMouseLeave={() => setHoveredItem(null)}
                aria-label="Primary navigation"
              >
                {navItems.map((item, idx) => {
                  const isActive = activeHighlightId === item.id;
                  const indexLabel = String(idx + 1).padStart(2, '0');
                  return (
                    <m.button
                      key={item.id}
                      variants={itemVariants}
                      type="button"
                      onClick={item.onClick}
                      onMouseEnter={() => {
                        setHoveredItem(item.id);
                        uiSfx.playHover();
                      }}
                      onFocus={() => setHoveredItem(item.id)}
                      className={`group relative w-full min-h-[46px] px-3 py-2 rounded-[10px] flex items-center justify-between gap-3 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${
                        isActive ? 'text-white' : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <m.span
                          layoutId="morph-menu-active-row"
                          transition={{
                            type: 'spring',
                            stiffness: 460,
                            damping: 36,
                            mass: 0.7,
                          }}
                          className="pointer-events-none absolute inset-0 rounded-[10px] bg-white/[0.065]"
                          aria-hidden="true"
                        />
                      )}

                      <span className="relative z-10 flex items-baseline gap-3 min-w-0">
                        <span
                          className={`text-[10.5px] font-mono-code tabular-nums shrink-0 transition-colors duration-200 ${
                            isActive ? 'text-zinc-300' : 'text-zinc-600 group-hover:text-zinc-400'
                          }`}
                        >
                          {indexLabel}
                        </span>
                        <m.span
                          animate={{ x: isActive ? 3 : 0 }}
                          transition={{ type: 'tween', duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="text-[22px] sm:text-[24px] leading-[1.18] font-medium tracking-[-0.03em] lowercase whitespace-nowrap truncate"
                        >
                          {item.label}
                        </m.span>
                      </span>

                      <m.span
                        animate={{
                          opacity: isActive ? 1 : 0,
                          x: isActive ? 0 : -6,
                          y: isActive ? 0 : 2,
                        }}
                        transition={{ type: 'tween', duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-10 shrink-0 text-white/80"
                        aria-hidden="true"
                      >
                        <ArrowUpRight size={17} strokeWidth={1.75} />
                      </m.span>
                    </m.button>
                  );
                })}
              </nav>

              {/* Theme Mode Segmented Selector (Light / Dark / System) */}
              {onChangeTheme && (
                <div
                  role="group"
                  aria-label="Theme mode"
                  className="mb-3 p-1 rounded-[10px] bg-white/[0.04] border border-white/[0.08] grid grid-cols-3 gap-1"
                >
                  {(
                    [
                      { id: 'light', label: labels.themeLight, Icon: Sun },
                      { id: 'dark', label: labels.themeDark, Icon: Moon },
                      { id: 'system', label: labels.themeSystem, Icon: Monitor },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = themeMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={(e) => {
                          e.stopPropagation();
                          uiSfx.playSwitch();
                          onChangeTheme(id);
                        }}
                        onMouseEnter={() => uiSfx.playHover()}
                        className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[7px] text-[11px] font-mono-code lowercase transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white text-zinc-950 font-medium shadow-xs'
                            : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                        }`}
                      >
                        <Icon size={11} className="shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}



              {/* Bottom Row: [jason]  |  instagram  github */}
              <div className="flex items-center justify-between gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsNameToggled((prev) => !prev);
                    handleNav(() => onScrollTo('home'));
                  }}
                  onMouseEnter={() => {
                    setIsNameHovered(true);
                    uiSfx.playHover();
                  }}
                  onMouseLeave={() => setIsNameHovered(false)}
                  className="text-[12px] font-mono-code font-medium tracking-tight text-white hover:text-zinc-300 transition-colors cursor-pointer lowercase whitespace-nowrap"
                >
                  {bracketBrand}
                </button>

                <div className="flex items-center gap-3.5 text-[11.5px] text-zinc-500 lowercase">
                  <a
                    href="https://instagram.com/jasonn.doc"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => uiSfx.playClick()}
                    className="hover:text-white transition-colors"
                  >
                    instagram
                  </a>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => uiSfx.playClick()}
                    className="hover:text-white transition-colors"
                  >
                    github
                  </a>
                </div>
              </div>
            </m.div>
          )}
        </m.div>

        {/* Separate 58x38 Language Button Alongside Closed Pill */}
        {onSelectLang && !isOpen && (
          <button
            type="button"
            onClick={handleCycleLanguage}
            onMouseEnter={() => uiSfx.playHover()}
            title={`Switch Language (${lang.toUpperCase()})`}
            aria-label={`Switch Language (${lang.toUpperCase()})`}
            className={`w-[58px] h-[38px] rounded-[8px] text-[11.5px] font-mono-code font-semibold uppercase tracking-wider shadow-[0_10px_28px_rgba(0,0,0,0.18)] transition-colors cursor-pointer flex items-center justify-center shrink-0 ${langBgColor}`}
          >
            {lang.toUpperCase()}
          </button>
        )}
      </div>
    </>
  );
};
