/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useLayoutEffect, useState, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger, Flip } from 'gsap/all';
import { AnimatePresence } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger, Flip);
import { getProjectsData, getPrinciplesList, getPhilosophyData, getServicesData, getStatsData, getFaqData, TRANSLATIONS } from './data/portfolioData';
import { getOgLocale, getRouteSeoMeta, SITE_URL } from './data/seoConfig';
import { ProjectMockup } from './components/ProjectMockup';
import { MorphingMenu } from './components/MorphingMenu';
import { AnimatedQuote } from './components/AnimatedQuote';
import { ScrollReveal } from './components/ScrollReveal';
import { ShutterRevealImage } from './components/ShutterRevealImage';
import { VisualCurationMarquee } from './components/VisualCurationMarquee';
import { Footer } from './components/Footer';
import { CurtainBlindsTransition, BlindsTransitionStage } from './components/CurtainBlindsTransition';
import { BottomScrollProgress } from './components/BottomScrollProgress';
import { InteractiveBrandName } from './components/InteractiveBrandName';
import { EncryptedPrinciple } from './components/EncryptedPrinciple';
import { Intro } from './components/Intro';
import { ImageTooltip, getProjectTooltipText } from './components/ImageTooltip';
import { AnimatedStatCard } from './components/AnimatedStatCard';
import { AskTheCloud } from './components/AskTheCloud';
import { MotionSystem, prefersReducedMotion } from './components/MotionSystem';
import { CustomCursor } from './components/CustomCursor';
import { NusantaraGlobeSection } from './components/NusantaraGlobeSection';
import { ProjectsHorizontalSection } from './components/ProjectsHorizontalSection';
import { SkillsVelocityMarquee } from './components/SkillsVelocityMarquee';
import { WhyDoPeopleActSection } from './components/WhyDoPeopleActSection';
import { CursorTrailCtaSection } from './components/CursorTrailCtaSection';
import {
  NotesSharedTransitionLayer,
  NoteTransitionSnapshot,
} from './components/NotesSharedTransitionLayer';
import { ambientSound, setupGlobalUISFX, uiSfx } from './utils/audio';
import { applyThemeToDocument, resolveThemeMode, ThemeMode, useThemeMode } from './utils/theme';
import {
  printConsoleEasterEgg,
  SECRET_BADGE_UNLOCKED_EVENT,
  SecretBadgeId,
  SPIN_SEQUENCE,
  THEME_GLITCH_DURATION_MS,
  THEME_GLITCH_THRESHOLD,
  THEME_GLITCH_WINDOW_MS,
  useSecretBadges,
} from './utils/easterEggs';
import { EasterEggOverlay, EasterEggPopupState } from './components/EasterEggOverlay';
import { Language, Project } from './types';

import { AboutMePage } from './components/AboutMePage';
import { ProjectsPage } from './components/ProjectsPage';
import { ContactPage } from './components/ContactPage';
import { ProjectDetailPage } from './components/ProjectDetailPage';
import { BioPage } from './components/BioPage';
import { StorePage } from './components/StorePage';
import { NotesIndexPage, NotesStampSheet } from './components/NotesIndexPage';
import { NotesPage } from './components/NotesPage';
import { NotFoundPage } from './components/NotFoundPage';
import { BookingPage } from './components/BookingPage';
import { AdminBookingsPanel } from './components/AdminBookingsPanel';
import { FeatureCardsSection } from './components/FeatureCardsSection';
import { BLOG_NOTES, getLocalizedNote } from './data/notesData';
const ContactModal = lazy(() => import('./components/ContactModal').then(m => ({ default: m.ContactModal })));

import {
  SiteImageSettings,
  fetchSiteSettings,
  fetchProjectsFromFirestore,
} from './lib/firebase';

type PageType =
  | 'home'
  | 'aboutme'
  | 'projects'
  | 'contact'
  | 'project-detail'
  | 'bio'
  | 'store'
  | 'notes'
  | 'notes-detail'
  | 'book'
  | 'admin-bookings'
  | '404';

interface NavigationTarget {
  page: PageType;
  targetPath?: string;
  project?: Project | null;
  noteSlug?: string;
  bookingToken?: string;
  callback?: () => void;
  skipHistory?: boolean;
}

// Utility to extract initial language from query parameters or default to 'en'
function getInitialLang(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang')?.toLowerCase();
    if (langParam === 'id' || langParam === 'en' || langParam === 'de' || langParam === 'ja') {
      return langParam;
    }
  } catch {}
  return 'en';
}

// Utility to parse the current URL (pathname & hash) and determine the active page, project, & note slug
function parseLocationFromUrl(currentLang: Language = 'en'): {
  page: PageType;
  project: Project | null;
  noteSlug: string;
  bookingToken: string;
  path: string;
} {
  const defaultNoteSlug = BLOG_NOTES[0].slug;
  if (typeof window === 'undefined') {
    return { page: 'home', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/' };
  }

  const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.toLowerCase().replace(/^#\/?/, '').trim();

  // If path is root '/' but hash specifies a page (e.g. #aboutme, #/contact)
  const route =
    rawPath === '/' &&
    hash &&
    !hash.startsWith('projects') &&
    !hash.startsWith('services') &&
    !hash.startsWith('stats') &&
    !hash.startsWith('faq')
      ? `/${hash}`
      : rawPath;

  if (route === '/' || route === '' || route === '/home') {
    return { page: 'home', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/' };
  }

  if (route === '/aboutme' || route === '/about') {
    return { page: 'aboutme', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/aboutme' };
  }

  if (route === '/projects' || route === '/works') {
    return { page: 'projects', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/projects' };
  }

  if (route === '/contact' || route === '/get-in-touch') {
    return { page: 'contact', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/contact' };
  }

  if (route === '/book') {
    return { page: 'book', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/book' };
  }

  if (route.startsWith('/book/')) {
    const token = window.location.pathname.slice('/book/'.length).replace(/\/+$/, '').trim();
    return { page: 'book', project: null, noteSlug: defaultNoteSlug, bookingToken: token, path: `/book/${token}` };
  }

  if (route.startsWith('/booking/')) {
    const token = window.location.pathname.slice('/booking/'.length).replace(/\/+$/, '').trim();
    return { page: 'book', project: null, noteSlug: defaultNoteSlug, bookingToken: token, path: `/book/${token}` };
  }

  if (route === '/admin/bookings') {
    return { page: 'admin-bookings', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/admin/bookings' };
  }

  if (route === '/bio' || route === '/links') {
    return { page: 'bio', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/bio' };
  }

  if (route === '/notes' || route === '/blog') {
    return { page: 'notes', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/notes' };
  }

  if (route.startsWith('/notes/')) {
    const slug = route.slice('/notes/'.length).trim();
    const matchedNote = BLOG_NOTES.find((n) => n.slug === slug);
    if (matchedNote) {
      return { page: 'notes-detail', project: null, noteSlug: matchedNote.slug, bookingToken: '', path: `/notes/${matchedNote.slug}` };
    }
    return { page: '404', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: rawPath };
  }

  if (
    route === '/store' ||
    route === '/shop' ||
    route.startsWith('/store/') ||
    route.startsWith('/produk/') ||
    route === '/cart' ||
    route.startsWith('/pay/') ||
    route.startsWith('/receipt/') ||
    route === '/ulasan' ||
    route === '/transaksi' ||
    route === '/refund' ||
    route.startsWith('/ticket/') ||
    route === '/dashboard' ||
    route === '/new/product' ||
    route === '/promo'
  ) {
    return { page: 'store', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: route === '/shop' ? '/store' : rawPath };
  }

  if (route === '/404') {
    return { page: '404', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: '/404' };
  }

  // Check project detail routes: /project/:id or /projects/:id or direct slug /zylo
  const projectDetailMatch = route.match(/^\/(?:project|projects)\/([a-z0-9_-]+)$/i);
  const directSlugMatch = route.match(/^\/([a-z0-9_-]+)$/i);
  const candidateId = projectDetailMatch ? projectDetailMatch[1] : directSlugMatch ? directSlugMatch[1] : null;

  if (candidateId) {
    const allProjects = getProjectsData(currentLang);
    const matched = allProjects.find((p) => p.id.toLowerCase() === candidateId.toLowerCase());
    if (matched) {
      return { page: 'project-detail', project: matched, noteSlug: defaultNoteSlug, bookingToken: '', path: `/project/${matched.id}` };
    }
  }

  // If none matched, route directly to the 404 page
  return { page: '404', project: null, noteSlug: defaultNoteSlug, bookingToken: '', path: rawPath };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => getInitialLang());
  const { themeMode, isDark, setThemeMode } = useThemeMode();
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [expandedThought, setExpandedThought] = useState<string>('01');
  const [expandedService, setExpandedService] = useState<string>('01');
  const [expandedFaq, setExpandedFaq] = useState<string>('01');

  // Synchronous route initialization on first mount
  const [currentPage, setCurrentPage] = useState<PageType>(() => parseLocationFromUrl(getInitialLang()).page);
  const [activeProject, setActiveProject] = useState<Project | null>(() => parseLocationFromUrl(getInitialLang()).project);
  const [activeNoteSlug, setActiveNoteSlug] = useState<string>(() => parseLocationFromUrl(getInitialLang()).noteSlug);
  const [activeBookingToken, setActiveBookingToken] = useState<string>(() => parseLocationFromUrl(getInitialLang()).bookingToken);
  const [storePathname, setStorePathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/store'
  );
  const [isContactOpen, setIsContactOpen] = useState<boolean>(false);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const initial = parseLocationFromUrl(getInitialLang());
    if (initial.page !== 'home') return false;
    const hash = window.location.hash.toLowerCase().replace(/^#\/?/, '').trim();
    if (hash === 'projects' || hash === 'services' || hash === 'stats' || hash === 'faq') {
      return false;
    }
    return true;
  });
  const handleIntroComplete = useCallback(() => {
    setIsIntroActive(false);
  }, []);

  // Pure GPU-composited Notes shared-element transition state
  const [flipDimSlug, setFlipDimSlug] = useState<string | null>(null);
  const [noteTransitionSnapshot, setNoteTransitionSnapshot] = useState<NoteTransitionSnapshot | null>(null);
  const [noteTargetScrollY, setNoteTargetScrollY] = useState<number>(0);
  const noteTargetScrollYRef = useRef<number>(0);
  const flipReturnRef = useRef<{
    slug: string;
    returnPage: PageType;
    returnPath: string;
    returnScrollY: number;
  } | null>(null);
  const isFlipBusyRef = useRef<boolean>(false);
  const isFlipReturningRef = useRef<boolean>(false);
  const heroVisualRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  // Navbar entrance (slide in from y: -100%) + hide on scroll down / reappear on scroll up
  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl || prefersReducedMotion()) return;

    gsap.fromTo(
      headerEl,
      { yPercent: -120, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.85, ease: 'power4.out', clearProps: 'opacity' }
    );

    let lastY = window.scrollY || 0;
    let isHidden = false;
    let ticking = false;

    const updateNavbar = () => {
      ticking = false;
      const currentY = window.scrollY || 0;
      const delta = currentY - lastY;

      if (isMenuOpen || currentY < 60) {
        if (isHidden) {
          isHidden = false;
          gsap.to(headerEl, { yPercent: 0, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
        }
      } else if (delta > 8 && !isHidden) {
        isHidden = true;
        gsap.to(headerEl, { yPercent: -130, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      } else if (delta < -6 && isHidden) {
        isHidden = false;
        gsap.to(headerEl, { yPercent: 0, duration: 0.38, ease: 'power3.out', overwrite: 'auto' });
      }
      lastY = currentY;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateNavbar);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isMenuOpen]);

  // Firestore persistent site settings and portfolio projects
  const [siteSettings, setSiteSettings] = useState<SiteImageSettings | null>(null);
  const [firestoreProjects, setFirestoreProjects] = useState<Project[]>([]);

  const loadFirestoreData = async () => {
    try {
      const [settings, dbProjects] = await Promise.all([
        fetchSiteSettings(),
        fetchProjectsFromFirestore(),
      ]);
      if (settings) setSiteSettings(settings);
      if (dbProjects && dbProjects.length > 0) setFirestoreProjects(dbProjects);
    } catch (err) {
      console.debug('Firestore sync error:', err);
    }
  };

  useEffect(() => {
    loadFirestoreData();
  }, []);

  // Blinds Curtain Transition State
  const [blindsStage, setBlindsStage] = useState<BlindsTransitionStage>('idle');
  const [transitionTitle, setTransitionTitle] = useState<string>('jason');
  const pendingNavRef = useRef<NavigationTarget | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const blindsTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentPageRef = useRef<PageType>(currentPage);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  // Clean up any pending transition timer on unmount
  useEffect(() => {
    return () => {
      if (blindsTimerRef.current) {
        clearTimeout(blindsTimerRef.current);
      }
    };
  }, []);

  // Initialize uisfx global audio handlers & print console ASCII art easter egg
  useEffect(() => {
    setupGlobalUISFX();
    printConsoleEasterEgg();
  }, []);

  // Secret Badges & Easter Eggs state
  const { unlockedBadges, unlockedCount, totalCount, unlockBadge } = useSecretBadges();
  const [isThemeGlitching, setIsThemeGlitching] = useState<boolean>(false);
  const [isSpinMode, setIsSpinMode] = useState<boolean>(false);
  const [easterEggPopup, setEasterEggPopup] = useState<EasterEggPopupState>(null);
  const [isSecretBadgesOpen, setIsSecretBadgesOpen] = useState<boolean>(false);

  const themeSwitchTimestampsRef = useRef<number[]>([]);
  const themeGlitchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const themeGlitchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const themeModeRef = useRef<ThemeMode>(themeMode);
  const isThemeGlitchingRef = useRef<boolean>(false);
  const isSpinModeRef = useRef<boolean>(false);
  const arrowBufferRef = useRef<string[]>([]);
  const stopBufferRef = useRef<string>('');

  useEffect(() => {
    themeModeRef.current = themeMode;
  }, [themeMode]);

  useEffect(() => {
    isThemeGlitchingRef.current = isThemeGlitching;
  }, [isThemeGlitching]);

  useEffect(() => {
    isSpinModeRef.current = isSpinMode;
    if (typeof document === 'undefined') return;
    const prevHtmlOverflowX = document.documentElement.style.overflowX;
    const prevBodyOverflowX = document.body.style.overflowX;
    if (isSpinMode) {
      document.documentElement.style.overflowX = 'hidden';
      document.body.style.overflowX = 'hidden';
    } else {
      document.documentElement.style.overflowX = '';
      document.body.style.overflowX = '';
    }
    return () => {
      document.documentElement.style.overflowX = prevHtmlOverflowX;
      document.body.style.overflowX = prevBodyOverflowX;
    };
  }, [isSpinMode]);

  useEffect(() => {
    return () => {
      if (themeGlitchIntervalRef.current) clearInterval(themeGlitchIntervalRef.current);
      if (themeGlitchTimeoutRef.current) clearTimeout(themeGlitchTimeoutRef.current);
    };
  }, []);

  // Listen for console badge claim event (triggered by typing jayss.claim() in DevTools)
  useEffect(() => {
    const handleBadgeUnlocked = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: SecretBadgeId }>).detail;
      if (detail?.id === 'console_snooper') {
        try {
          uiSfx.playSwitch();
        } catch {}
        setEasterEggPopup({ type: 'console-unlocked', newlyUnlocked: true });
      }
    };
    window.addEventListener(SECRET_BADGE_UNLOCKED_EVENT, handleBadgeUnlocked);
    return () => window.removeEventListener(SECRET_BADGE_UNLOCKED_EVENT, handleBadgeUnlocked);
  }, []);

  const triggerThemeGlitch = useCallback(() => {
    if (isThemeGlitchingRef.current) return;
    setIsThemeGlitching(true);
    isThemeGlitchingRef.current = true;
    const newlyUnlocked = unlockBadge('theme_breaker');
    setEasterEggPopup({ type: 'theme-glitch', newlyUnlocked });

    try {
      uiSfx.playSwitch();
    } catch {}

    let flipDark = resolveThemeMode(themeModeRef.current) !== 'dark';
    applyThemeToDocument(flipDark ? 'dark' : 'light');

    if (themeGlitchIntervalRef.current) clearInterval(themeGlitchIntervalRef.current);
    if (themeGlitchTimeoutRef.current) clearTimeout(themeGlitchTimeoutRef.current);

    themeGlitchIntervalRef.current = setInterval(() => {
      flipDark = !flipDark;
      applyThemeToDocument(flipDark ? 'dark' : 'light');
    }, 95);

    themeGlitchTimeoutRef.current = setTimeout(() => {
      if (themeGlitchIntervalRef.current) {
        clearInterval(themeGlitchIntervalRef.current);
        themeGlitchIntervalRef.current = null;
      }
      themeGlitchTimeoutRef.current = null;
      applyThemeToDocument(resolveThemeMode(themeModeRef.current));
      setIsThemeGlitching(false);
      isThemeGlitchingRef.current = false;
      try {
        uiSfx.playPop();
      } catch {}
    }, THEME_GLITCH_DURATION_MS);
  }, [unlockBadge]);

  const handleThemeChangeWithEgg = useCallback(
    (nextMode: ThemeMode) => {
      const prevMode = themeModeRef.current;
      setThemeMode(nextMode);
      if (nextMode === prevMode || isThemeGlitchingRef.current) return;

      const now = Date.now();
      const recent = themeSwitchTimestampsRef.current.filter(
        (ts) => now - ts <= THEME_GLITCH_WINDOW_MS
      );
      recent.push(now);
      themeSwitchTimestampsRef.current = recent;

      if (recent.length >= THEME_GLITCH_THRESHOLD) {
        themeSwitchTimestampsRef.current = [];
        triggerThemeGlitch();
      }
    },
    [setThemeMode, triggerThemeGlitch]
  );

  // Global keyboard easter egg: ↑ ↑ ↓ → ← spins the page; type "stop" to stop
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target.isContentEditable
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Intercept View Source (Ctrl+U / Cmd+U / Cmd+Option+U) & Save Page (Ctrl+S / Cmd+S)
      // while intentionally keeping Inspect Element (F12, Ctrl+Shift+I/J/C, right-click) completely unlocked!
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;
      const lowerKey = (e.key || '').toLowerCase();
      if (isCtrlOrCmd && (lowerKey === 'u' || lowerKey === 's')) {
        e.preventDefault();
        e.stopPropagation();
        const newlyUnlocked = unlockBadge('source_hunter');
        setEasterEggPopup({ type: 'source-unlocked', newlyUnlocked });
        console.log(
          '%c[JAYSS.ID] Mau nyontek kode lewat Ctrl+U ya mwehehe! Inspect Element & F12 tetap bebas kok, ketik jayss.claim() juga bisa!',
          'color: #a78bfa; font-family: monospace; font-weight: bold; font-size: 11px;'
        );
        try {
          uiSfx.playSwitch();
        } catch {}
        return;
      }

      if (isSpinModeRef.current) {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          stopBufferRef.current = (stopBufferRef.current + e.key.toLowerCase()).slice(-4);
          if (stopBufferRef.current === 'stop') {
            stopBufferRef.current = '';
            setIsSpinMode(false);
            try {
              uiSfx.playPop();
            } catch {}
          }
        }
        return;
      }

      if (isEditableTarget(e.target)) return;

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        const nextBuffer = [...arrowBufferRef.current, e.key].slice(-SPIN_SEQUENCE.length);
        arrowBufferRef.current = nextBuffer;
        const matched =
          nextBuffer.length === SPIN_SEQUENCE.length &&
          SPIN_SEQUENCE.every((key, idx) => nextBuffer[idx] === key);
        if (matched) {
          arrowBufferRef.current = [];
          stopBufferRef.current = '';
          setIsSpinMode(true);
          const newlyUnlocked = unlockBadge('spin_master');
          setEasterEggPopup({ type: 'spin-unlocked', newlyUnlocked });
          try {
            uiSfx.playSwitch();
          } catch {}
        }
      } else {
        arrowBufferRef.current = [];
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unlockBadge]);

  const lenisRef = useRef<Lenis | null>(null);

  // Snapshot helper: captures exact viewport rects & crisp canvas dataURL with zero layout thrash
  const captureNoteSnapshot = useCallback(
    (slug: string, mode: 'open' | 'close'): NoteTransitionSnapshot | null => {
      const note = BLOG_NOTES.find((n) => n.slug === slug);
      if (!note) return null;
      const loc = getLocalizedNote(note, lang);

      const cardEl = document.querySelector<HTMLElement>(`[data-flip-id="note-card-${slug}"]`);
      const coverEl = document.querySelector<HTMLElement>(`[data-flip-id="note-cover-${slug}"]`);
      const titleEl = document.querySelector<HTMLElement>(`[data-flip-id="note-title-${slug}"]`);
      const dateEl = document.querySelector<HTMLElement>(`[data-flip-id="note-date-${slug}"]`);

      if (!cardEl || !coverEl || !titleEl || !dateEl) return null;

      const cRect = cardEl.getBoundingClientRect();
      const cvRect = coverEl.getBoundingClientRect();
      const tRect = titleEl.getBoundingClientRect();
      const dRect = dateEl.getBoundingClientRect();

      let coverDataUrl = '';
      const canvas = coverEl.querySelector('canvas');
      if (canvas) {
        try {
          coverDataUrl = canvas.toDataURL('image/png');
        } catch {}
      }

      const dark = document.documentElement.classList.contains('dark');
      const cardBg = mode === 'open' ? (dark ? '#141417' : '#F7F7F7') : dark ? '#09090b' : '#ffffff';

      return {
        mode,
        slug,
        title: loc.title,
        shortTitleLines: loc.stampTitle,
        dateLabel: loc.dateLabel,
        stampDate: note.stampDate,
        inkColor: note.inkColor,
        coverDataUrl,
        cardBg,
        isDark: dark,
        cardRect: { left: cRect.left, top: cRect.top, width: cRect.width, height: cRect.height },
        coverRect: { left: cvRect.left, top: cvRect.top, width: cvRect.width, height: cvRect.height },
        titleRect: { left: tRect.left, top: tRect.top, width: tRect.width, height: tRect.height },
        dateRect: { left: dRect.left, top: dRect.top, width: dRect.width, height: dRect.height },
      };
    },
    [lang]
  );

  // Instant 0ms shared-element opener -> redirects directly into real /notes/:slug page
  const openNoteWithFlip = useCallback(
    (slug: string, returnPage: PageType, returnPath: string) => {
      if (isFlipBusyRef.current) return;
      isFlipBusyRef.current = true;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const returnScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
      flipReturnRef.current = { slug, returnPage, returnPath, returnScrollY };

      lenisRef.current?.stop();

      const commitRoute = () => {
        setActiveNoteSlug(slug);
        setCurrentPage('notes-detail');
        currentPageRef.current = 'notes-detail';
        try {
          window.history.pushState(
            { page: 'notes-detail', noteSlug: slug, fromFlip: true, returnPage, returnPath },
            '',
            `/notes/${slug}`
          );
        } catch {}
      };

      if (prefersReducedMotion) {
        noteTargetScrollYRef.current = 0;
        setNoteTargetScrollY(0);
        commitRoute();
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          lenisRef.current?.scrollTo(0, { immediate: true });
          lenisRef.current?.start();
          isFlipBusyRef.current = false;
        });
        return;
      }

      const snapshot = captureNoteSnapshot(slug, 'open');
      noteTargetScrollYRef.current = 0;
      setNoteTargetScrollY(0);
      setNoteTransitionSnapshot(snapshot);
      commitRoute();

      if (!snapshot) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          lenisRef.current?.scrollTo(0, { immediate: true });
          lenisRef.current?.start();
          isFlipBusyRef.current = false;
        });
      }
    },
    [captureNoteSnapshot]
  );

  // Instant 0ms reverse closer -> glides back smoothly from /notes/:slug to exact card & scrollY
  const closeNoteWithFlip = useCallback(
    (viaPopState = false) => {
      const ret = flipReturnRef.current;
      if (!ret || isFlipBusyRef.current) return false;
      isFlipBusyRef.current = true;
      isFlipReturningRef.current = true;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      lenisRef.current?.stop();

      const restoreUrl = () => {
        try {
          if (!viaPopState) {
            if (window.history.state?.fromFlip) {
              window.history.back();
            } else {
              window.history.replaceState({ page: ret.returnPage }, '', ret.returnPath);
            }
          }
        } catch {}
      };

      const snapshot = prefersReducedMotion ? null : captureNoteSnapshot(ret.slug, 'close');
      flipReturnRef.current = null;
      noteTargetScrollYRef.current = ret.returnScrollY;
      setNoteTargetScrollY(ret.returnScrollY);
      setFlipDimSlug(prefersReducedMotion ? null : ret.slug);
      setNoteTransitionSnapshot(snapshot);
      setCurrentPage(ret.returnPage);
      currentPageRef.current = ret.returnPage;
      restoreUrl();

      if (!snapshot) {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: ret.returnScrollY, behavior: 'instant' });
          lenisRef.current?.scrollTo(ret.returnScrollY, { immediate: true });
          setFlipDimSlug(null);
          lenisRef.current?.start();
          isFlipBusyRef.current = false;
          isFlipReturningRef.current = false;
        });
      } else {
        // Release sibling subtle blur smoothly in parallel with card landing
        window.setTimeout(() => setFlipDimSlug(null), 110);
      }

      return true;
    },
    [captureNoteSnapshot]
  );

  const handleNoteTransitionComplete = useCallback(() => {
    const finalY = noteTargetScrollYRef.current;
    setNoteTransitionSnapshot(null);
    setFlipDimSlug(null);
    window.scrollTo({ top: finalY, behavior: 'instant' });
    lenisRef.current?.scrollTo(finalY, { immediate: true });
    lenisRef.current?.start();
    isFlipBusyRef.current = false;
    isFlipReturningRef.current = false;
    window.dispatchEvent(new Event('page-transition-complete'));
  }, []);

  // Motion Curtain Blinds safe navigation helper
  const navigateTo = (
    page: PageType,
    targetPath?: string,
    options?: {
      project?: Project | null;
      noteSlug?: string;
      bookingToken?: string;
      callback?: () => void;
      skipHistory?: boolean;
    }
  ) => {
    // Prevent overlapping transitions if a transition is already in flight
    if (isTransitioningRef.current || blindsStage !== 'idle') {
      return;
    }

    // Clear any pending Notes transition state when navigating elsewhere via blinds
    flipReturnRef.current = null;
    setNoteTransitionSnapshot(null);
    isFlipBusyRef.current = false;
    isFlipReturningRef.current = false;
    setFlipDimSlug(null);
    lenisRef.current?.start();

    // If already on the requested page with no project/note/booking change or special callback
    if (
      page === currentPageRef.current &&
      !options?.project &&
      (!options?.noteSlug || options.noteSlug === activeNoteSlug) &&
      (options?.bookingToken === undefined || options.bookingToken === activeBookingToken) &&
      !options?.callback
    ) {
      if (page === 'store' && targetPath && typeof window !== 'undefined') {
        if (window.location.pathname !== targetPath) {
          window.history.pushState({ page: 'store' }, '', targetPath);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
      }
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { duration: 1.2 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    // Set transition label for the blinds center indicator
    let title = 'jason';
    if (options?.project) {
      title = options.project.title;
    } else if (page === 'aboutme') {
      title = 'about me';
    } else if (page === 'projects') {
      title = 'selected works';
    } else if (page === 'contact') {
      title = 'get in touch';
    } else if (page === 'book') {
      title = 'book meeting';
    } else if (page === 'admin-bookings') {
      title = 'admin bookings';
    } else if (page === 'bio') {
      title = 'bio';
    } else if (page === 'store') {
      title = 'store';
    } else if (page === 'notes') {
      title = 'notes';
    } else if (page === 'notes-detail') {
      const targetNote = BLOG_NOTES.find((n) => n.slug === options?.noteSlug);
      title = targetNote ? getLocalizedNote(targetNote, lang).title : 'notes';
    } else if (page === 'home') {
      title = 'jason';
    } else if (page === '404') {
      title = '404 not found';
    }
    setTransitionTitle(title);

    pendingNavRef.current = {
      page,
      targetPath,
      project: options?.project,
      noteSlug: options?.noteSlug,
      bookingToken: options?.bookingToken,
      callback: options?.callback,
      skipHistory: options?.skipHistory,
    };
    isTransitioningRef.current = true;

    try {
      uiSfx.playSwitch();
    } catch {}

    // Trigger blinds closing animation across the screen
    setBlindsStage('closing');
  };

  // Called when all curtain blinds have fully closed over the screen
  const handleBlindsClosed = useCallback(() => {
    const pending = pendingNavRef.current;
    if (pending) {
      setCurrentPage(pending.page);
      currentPageRef.current = pending.page;
      if (pending.project !== undefined) {
        setActiveProject(pending.project);
      }
      if (pending.noteSlug) {
        setActiveNoteSlug(pending.noteSlug);
      }
      if (pending.bookingToken !== undefined) {
        setActiveBookingToken(pending.bookingToken);
      }
      if (pending.page === 'store') {
        setStorePathname(pending.targetPath || '/store');
      }
      if (pending.callback) {
        pending.callback();
      }

      // Reset scroll position instantaneously behind the curtains
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      }
      window.scrollTo({ top: 0, behavior: 'instant' });

      // Update browser history URL
      if (!pending.skipHistory) {
        try {
          let path = pending.targetPath;
          if (!path) {
            if (pending.page === 'home') path = '/';
            else if (pending.page === 'aboutme') path = '/aboutme';
            else if (pending.page === 'projects') path = '/projects';
            else if (pending.page === 'contact') path = '/contact';
            else if (pending.page === 'bio') path = '/bio';
            else if (pending.page === 'store') path = '/store';
            else if (pending.page === 'notes') path = '/notes';
            else if (pending.page === 'notes-detail') {
              path = `/notes/${pending.noteSlug || BLOG_NOTES[0].slug}`;
            } else if (pending.page === 'book') {
              path = pending.bookingToken ? `/book/${pending.bookingToken}` : '/book';
            } else if (pending.page === 'admin-bookings') {
              path = '/admin/bookings';
            } else if (pending.page === '404') path = '/404';
            else if (pending.page === 'project-detail' && pending.project) path = `/project/${pending.project.id}`;
            else path = `/${pending.page}`;
          }

          if (window.location.pathname !== path) {
            window.history.pushState(
              { page: pending.page, projectId: pending.project?.id, noteSlug: pending.noteSlug },
              '',
              path
            );
          }
        } catch {}
      }
    }

    if (blindsTimerRef.current) {
      clearTimeout(blindsTimerRef.current);
    }

    blindsTimerRef.current = setTimeout(() => {
      setBlindsStage('opening');
    }, 16);
  }, []);

  // Called when all curtain blinds have fully opened and revealed the new page
  const handleBlindsOpened = useCallback(() => {
    if (blindsTimerRef.current) {
      clearTimeout(blindsTimerRef.current);
      blindsTimerRef.current = null;
    }
    setBlindsStage('idle');
    isTransitioningRef.current = false;
    pendingNavRef.current = null;
  }, []);

  // Keep storePathname synced with browser back/forward and StorePage internal navigation
  useEffect(() => {
    const syncStorePath = (e?: Event) => {
      const customPath = (e as CustomEvent<{ path?: string }>)?.detail?.path;
      setStorePathname(customPath || window.location.pathname);
    };
    window.addEventListener('jayss:store-route-change', syncStorePath);
    window.addEventListener('popstate', syncStorePath);
    return () => {
      window.removeEventListener('jayss:store-route-change', syncStorePath);
      window.removeEventListener('popstate', syncStorePath);
    };
  }, []);

  // Hash, Path, and Popstate route listener (Handles back/forward browser navigation & hash links)
  useEffect(() => {
    const handlePopState = () => {
      // Ignore synthetic popstate fired by closeNoteWithFlip itself
      if (isFlipReturningRef.current) return;

      // If returning from a Flip-opened note page via browser Back, reverse Flip back to saved card & scrollY
      if (currentPageRef.current === 'notes-detail' && flipReturnRef.current) {
        closeNoteWithFlip(true);
        return;
      }

      const { page, project, noteSlug, bookingToken } = parseLocationFromUrl(lang);

      if (
        page !== currentPageRef.current ||
        (page === 'project-detail' && project?.id !== activeProject?.id) ||
        (page === 'notes-detail' && noteSlug !== activeNoteSlug) ||
        (page === 'book' && bookingToken !== activeBookingToken)
      ) {
        setCurrentPage(page);
        currentPageRef.current = page;
        setActiveProject(project);
        setActiveNoteSlug(noteSlug);
        setActiveBookingToken(bookingToken);

        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { immediate: true });
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [lang, activeProject, activeNoteSlug, closeNoteWithFlip]);

  // Initialize Ultra-Smooth Inertia Scrolling (Lenis) synced tightly to GSAP ScrollTrigger ticker
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.15,
      infinite: false,
    });
    lenisRef.current = lenis;

    // Immediately stop Lenis and pin viewport at top if intro is running on home page
    if (currentPage === 'home' && isIntroActive) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      lenis.scrollTo(0, { immediate: true });
      lenis.stop();
    }

    lenis.on('scroll', ScrollTrigger.update);

    const onGsapTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onGsapTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onGsapTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Synchronize Lenis scroll locking with intro completion
  useEffect(() => {
    if (currentPage === 'home' && isIntroActive) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      lenisRef.current?.scrollTo(0, { immediate: true });
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [currentPage, isIntroActive]);

  // Scroll-scrubbed scale & fade on the Hero visual container (deferred until intro finishes)
  useLayoutEffect(() => {
    if (currentPage !== 'home') return;

    const heroSection = document.getElementById('hero');
    const visualEl = heroVisualRef.current;
    if (!heroSection || !visualEl) return;

    if (isIntroActive) {
      gsap.set(visualEl, { scale: 1, opacity: 1, yPercent: 0, clearProps: 'transform' });
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      gsap.set(visualEl, { scale: 1, opacity: 1, yPercent: 0, clearProps: 'transform' });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        visualEl,
        { scale: 1, opacity: 1, yPercent: 0 },
        {
          scale: 0.88,
          opacity: 0.12,
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSection,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );
    }, heroSection);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
    };
  }, [currentPage, lang, isIntroActive]);

  const [footerProgress, setFooterProgress] = useState(0);

  useEffect(() => {
    let ticking = false;

    const updateFooterProgress = () => {
      ticking = false;
      const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight || 0;
      const clientHeight = document.documentElement.clientHeight || window.innerHeight || 0;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;

      const totalScrollable = scrollHeight - clientHeight;
      if (totalScrollable <= 0) {
        setFooterProgress(1);
        return;
      }

      const threshold = 550; // Reveal progress tracks across the last 550px of scroll
      const remainingScroll = totalScrollable - scrollTop;

      if (remainingScroll < threshold) {
        const p = 1 - remainingScroll / threshold;
        setFooterProgress(Math.max(0, Math.min(1, p)));
      } else {
        setFooterProgress(0);
      }
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateFooterProgress);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    let unsubLenis: (() => void) | undefined;
    if (lenisRef.current) {
      unsubLenis = lenisRef.current.on('scroll', handleScroll);
    }

    updateFooterProgress();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (unsubLenis) unsubLenis();
    };
  }, [currentPage]);

  const toggleSound = () => {
    const active = ambientSound.toggle();
    setIsAudioPlaying(active);
  };

  // Immediately synchronize document language, full SEO title, description, canonical URL, OpenGraph, Twitter Card, and robots meta tags
  useEffect(() => {
    document.documentElement.lang = lang;

    let routePath = '/';
    if (currentPage === 'projects') {
      routePath = '/projects';
    } else if (currentPage === 'project-detail' && activeProject) {
      routePath = `/project/${activeProject.id}`;
    } else if (currentPage === 'aboutme') {
      routePath = '/aboutme';
    } else if (currentPage === 'contact') {
      routePath = '/contact';
    } else if (currentPage === 'bio') {
      routePath = '/bio';
    } else if (currentPage === 'store') {
      routePath =
        storePathname ||
        (typeof window !== 'undefined' ? window.location.pathname : '/store') ||
        '/store';
    } else if (currentPage === 'notes') {
      routePath = '/notes';
    } else if (currentPage === 'notes-detail') {
      routePath = `/notes/${activeNoteSlug || BLOG_NOTES[0].slug}`;
    } else if (currentPage === 'book') {
      routePath = activeBookingToken ? `/book/${activeBookingToken}` : '/book';
    } else if (currentPage === 'admin-bookings') {
      routePath = '/admin/bookings';
    } else if (currentPage === '404') {
      routePath = '/404';
    }

    const meta = getRouteSeoMeta(routePath, lang, activeProject);
    const canonicalUrl = `${SITE_URL}${meta.canonicalPath}`;

    // Always apply full descriptive title immediately (SEO-safe for crawlers and bookmarks)
    document.title = meta.title;

    const setMetaTag = (selector: string, attrName: 'name' | 'property', attrValue: string, content: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const setLinkTag = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`);
      if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        document.head.appendChild(el);
      }
      el.setAttribute('href', href);
    };

    setMetaTag('meta[name="title"]', 'name', 'title', meta.title);
    setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    setMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots);
    setMetaTag('meta[name="googlebot"]', 'name', 'googlebot', meta.robots);
    setMetaTag('meta[name="bingbot"]', 'name', 'bingbot', meta.robots);

    setLinkTag('canonical', canonicalUrl);

    setMetaTag('meta[property="og:type"]', 'property', 'og:type', meta.ogType);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', meta.ogImage);
    setMetaTag('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', meta.ogImage);
    setMetaTag('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.ogImageAlt);
    setMetaTag('meta[property="og:locale"]', 'property', 'og:locale', getOgLocale(lang));

    setMetaTag('meta[name="twitter:url"]', 'name', 'twitter:url', canonicalUrl);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', meta.ogImage);
    setMetaTag('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', meta.ogImageAlt);
  }, [lang, currentPage, activeProject, activeNoteSlug, activeBookingToken, storePathname]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el && lenisRef.current) {
      lenisRef.current.scrollTo(el, {
        offset: -60,
        duration: 1.6,
        easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      });
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const t = TRANSLATIONS[lang];
  const baseProjects = getProjectsData(lang);

  const currentProjects: Project[] = useMemo(() => {
    let list: Project[] = [];
    if (firestoreProjects.length > 0) {
      const mapped = firestoreProjects.map((p) => {
        const fallback = baseProjects.find((bp) => bp.id === p.id);
        return {
          ...fallback,
          ...p,
          title: p.title || fallback?.title || p.id,
          category: p.category || fallback?.category || 'Project',
          description: p.description || fallback?.description || '',
          summary: (p as any).summary || fallback?.summary || '',
          imageUrl: p.imageUrl || fallback?.imageUrl || '',
        };
      });
      const missingBase = baseProjects.filter(
        (bp) => !mapped.some((mp) => mp.id.toLowerCase() === bp.id.toLowerCase())
      );
      list = [...mapped, ...missingBase];
    } else {
      list = baseProjects;
    }

    // Apply any site image settings overrides
    return list.map((p) => {
      if (p.id === 'zylo' && siteSettings?.zyloImage) return { ...p, imageUrl: siteSettings.zyloImage };
      if (p.id === 'trufin' && siteSettings?.trufinImage) return { ...p, imageUrl: siteSettings.trufinImage };
      if (p.id === 'krigstudio' && siteSettings?.krigstudioImage) return { ...p, imageUrl: siteSettings.krigstudioImage };
      return p;
    });
  }, [firestoreProjects, baseProjects, siteSettings]);

  const currentPrinciples = getPrinciplesList(lang);
  const currentPhilosophy = getPhilosophyData(lang);
  const currentServices = getServicesData(lang);
  const currentStats = getStatsData(lang);
  const currentFaq = getFaqData(lang);
  const localizedActiveProject = activeProject ? (currentProjects.find((p) => p.id === activeProject.id) || activeProject) : null;

  return (
    <>
    <div
      id="page-transition-viewport"
      className={`min-h-screen bg-white dark:bg-[#09090b] text-[#121212] dark:text-zinc-100 font-sans selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-zinc-950 transition-colors duration-200 relative ${
        isSpinMode ? 'easter-egg-spinning' : ''
      }`}
    >
      <MotionSystem pageKey={`${currentPage}-${activeProject?.id || ''}-${currentPage === 'notes-detail' ? activeNoteSlug : ''}`} lang={lang} />
      <CustomCursor />
      {/* ------------------------------------------------------------- */}
      {/* TOP FLOATING / STICKY HEADER (UNIFIED CENTERED PILL) */}
      {/* ------------------------------------------------------------- */}
      <header ref={headerRef} className="fixed top-0 left-0 right-0 z-40 px-4 sm:px-8 py-3.5 sm:py-5 flex items-center justify-center pointer-events-none will-change-transform">
        <div className="flex justify-center">
          <MorphingMenu
            isOpen={isMenuOpen}
            setIsOpen={setIsMenuOpen}
            lang={lang}
            onSelectLang={setLang}
            themeMode={themeMode}
            onChangeTheme={handleThemeChangeWithEgg}
            unlockedBadgeCount={unlockedCount}
            totalBadgeCount={totalCount}
            onOpenSecretBadges={() => setIsSecretBadgesOpen(true)}
            isAudioPlaying={isAudioPlaying}
            onToggleAudio={toggleSound}
            onOpenContact={() => {
              navigateTo('contact');
              setIsMenuOpen(false);
            }}
            onOpenStory={() => {
              navigateTo('aboutme');
              setIsMenuOpen(false);
            }}
            onOpenNotes={() => {
              navigateTo('notes', '/notes');
              setIsMenuOpen(false);
            }}
            onOpenBio={() => {
              navigateTo('bio');
              setIsMenuOpen(false);
            }}
            onOpenStore={() => {
              navigateTo('store');
              setIsMenuOpen(false);
            }}
            onOpenStorePath={(path) => {
              navigateTo('store', path);
              setIsMenuOpen(false);
            }}
            isStoreActive={currentPage === 'store'}
            onScrollTo={(id) => {
              if (id === 'projects') {
                navigateTo('projects');
              } else if (id === 'home') {
                navigateTo('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                navigateTo('home');
                setTimeout(() => {
                  scrollToSection(id);
                }, 100);
              }
            }}
            menuLabel={t.menu}
          />
        </div>
      </header>

      {/* ------------------------------------------------------------- */}
      {/* MAIN CONTENT LAYER (SLIDES UP OVER STICKY FOOTER REVEAL) */}
      {/* ------------------------------------------------------------- */}
      <div id="page-transition-content" className={`relative z-10 bg-white dark:bg-[#09090b] min-h-screen transition-colors duration-200 ${currentPage === '404' ? 'pb-0 flex flex-col justify-center' : 'pb-16'}`}>
        <Suspense fallback={<div className="min-h-screen bg-white dark:bg-[#09090b]" />}>
          {currentPage === 'home' ? (
            <>
              {/* ------------------------------------------------------------- */}
              {/* HERO SECTION */}
              {/* ------------------------------------------------------------- */}
              <Intro
                lang={lang}
                photoSrc="/profile-3.webp"
                isAudioPlaying={isAudioPlaying}
                onToggleAudio={toggleSound}
                heroVisualRef={heroVisualRef}
                skipIntro={!isIntroActive}
                onIntroComplete={handleIntroComplete}
              />

      {/* ------------------------------------------------------------- */}
      {/* ABOUT / INTRO SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="about" className="relative z-20 pt-8 pb-6 sm:pb-8 px-6 sm:px-10 max-w-5xl mx-auto mt-24 sm:mt-32 md:mt-36 mb-0">
        <ScrollReveal distance={28}>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-6 md:gap-8 items-center">
            {/* Left Column: [hey, i'm] [steward jason liuwindra] */}
            <div className="justify-self-center md:justify-self-start text-center md:text-left">
              <div className="space-y-0.5 font-mono-code text-[11px] sm:text-xs leading-snug tracking-tight">
                <div className="text-zinc-900 dark:text-zinc-100 font-semibold">[{t.heyIm}]</div>
                <div className="text-zinc-500 dark:text-zinc-400 font-normal">{t.nameBracket}</div>
              </div>
            </div>

            {/* Center Column: Geometrically Centered Portrait Photo */}
            <div className="justify-self-center flex justify-center">
              <div className="w-32 h-44 sm:w-36 sm:h-48 rounded-none bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                <div data-parallax-media="true" className="w-full h-full will-change-transform">
                  <ImageTooltip isMe={true} lang={lang} className="w-full h-full">
                    <ShutterRevealImage
                      src={siteSettings?.aboutImage || "/profile-2.webp"}
                      srcSet={undefined}
                      sizes="(max-width: 640px) 128px, 144px"
                      width={144}
                      height={192}
                      alt="Steward Jason Liuwindra selfie"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover hover:scale-[1.04] transition-transform duration-700"
                    />
                  </ImageTooltip>
                </div>
              </div>
            </div>

            {/* Right Column: Statement */}
            <div className="justify-self-center md:justify-self-end text-center md:text-left">
              <p
                data-aos="fade-up"
                data-explanatory="true"
                className="text-[11px] sm:text-xs text-zinc-600 dark:text-zinc-400 leading-[1.55] font-normal max-w-[240px]"
              >
                {t.introRole}
              </p>
            </div>
          </div>
        </ScrollReveal>

        {/* MINIMAL EDITORIAL QUOTE & MY STORY */}
        <AnimatedQuote
          text={t.quoteCenter}
          subText={t.quoteSub}
          onOpenStory={() => navigateTo('aboutme')}
          myStoryLabel={t.myStory}
          className="mt-32 sm:mt-40 md:mt-44 mb-8 sm:mb-10"
        />
      </section>

      {/* ------------------------------------------------------------- */}
      {/* NUSANTARA 3D PIXELATED GLOBE (BELOW MY STORY) */}
      {/* ------------------------------------------------------------- */}
      <NusantaraGlobeSection lang={lang} isDark={isDark} onAction={() => navigateTo('projects')} />

      {/* ------------------------------------------------------------- */}
      {/* PROJECTS SHOWCASE SECTION (PINNED HORIZONTAL ON DESKTOP) */}
      {/* ------------------------------------------------------------- */}
      <ProjectsHorizontalSection
        projects={currentProjects}
        lang={lang}
        label={t.selectedWorksLabel || '[selected works]'}
        onSelectProject={(project) => {
          navigateTo('project-detail', undefined, { project });
        }}
      />

      {/* ------------------------------------------------------------- */}
      {/* WHY DO PEOPLE ACT THAT WAY? (DASHED FRAME INTERLUDE) */}
      {/* ------------------------------------------------------------- */}
      <WhyDoPeopleActSection lang={lang} />

      {/* ------------------------------------------------------------- */}
      {/* PRINCIPLES SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="principles" className="pt-2 pb-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto mt-0 mb-12 text-left">
        <ScrollReveal distance={28}>
          <h2
            data-split-heading="true"
            aria-label={t.principlesLabel}
            className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 mb-6 tracking-wide text-left"
          >
            {t.principlesLabel}
          </h2>
          <div className="space-y-3 sm:space-y-4 text-xs sm:text-[13.5px] text-zinc-800 dark:text-zinc-200 font-normal leading-relaxed text-left">
            {currentPrinciples.map((principle, index) => (
              <div key={index} data-aos="fade-up" data-aos-delay={Math.min(index * 80, 400)}>
                <EncryptedPrinciple text={principle} lang={lang} />
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* THOUGHT SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="thought" className="py-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto my-12 text-left">
        <ScrollReveal distance={28}>
          <h2
            data-split-heading="true"
            aria-label={t.thoughtLabel}
            className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 mb-6 tracking-wide text-left"
          >
            {t.thoughtLabel}
          </h2>

          <div className="space-y-8 text-left">
            <p data-aos="fade-up" className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed text-left">
              {t.thoughtIntro}
            </p>

            <div className="space-y-4 pt-4 text-left">
              {currentPhilosophy.map((item, idx) => {
                const isExpanded = expandedThought === item.number;
                return (
                  <div
                    key={item.number}
                    data-aos="fade-up"
                    data-aos-delay={Math.min(idx * 80, 400)}
                    className="border-b border-zinc-100 dark:border-zinc-800/80 pb-4 transition-colors"
                  >
                    <button
                      onClick={() => setExpandedThought(isExpanded ? '' : item.number)}
                      className="flex items-baseline gap-4 w-full text-left group cursor-pointer py-1"
                      aria-expanded={isExpanded}
                    >
                      <span className={`text-xs sm:text-[13px] font-mono-code transition-colors duration-300 ${
                        isExpanded ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-200'
                      }`}>
                        {item.number}
                      </span>
                      <span className={`text-lg sm:text-xl font-bold tracking-tight transition-all duration-300 ${
                        isExpanded ? 'text-black dark:text-white translate-x-1' : 'text-zinc-800 dark:text-zinc-200 group-hover:text-black dark:group-hover:text-white group-hover:translate-x-0.5'
                      }`}>
                        {item.title}
                      </span>
                    </button>

                    {/* Smooth CSS Grid Accordion Transition */}
                    <div
                      className="grid transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden"
                      style={{
                        gridTemplateRows: isExpanded ? '1fr' : '0fr',
                        opacity: isExpanded ? 1 : 0,
                      }}
                    >
                      <div className="min-h-0 pl-8 sm:pl-9 space-y-1.5 pt-2">
                        <p className={`text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 italic transition-all duration-500 delay-75 ${
                          isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                        }`}>
                          {item.headline}
                        </p>
                        <p className={`text-xs sm:text-[12.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1 transition-all duration-500 delay-100 ${
                          isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                        }`}>
                          {item.content}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* CURVED PATH MARQUEE (VISUAL CURATION) */}
      {/* ------------------------------------------------------------- */}
      <ScrollReveal distance={28}>
        <VisualCurationMarquee lang={lang} />
      </ScrollReveal>

      {/* ------------------------------------------------------------- */}
      {/* SKILLS VELOCITY MARQUEE (SCROLL-VELOCITY DRIVEN) */}
      {/* ------------------------------------------------------------- */}
      <SkillsVelocityMarquee lang={lang} />

      {/* ------------------------------------------------------------- */}
      {/* SERVICES SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="services" className="pt-12 pb-6 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto mt-12 mb-0 text-left">
        <ScrollReveal distance={28}>
          <h2
            data-split-heading="true"
            aria-label={t.servicesLabel}
            className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 mb-6 tracking-wide text-left"
          >
            {t.servicesLabel}
          </h2>

          <div className="space-y-8 text-left">
            <p data-aos="fade-up" className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed text-left">
              {t.servicesIntro}
            </p>

            <div className="space-y-4 pt-4">
              {currentServices.map((service, idx) => {
                const isExpanded = expandedService === service.number;
                return (
                  <div
                    key={service.number}
                    data-aos="fade-up"
                    data-aos-delay={Math.min(idx * 80, 400)}
                    className="border-b border-zinc-100 dark:border-zinc-800/80 pb-4 transition-colors"
                  >
                    <button
                      onClick={() => setExpandedService(isExpanded ? '' : service.number)}
                      className="flex items-baseline justify-between w-full text-left group cursor-pointer py-1"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex items-baseline gap-4">
                        <span className={`text-xs sm:text-[13px] font-mono-code transition-colors duration-300 ${
                          isExpanded ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-200'
                        }`}>
                          {service.number}
                        </span>
                        <span className={`text-lg sm:text-xl font-bold tracking-tight transition-all duration-300 ${
                          isExpanded ? 'text-black dark:text-white translate-x-1' : 'text-zinc-800 dark:text-zinc-200 group-hover:text-black dark:group-hover:text-white group-hover:translate-x-0.5'
                        }`}>
                          {service.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 hidden sm:inline-block">
                        [{service.category}]
                      </span>
                    </button>

                    {/* Smooth CSS Grid Accordion Transition */}
                    <div
                      className="grid transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden"
                      style={{
                        gridTemplateRows: isExpanded ? '1fr' : '0fr',
                        opacity: isExpanded ? 1 : 0,
                      }}
                    >
                      <div className="min-h-0 pl-8 sm:pl-9 space-y-3 pt-2">
                        <p className={`text-xs sm:text-[12.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed transition-all duration-500 delay-75 ${
                          isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                        }`}>
                          {service.description}
                        </p>

                        {/* Deliverables tags */}
                        <div className={`flex flex-wrap gap-2 pt-1 transition-all duration-500 delay-100 ${
                          isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                        }`}>
                          {service.deliverables.map((item) => (
                            <span
                              key={item}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[11px] font-mono-code text-zinc-700 dark:text-zinc-300"
                            >
                              <span className="w-1 h-1 rounded-full bg-zinc-400 dark:bg-zinc-500"></span>
                              <span>{item}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4">
              <button
                data-magnetic="true"
                onClick={() => {
                  navigateTo('contact');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-200 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white text-xs font-medium transition-all shadow-xs active:scale-95 cursor-pointer lowercase"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100"></span>
                <span>{t.discussProject}</span>
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* FEATURE CARDS (WHAT I DO) SECTION */}
      {/* ------------------------------------------------------------- */}
      <FeatureCardsSection
        lang={lang}
        onNavigateToContact={() => navigateTo('contact')}
      />

      {/* ------------------------------------------------------------- */}
      {/* STATS & IMPACT IN NUMBERS SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="stats" className="pt-4 pb-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto mt-2 mb-12 text-left">
        <ScrollReveal distance={28}>
          <h2
            data-split-heading="true"
            aria-label={t.statsLabel}
            className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 mb-6 tracking-wide text-left"
          >
            {t.statsLabel}
          </h2>

          <div className="space-y-8 text-left">
            <p data-aos="fade-up" className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed text-left">
              {t.statsIntro}
            </p>

            {/* Stats Metric Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-left">
              {currentStats.map((stat, idx) => (
                <div
                  key={stat.number + stat.label}
                  data-aos="fade-up"
                  data-aos-delay={Math.min(idx * 80, 400)}
                >
                  <AnimatedStatCard stat={stat} idx={idx} />
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* NOTES SECTION (BEFORE FAQ) */}
      {/* ------------------------------------------------------------- */}
      <section id="notes" className="py-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto my-12 text-left">
        <ScrollReveal distance={28}>
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2
              data-split-heading="true"
              aria-label={lang === 'id' ? '[catatan]' : lang === 'de' ? '[notizen]' : lang === 'ja' ? '[ノート]' : '[notes]'}
              className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 tracking-wide text-left lowercase"
            >
              {lang === 'id' ? '[catatan]' : lang === 'de' ? '[notizen]' : lang === 'ja' ? '[ノート]' : '[notes]'}
            </h2>
            <button
              type="button"
              data-magnetic="true"
              onClick={() => {
                uiSfx.playClick();
                navigateTo('notes', '/notes');
              }}
              className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-mono-code text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white editorial-link transition-colors cursor-pointer lowercase whitespace-nowrap"
            >
              <span>
                {lang === 'id'
                  ? 'lihat semua'
                  : lang === 'de'
                  ? 'alle ansehen'
                  : lang === 'ja'
                  ? 'すべて見る'
                  : 'view all'}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-7 text-left">
            <p data-aos="fade-up" className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed text-left">
              {lang === 'id'
                ? 'catatan singkat tentang rasa desain, friksi yang disengaja, dan keputusan craft di balik setiap karya.'
                : lang === 'de'
                ? 'kurze notizen über gestaltungsurteil, bewusste reibung und handwerkliche entscheidungen hinter der arbeit.'
                : lang === 'ja'
                ? 'デザインの判断軸や意図的な摩擦、制作の裏側にあるクラフトについての短いノート。'
                : 'short essays on design judgment, intentional friction, and the craft decisions behind the work.'}
            </p>

            <NotesStampSheet
              notes={BLOG_NOTES.slice(0, 4)}
              lang={lang}
              maxCols={2}
              activeFlipSlug={flipDimSlug}
              onSelectNote={(slug) => {
                openNoteWithFlip(slug, 'home', '/');
              }}
            />
          </div>
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* FAQ SECTION */}
      {/* ------------------------------------------------------------- */}
      <section id="faq" className="py-12 px-6 sm:px-12 max-w-xl sm:max-w-2xl mx-auto my-12 text-left">
        <ScrollReveal distance={28}>
          <h2
            data-split-heading="true"
            aria-label={t.faqLabel}
            className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 mb-6 tracking-wide text-left"
          >
            {t.faqLabel}
          </h2>

          <div className="space-y-8 text-left">
            <p data-aos="fade-up" className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed text-left">
              {t.faqIntro}
            </p>

            <div className="space-y-4 pt-4 text-left">
              {currentFaq.map((faqItem, idx) => {
                const isExpanded = expandedFaq === faqItem.number;
                return (
                  <div
                    key={faqItem.number}
                    data-aos="fade-up"
                    data-aos-delay={Math.min(idx * 80, 400)}
                    className="border-b border-zinc-100 dark:border-zinc-800/80 pb-4 transition-colors"
                  >
                    <button
                      onClick={() => {
                        uiSfx.playPop();
                        setExpandedFaq(isExpanded ? '' : faqItem.number);
                      }}
                      className="flex items-baseline justify-between w-full text-left group cursor-pointer py-1"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex items-baseline gap-4">
                        <span className={`text-xs sm:text-[13px] font-mono-code transition-colors duration-300 ${
                          isExpanded ? 'text-zinc-900 dark:text-zinc-100 font-semibold' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-800 dark:group-hover:text-zinc-200'
                        }`}>
                          {faqItem.number}
                        </span>
                        <span className={`text-base sm:text-lg font-bold tracking-tight lowercase transition-all duration-300 ${
                          isExpanded ? 'text-black dark:text-white translate-x-1' : 'text-zinc-800 dark:text-zinc-200 group-hover:text-black dark:group-hover:text-white group-hover:translate-x-0.5'
                        }`}>
                          {faqItem.question}
                        </span>
                      </div>
                      <span
                        data-gsap-custom="true"
                        className={`text-xs font-mono-code shrink-0 ml-4 transition-colors duration-200 ${
                          isExpanded ? 'text-zinc-900 dark:text-zinc-100 font-bold' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-200'
                        }`}
                      >
                        {isExpanded ? '[-]' : '[+]'}
                      </span>
                    </button>

                    {/* Smooth CSS Grid Accordion Transition */}
                    <div
                      className="grid transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden"
                      style={{
                        gridTemplateRows: isExpanded ? '1fr' : '0fr',
                        opacity: isExpanded ? 1 : 0,
                      }}
                    >
                      <div className="min-h-0 pl-8 sm:pl-9 space-y-3 pt-2">
                        <p className={`text-xs sm:text-[12.5px] text-zinc-600 dark:text-zinc-400 leading-relaxed transition-all duration-500 delay-75 ${
                          isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                        }`}>
                          {faqItem.answer}
                        </p>

                        {faqItem.tags && (
                          <div className={`flex flex-wrap gap-1.5 pt-1 transition-all duration-500 delay-100 ${
                            isExpanded ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                          }`}>
                            {faqItem.tags.map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ScrollReveal>

        {/* Ask the Cloud — Gemini AI Portfolio Assistant (Independent Section Reveal) */}
        <ScrollReveal distance={28}>
          <AskTheCloud lang={lang} />
        </ScrollReveal>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* NOT THE END / EDITORIAL STATEMENT + CURSOR TRAIL SECTION */}
      {/* ------------------------------------------------------------- */}
      <CursorTrailCtaSection id="not-the-end">
        <ScrollReveal distance={28}>
          <div className="space-y-7 sm:space-y-9">
            <div className="text-[12px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono-code lowercase tracking-wider">
              {t.buildTag || '[not the end]'}
            </div>

            <InteractiveBrandName
              shortName={t.buildBrand || 'jason'}
              fullName={t.buildFullName || 'steward jason liuwindra'}
            />

            <div className="space-y-3 pt-2 sm:pt-4">
              <h3 className="text-xl sm:text-2xl md:text-3xl text-zinc-900 dark:text-zinc-100 font-light tracking-tight leading-snug max-w-md mx-auto lowercase">
                {t.buildHeading}
              </h3>
              <p className="text-xs sm:text-[13px] text-zinc-400 dark:text-zinc-500 font-light lowercase pt-1">
                {t.buildSub}
              </p>
            </div>
          </div>
        </ScrollReveal>
      </CursorTrailCtaSection>
    </>
  ) : currentPage === 'aboutme' ? (
    <AboutMePage
      lang={lang}
      onBack={() => {
        navigateTo('home');
      }}
      onOpenContact={() => {
        navigateTo('contact');
      }}
      onSeeAllProjects={() => {
        navigateTo('projects');
      }}
      onSelectProject={(project) => {
        navigateTo('project-detail', undefined, { project });
      }}
      siteImages={siteSettings || undefined}
    />
  ) : currentPage === 'projects' ? (
    <ProjectsPage
      lang={lang}
      onBack={() => {
        navigateTo('home');
      }}
      onOpenContact={() => {
        navigateTo('contact');
      }}
      onSelectProject={(project) => {
        navigateTo('project-detail', undefined, { project });
      }}
      customProjects={currentProjects}
    />
  ) : currentPage === 'project-detail' && localizedActiveProject ? (
    <ProjectDetailPage
      project={localizedActiveProject}
      lang={lang}
      onBack={() => {
        navigateTo('projects');
      }}
      onOpenContact={() => {
        navigateTo('contact');
      }}
      onSelectProject={(project) => {
        navigateTo('project-detail', undefined, { project });
      }}
      allProjects={currentProjects}
    />
  ) : currentPage === 'bio' ? (
    <BioPage
      lang={lang}
      onNavigateHome={() => {
        navigateTo('home');
      }}
      onSelectProject={(project) => {
        navigateTo('project-detail', undefined, { project });
      }}
      onOpenContact={() => {
        navigateTo('contact');
      }}
    />
  ) : currentPage === 'store' ? (
    <StorePage
      lang={lang}
      onNavigateHome={() => {
        navigateTo('home');
      }}
    />
  ) : currentPage === 'notes' ? (
    <NotesIndexPage
      lang={lang}
      activeFlipSlug={flipDimSlug}
      onSelectNote={(slug) => {
        openNoteWithFlip(slug, 'notes', '/notes');
      }}
    />
  ) : currentPage === 'notes-detail' ? (
    <NotesPage
      lang={lang}
      activeSlug={activeNoteSlug}
      onSelectNote={(slug) => {
        flipReturnRef.current = null;
        navigateTo('notes-detail', `/notes/${slug}`, { noteSlug: slug });
      }}
      onBackToNotes={() => {
        if (!closeNoteWithFlip(false)) {
          navigateTo('notes', '/notes');
        }
      }}
      onEscapeBack={() => {
        if (!closeNoteWithFlip(false)) {
          navigateTo('notes', '/notes');
        }
      }}
      onNavigatePath={(path) => {
        flipReturnRef.current = null;
        if (path === '/aboutme') {
          navigateTo('aboutme');
        } else if (path === '/projects') {
          navigateTo('projects');
        } else if (path === '/contact') {
          navigateTo('contact');
        } else if (path.startsWith('/project/')) {
          const slug = path.slice('/project/'.length).toLowerCase();
          const matched = currentProjects.find((p) => p.id.toLowerCase() === slug);
          if (matched) navigateTo('project-detail', `/project/${matched.id}`, { project: matched });
          else navigateTo('projects');
        } else {
          navigateTo('home');
        }
      }}
    />
  ) : currentPage === 'book' ? (
    <BookingPage
      token={activeBookingToken || undefined}
      onNavigate={(path) => {
        if (path.startsWith('/book/')) {
          const tok = path.slice('/book/'.length).replace(/\/+$/, '').trim();
          navigateTo('book', `/book/${tok}`, { bookingToken: tok });
        } else if (path === '/book') {
          navigateTo('book', '/book', { bookingToken: '' });
        } else if (path === '/contact' || path === '/#contact') {
          navigateTo('contact', '/contact');
        } else {
          navigateTo('home');
        }
      }}
    />
  ) : currentPage === 'admin-bookings' ? (
    <AdminBookingsPanel />
  ) : currentPage === '404' ? (
    <NotFoundPage
      lang={lang}
      onNavigateHome={() => {
        navigateTo('home');
      }}
    />
  ) : (
    <ContactPage
      lang={lang}
      onNavigateHome={() => {
        navigateTo('home');
      }}
    />
  )}
</Suspense>
</div>

      {/* ------------------------------------------------------------- */}
      {/* UNIFIED STICKY ANIMATED FOOTER (REVEALED FROM UNDERNEATH) */}
      {/* ------------------------------------------------------------- */}
      {currentPage !== '404' && (
        <Footer
          footerProgress={footerProgress}
          lang={lang}
          isDark={isDark}
          onNavigateHome={() => {
            navigateTo('home');
          }}
          onNavigateAboutMe={() => {
            navigateTo('aboutme');
          }}
          onNavigateNotes={() => {
            navigateTo('notes', '/notes');
          }}
          onNavigateBio={() => {
            navigateTo('bio');
          }}
          onNavigateStore={
            currentPage === 'store'
              ? () => {
                  navigateTo('store');
                }
              : undefined
          }
          onOpenContact={() => {
            navigateTo('contact');
          }}
          onScrollToProjects={() => {
            navigateTo('projects');
          }}
          onScrollToServices={() => {
            if (currentPage !== 'home') {
              navigateTo('home');
              setTimeout(() => {
                scrollToSection('services');
              }, 120);
            } else {
              scrollToSection('services');
            }
          }}
          onScrollToFaq={() => {
            if (currentPage !== 'home') {
              navigateTo('home');
              setTimeout(() => {
                scrollToSection('faq');
              }, 120);
            } else {
              scrollToSection('faq');
            }
          }}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODALS */}
      {/* ------------------------------------------------------------- */}
      {isContactOpen && (
        <Suspense fallback={null}>
          <ContactModal
            isOpen={isContactOpen}
            onClose={() => setIsContactOpen(false)}
            lang={lang}
          />
        </Suspense>
      )}

      {/* ------------------------------------------------------------- */}
      {/* BOTTOM BLACK SCROLL PROGRESS BAR */}
      {/* ------------------------------------------------------------- */}
      {currentPage !== '404' && <BottomScrollProgress currentPage={currentPage} />}

      {/* ------------------------------------------------------------- */}
      {/* EDITORIAL IN-PLACE MASKED PAGE TRANSITION */}
      {/* ------------------------------------------------------------- */}
      <CurtainBlindsTransition
        stage={blindsStage}
        targetPageName={transitionTitle}
        lang={lang}
        menuLabel={t.menu}
        onClosed={handleBlindsClosed}
        onOpened={handleBlindsOpened}
      />
    </div>

    {/* Pure GPU-composited shared-element transition stage (60/120fps straight into /notes/:slug) */}
    <NotesSharedTransitionLayer
      snapshot={noteTransitionSnapshot}
      targetSlug={noteTransitionSnapshot?.slug || activeNoteSlug}
      targetScrollY={noteTargetScrollY}
      onComplete={handleNoteTransitionComplete}
    />

    {/* Easter Egg Overlay (kept outside spinning viewport so popups & stop hint remain upright) */}
    <EasterEggOverlay
      lang={lang}
      isThemeGlitching={isThemeGlitching}
      isSpinMode={isSpinMode}
      onStopSpin={() => {
        stopBufferRef.current = '';
        setIsSpinMode(false);
      }}
      popup={easterEggPopup}
      onClosePopup={() => setEasterEggPopup(null)}
      isBadgesOpen={isSecretBadgesOpen}
      onOpenBadges={() => setIsSecretBadgesOpen(true)}
      onCloseBadges={() => setIsSecretBadgesOpen(false)}
      unlockedBadges={unlockedBadges}
    />
    </>
  );
}
