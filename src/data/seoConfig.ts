export type SeoLanguage = 'id' | 'en' | 'de' | 'ja';

export const SITE_URL = 'https://jayss.id';
export const SITE_NAME = 'Jason';
export const OG_IMAGE_URL = `${SITE_URL}/og-card.png`;
export const LOGO_ICON_URL = `${SITE_URL}/icon-512.png`;
export const DEFAULT_OG_IMAGE_ALT = 'Jason (jayss.id) — Designer & Software Engineer Brand Mark';

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  ogType: 'website' | 'profile' | 'article';
  robots: string;
  ogImage: string;
  ogImageAlt: string;
  isNotFound: boolean;
  isPrivate?: boolean;
}

const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

export const PRIVATE_ROUTE_PATTERNS: RegExp[] = [
  /^(?:\/store)?\/dashboard(?:\/|$)/i,
  /^(?:\/store)?\/admin(?:\/|$)/i,
  /^(?:\/store)?\/new(?:\/|$)/i,
  /^(?:\/store)?\/promo(?:\/|$)/i,
  /^(?:\/store)?\/cart(?:\/|$)/i,
  /^(?:\/store)?\/pay(?:\/|$)/i,
  /^(?:\/store)?\/receipt(?:\/|$)/i,
  /^(?:\/store)?\/transaksi(?:\/|$)/i,
  /^(?:\/store)?\/refund(?:\/|$)/i,
  /^(?:\/store)?\/ticket(?:\/|$)/i,
  /^\/book\/.+/i,
];

export function isPrivateOrAdminPath(pathname: string): boolean {
  const normalized = normalizeSeoPathname(pathname).toLowerCase();
  return PRIVATE_ROUTE_PATTERNS.some((rx) => rx.test(normalized));
}

interface ProjectSeoSeed {
  title: string;
  descriptionEn: string;
  descriptionId: string;
}

const KNOWN_PROJECTS: Record<string, ProjectSeoSeed> = {
  zylo: {
    title: 'Zylo Cloud Hosting Case Study — Jason',
    descriptionEn:
      'Case study of Zylo by Jason: high-performance cloud and web hosting platform achieving 99.99% uptime, sub-180ms TTFB, and a zero-cost RDAP domain engine.',
    descriptionId:
      'Studi kasus Zylo oleh Jason: platform cloud & web hosting berperforma tinggi dengan 99,99% uptime, TTFB <180ms, dan mesin pengecek domain RDAP.',
  },
  trufin: {
    title: 'Trufin Fintech Verification Case Study — Jason',
    descriptionEn:
      'Case study of Trufin by Jason: fintech risk intelligence and financial institution verification engine flagging 50k+ illegal lending clones in under 0.2s.',
    descriptionId:
      'Studi kasus Trufin oleh Jason: platform verifikasi legalitas fintech dan deteksi pinjol ilegal dengan pencarian instan di bawah 0,2 detik serta API terbuka.',
  },
  krigstudio: {
    title: 'Krigstudio Digital Invitation Case Study — Jason',
    descriptionEn:
      'Case study of Krigstudio by Jason: bespoke interactive digital invitation builder with 60fps animations, real-time RSVP, QR gifts, and 500+ celebrated events.',
    descriptionId:
      'Studi kasus Krigstudio oleh Jason: platform undangan digital interaktif kustom dengan animasi 60fps, RSVP real-time, hadiah QR, dan 500+ acara terlaksana.',
  },
  waynx: {
    title: 'Waynx Realtime Translator Case Study — Jason',
    descriptionEn:
      'Case study of Waynx by Jason: real-time speech and text translator platform with custom glossary, offline phrasebooks, and multi-language live listener rooms.',
    descriptionId:
      'Studi kasus Waynx oleh Jason: platform penerjemah suara dan teks real-time dengan glosarium khusus, mode offline, serta ruang pendengar multibahasa.',
  },
  prolab: {
    title: 'Prolab Project & Talent Recruitment Case Study — Jason',
    descriptionEn:
      'Case study of Prolab by Jason: collaborative project creation and talent recruitment platform featuring open bidding, role-based rates, escrow milestones, and ProJob.',
    descriptionId:
      'Studi kasus Prolab oleh Jason: platform pembuatan proyek dan rekrutmen talenta dengan sistem open bidding, kontrol tarif per peran, rekening bersama escrow, dan ProJob.',
  },
  scotchy: {
    title: 'Scotchy Digital Menu & QR Ordering Case Study — Jason',
    descriptionEn:
      'Case study of Scotchy by Jason: digital menu and table QR ordering platform for cafes and restaurants with theme studio, QRIS checkout, kitchen sync, and POS webhooks.',
    descriptionId:
      'Studi kasus Scotchy oleh Jason: platform menu digital dan QR ordering untuk kafe serta restoran dengan studio tema, pembayaran QRIS, sinkronisasi dapur, dan API POS.',
  },
};

export function normalizeSeoPathname(pathname: string): string {
  const cleanPath = (pathname || '/').split('?')[0].split('#')[0];
  if (cleanPath === '/' || cleanPath === '') return '/';
  return cleanPath.replace(/\/+$/, '');
}

export function getOgLocale(lang: SeoLanguage = 'id'): string {
  switch (lang) {
    case 'en':
      return 'en_US';
    case 'de':
      return 'de_DE';
    case 'ja':
      return 'ja_JP';
    case 'id':
    default:
      return 'id_ID';
  }
}

export function getRouteSeoMeta(
  pathname: string,
  lang: SeoLanguage = 'id',
  customProject?: { id?: string; title?: string; summary?: string; description?: string } | null
): RouteSeoMeta {
  const normalized = normalizeSeoPathname(pathname);
  const isId = lang === 'id';

  const lowerNormalized = normalized.toLowerCase();

  // Explicitly block admin, dashboard, checkout, payment, receipt, refund & ticket pages from search indexing
  if (isPrivateOrAdminPath(lowerNormalized)) {
    return {
      title: isId ? 'Area Privat — Jason Store' : 'Private Area — Jason Store',
      description: isId
        ? 'Halaman dashboard, transaksi, atau administrasi privat jayss.id.'
        : 'Private dashboard, checkout, or administration area on jayss.id.',
      canonicalPath: lowerNormalized,
      ogType: 'website',
      robots: NOINDEX_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      isNotFound: false,
      isPrivate: true,
    };
  }

  if (lowerNormalized === '/' || lowerNormalized === '/home') {
    return {
      title: 'Jason — Designer & Software Engineer',
      description: isId
        ? 'Portfolio Steward Jason Liuwindra (Jason), design engineer minimalis yang merancang produk digital, aplikasi web berperforma tinggi, dan sistem desain.'
        : 'Portfolio of Steward Jason Liuwindra (Jason), minimalist design engineer crafting high-performance web applications, design systems, and digital products.',
      canonicalPath: '/',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: DEFAULT_OG_IMAGE_ALT,
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/aboutme' || lowerNormalized === '/about') {
    return {
      title: isId ? 'Tentang Jason — Design Engineer & Cerita' : 'About Jason — Design Engineer & Story',
      description: isId
        ? 'Kenali perjalanan Steward Jason Liuwindra (Jason), filosofi desain, prinsip rekayasa perangkat lunak, serta pengalamannya membangun produk digital.'
        : 'Explore the story, design philosophy, engineering principles, and craft journey of Steward Jason Liuwindra (Jason), a hybrid design engineer from Indonesia.',
      canonicalPath: '/aboutme',
      ogType: 'profile',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'About Jason (jayss.id) — Design Engineer',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/projects' || lowerNormalized === '/works') {
    return {
      title: isId ? 'Karya & Proyek Pilihan — Jason' : 'Selected Works & Projects — Jason',
      description: isId
        ? 'Kumpulan studi kasus dan proyek pilihan Jason: Zylo cloud hosting, Trufin verifikasi fintech, Krigstudio undangan interaktif, Waynx penerjemah real-time, Prolab platform proyek & rekrutmen, dan Scotchy menu digital kafe & restoran.'
        : 'Browse curated case studies and production software built by Jason, including Zylo cloud hosting, Trufin verification, Krigstudio invitations, Waynx realtime translator, Prolab recruitment, and Scotchy digital cafe menus.',
      canonicalPath: '/projects',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Selected Works & Projects — Jason (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/contact' || lowerNormalized === '/get-in-touch') {
    return {
      title: isId ? 'Hubungi Jason — Mulai Kolaborasi' : 'Contact Jason — Start a Collaboration',
      description: isId
        ? 'Hubungi Jason untuk kolaborasi desain produk UI/UX, pengembangan frontend React & TypeScript, sistem desain, atau konsultasi aplikasi web.'
        : 'Get in touch with Jason for product UI/UX design, React & TypeScript frontend engineering, design systems, and bespoke web application collaborations.',
      canonicalPath: '/contact',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Contact Jason (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/book') {
    return {
      title: isId ? 'Booking Meeting — Jason' : 'Book a Meeting — Jason',
      description: isId
        ? 'Jadwalkan meeting 30 menit dengan Jason secara langsung (Senin – Jumat, 06:00 – 21:00 WIB).'
        : 'Schedule a 30-minute meeting directly with Jason (Mon – Fri, 06:00 – 21:00 WIB).',
      canonicalPath: '/book',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Book a Meeting — Jason (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/store' || lowerNormalized === '/shop') {
    return {
      title: isId ? 'Toko Digital & Produk — Jason' : 'Digital Store & Resources — Jason',
      description: isId
        ? 'Jelajahi produk digital, template antarmuka, dan aset kreatif terkurasi dari Jason untuk mempercepat alur kerja desain dan pengembangan web Anda.'
        : 'Explore curated digital products, interface templates, and creative engineering resources crafted by Jason to elevate modern web experiences.',
      canonicalPath: '/store',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Digital Store — Jason (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/store/ulasan' || lowerNormalized === '/ulasan') {
    return {
      title: isId ? 'Ulasan Pembeli — Jason Store' : 'Customer Reviews — Jason Store',
      description: isId
        ? 'Baca ulasan asli dan testimoni pembeli produk digital di Toko Digital jayss.id.'
        : 'Read verified customer reviews and feedback for digital products on the jayss.id Store.',
      canonicalPath: '/store/ulasan',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Customer Reviews — Jason Store (jayss.id)',
      isNotFound: false,
    };
  }

  const productMatch = lowerNormalized.match(/^(?:\/store)?\/produk\/([^/]+)$/);
  if (productMatch) {
    const rawSlug = decodeURIComponent(productMatch[1]);
    const prettyName = rawSlug
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    return {
      title: `${prettyName} — Jason Store`,
      description: isId
        ? `Lihat detail, varian, harga, FAQ, dan ulasan untuk ${prettyName} di Toko Digital jayss.id.`
        : `Explore details, variants, pricing, FAQ, and customer reviews for ${prettyName} on the jayss.id Digital Store.`,
      canonicalPath: `/produk/${encodeURIComponent(rawSlug)}`,
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: `${prettyName} — Jason Store (jayss.id)`,
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/bio' || lowerNormalized === '/links') {
    return {
      title: isId ? 'Bio & Tautan Resmi — Jason' : 'Bio & Official Links — Jason',
      description: isId
        ? 'Pusat tautan resmi Steward Jason Liuwindra (Jason): portfolio utama, proyek aktif, toko digital, GitHub, Instagram, dan saluran kontak langsung.'
        : 'Official links hub for Steward Jason Liuwindra (Jason): main portfolio, featured projects, digital store, GitHub, Instagram, and direct contact channels.',
      canonicalPath: '/bio',
      ogType: 'profile',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Jason Official Links (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized === '/notes' || lowerNormalized === '/blog') {
    return {
      title: isId ? 'Catatan & Esai — Jason' : 'Notes & Essays — Jason',
      description: isId
        ? 'Kumpulan esai dan catatan editorial Steward Jason Liuwindra (Jason) tentang design engineering, tipografi, strategi produk, dan performa web.'
        : 'Curated editorial notes and essays by Steward Jason Liuwindra (Jason) on design engineering, typography, product strategy, and web performance.',
      canonicalPath: '/notes',
      ogType: 'website',
      robots: DEFAULT_ROBOTS,
      ogImage: OG_IMAGE_URL,
      ogImageAlt: 'Notes & Essays — Jason (jayss.id)',
      isNotFound: false,
    };
  }

  if (lowerNormalized.startsWith('/notes/')) {
    const slug = lowerNormalized.slice('/notes/'.length);
    const knownNotes: Record<string, { titleEn: string; titleId: string; descEn: string; descId: string }> = {
      'constraints-are-a-filter': {
        titleEn: 'Constraints are a filter — Notes by Jason',
        titleId: 'Batasan adalah sebuah filter — Catatan Jason',
        descEn:
          "Templates and boilerplates can put a page together in minutes, but they can't decide which choices are worth keeping. Filtering is a habit trained daily.",
        descId:
          'Template dan boilerplate bisa menyusun halaman dalam hitungan menit, tetapi tidak bisa menentukan pilihan mana yang layak dipertahankan. Catatan Jason.',
      },
      'friction-isnt-always-the-enemy': {
        titleEn: "Friction isn't always the enemy — Notes by Jason",
        titleId: 'Friksi bukan selalu musuh — Catatan Jason',
        descEn:
          "Sometimes a half-second pause is the only thing standing between a user and a mistake they can't undo. Good friction isn't a bug—it's a guardrail.",
        descId:
          'Kadang jeda setengah detik adalah satu-satunya batas antara pengguna dan kesalahan permanen. Friksi yang baik bukan bug—ia adalah pagar pengaman.',
      },
    };

    const matchedNote = knownNotes[slug];
    if (matchedNote) {
      return {
        title: isId ? matchedNote.titleId : matchedNote.titleEn,
        description: isId ? matchedNote.descId : matchedNote.descEn,
        canonicalPath: `/notes/${slug}`,
        ogType: 'article',
        robots: DEFAULT_ROBOTS,
        ogImage: OG_IMAGE_URL,
        ogImageAlt: isId ? matchedNote.titleId : matchedNote.titleEn,
        isNotFound: false,
      };
    }
  }

  const projectSlugMatch = lowerNormalized.match(/^\/(?:project|projects)\/([a-z0-9_-]+)$/);
  const directProjectSlug = lowerNormalized.match(/^\/([a-z0-9_-]+)$/);
  const projectSlugCandidate = projectSlugMatch
    ? projectSlugMatch[1]
    : directProjectSlug && KNOWN_PROJECTS[directProjectSlug[1]]
    ? directProjectSlug[1]
    : null;

  if (projectSlugCandidate) {
    const slug = projectSlugCandidate;
    const known = KNOWN_PROJECTS[slug];
    if (known) {
      return {
        title: known.title,
        description: isId ? known.descriptionId : known.descriptionEn,
        canonicalPath: `/project/${slug}`,
        ogType: 'article',
        robots: DEFAULT_ROBOTS,
        ogImage: OG_IMAGE_URL,
        ogImageAlt: known.title,
        isNotFound: false,
      };
    }

    if (customProject && customProject.title) {
      const rawDesc = (customProject.summary || customProject.description || '').replace(/\s+/g, ' ').trim();
      const clampedDesc =
        rawDesc.length > 155
          ? `${rawDesc.slice(0, 152).trimEnd()}...`
          : rawDesc ||
            (isId
              ? `Studi kasus proyek ${customProject.title} yang dirancang dan dikembangkan oleh Jason di jayss.id.`
              : `Case study of ${customProject.title}, designed and engineered by Jason at jayss.id.`);
      return {
        title: `${customProject.title} Case Study — Jason`,
        description: clampedDesc,
        canonicalPath: `/project/${slug}`,
        ogType: 'article',
        robots: DEFAULT_ROBOTS,
        ogImage: OG_IMAGE_URL,
        ogImageAlt: `${customProject.title} — Jason (jayss.id)`,
        isNotFound: false,
      };
    }
  }

  return {
    title: isId ? 'Halaman Tidak Ditemukan (404) — Jason' : 'Page Not Found (404) — Jason',
    description: isId
      ? 'Halaman yang Anda cari tidak tersedia di jayss.id. Kembali ke beranda atau jelajahi karya pilihan Jason.'
      : 'The page you are looking for could not be found on jayss.id. Return home or explore selected works by Jason.',
    canonicalPath: '/',
    ogType: 'website',
    robots: NOINDEX_ROBOTS,
    ogImage: OG_IMAGE_URL,
    ogImageAlt: DEFAULT_OG_IMAGE_ALT,
    isNotFound: true,
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceMetaByName(html: string, name: string, content: string): string {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(`(<meta\\s+[^>]*name="${name}"[^>]*content=")[^"]*("[^>]*>)`, 'i');
  return html.replace(regex, `$1${escaped}$2`);
}

function replaceMetaByProperty(html: string, property: string, content: string): string {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(`(<meta\\s+[^>]*property="${property}"[^>]*content=")[^"]*("[^>]*>)`, 'i');
  return html.replace(regex, `$1${escaped}$2`);
}

export function injectSeoIntoHtml(
  html: string,
  pathname: string,
  lang: SeoLanguage = 'id'
): { html: string; statusCode: number; robotsHeader: string; isPrivate: boolean } {
  const meta = getRouteSeoMeta(pathname, lang);
  const canonicalUrl = `${SITE_URL}${meta.canonicalPath}`;
  const escapedTitle = escapeHtmlAttr(meta.title);

  let updated = html;
  updated = updated.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  updated = replaceMetaByName(updated, 'title', meta.title);
  updated = replaceMetaByName(updated, 'description', meta.description);
  updated = replaceMetaByName(updated, 'robots', meta.robots);
  updated = replaceMetaByName(updated, 'googlebot', meta.robots);
  updated = replaceMetaByName(updated, 'bingbot', meta.robots);

  updated = updated.replace(
    /(<link\s+[^>]*rel="canonical"[^>]*href=")[^"]*("[^>]*>)/i,
    `$1${escapeHtmlAttr(canonicalUrl)}$2`
  );

  updated = replaceMetaByProperty(updated, 'og:type', meta.ogType);
  updated = replaceMetaByProperty(updated, 'og:url', canonicalUrl);
  updated = replaceMetaByProperty(updated, 'og:title', meta.title);
  updated = replaceMetaByProperty(updated, 'og:description', meta.description);
  updated = replaceMetaByProperty(updated, 'og:image', meta.ogImage);
  updated = replaceMetaByProperty(updated, 'og:image:secure_url', meta.ogImage);
  updated = replaceMetaByProperty(updated, 'og:image:alt', meta.ogImageAlt);
  updated = replaceMetaByProperty(updated, 'og:locale', getOgLocale(lang));

  updated = replaceMetaByName(updated, 'twitter:url', canonicalUrl);
  updated = replaceMetaByName(updated, 'twitter:title', meta.title);
  updated = replaceMetaByName(updated, 'twitter:description', meta.description);
  updated = replaceMetaByName(updated, 'twitter:image', meta.ogImage);
  updated = replaceMetaByName(updated, 'twitter:image:alt', meta.ogImageAlt);

  return {
    html: updated,
    statusCode: meta.isNotFound ? 404 : 200,
    robotsHeader: meta.robots,
    isPrivate: Boolean(meta.isPrivate),
  };
}
