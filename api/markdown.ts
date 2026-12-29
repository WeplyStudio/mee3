/**
 * Markdown for Agents — HTTP Content Negotiation Handler
 * Self-contained Vercel Serverless Function & shared helper for server.ts.
 *
 * Returns clean, structured Markdown when clients request `Accept: text/markdown`,
 * with proper `Vary: Accept`, `X-Markdown-Tokens`, and `Content-Signal` headers.
 */

const SITE_URL = 'https://jayss.id';
const CONTENT_SIGNAL = 'ai-train=no, search=yes, ai-input=yes';

const PRIVATE_PATTERNS: RegExp[] = [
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

interface ProjectMd {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  role: string;
  year: string;
  liveUrl?: string;
  tech: string;
  metrics?: string;
  summary: string;
}

const PROJECTS: ProjectMd[] = [
  {
    slug: 'zylo',
    name: 'Zylo',
    tagline: 'High-Performance Cloud & Web Hosting Platform',
    category: 'Cloud Infrastructure & Web Hosting',
    role: 'Founder & Lead Architect',
    year: '2025',
    tech: 'React, Next.js, TypeScript, Tailwind CSS, Node.js, Docker, Edge CDN, Figma',
    metrics: '99.99% uptime SLA, < 180ms global TTFB, 10,000+ active websites hosted',
    summary:
      'Full-stack web hosting and deployment platform featuring real-time server telemetry (CPU/RAM/Bandwidth), automated SSL provisioning, 1-click Git deployment webhooks, custom RDAP domain engine, and wildcard DNS routing.',
  },
  {
    slug: 'trufin',
    name: 'Trufin',
    tagline: 'Fintech Risk Intelligence & Legal Entity Verification',
    category: 'Fintech Security & Institutional Verification',
    role: 'Lead Product Designer & Frontend Engineer',
    year: '2025',
    tech: 'React, TypeScript, Tailwind CSS, REST API, Search Indexer, Figma',
    metrics: '100% verified regulatory registry cross-matching, < 0.2s instant search, 50k+ flagged fraudulent entities',
    summary:
      'Public intelligence and verification engine allowing citizens and businesses to verify official financial institution licensing and detect predatory illegal lending clones in real time.',
  },
  {
    slug: 'krigstudio',
    name: 'Krigstudio',
    tagline: 'Interactive Digital Invitation & Event Platform',
    category: 'Event Web Platform & Digital Invitations',
    role: 'Creator & Lead Frontend Developer',
    year: '2024',
    tech: 'React, Next.js, TypeScript, Tailwind CSS, Framer Motion, Web Audio API, Figma',
    metrics: '95% RSVP confirmation rate, 60 FPS smooth mobile animations, 500+ celebrated weddings & events',
    summary:
      'Interactive bespoke event platform featuring dynamic personalized guest covers, real-time RSVP guestbooks, digital gift/bank transfers with dynamic QR codes, spatial background audio, and Google Maps routing.',
  },
  {
    slug: 'waynx',
    name: 'Waynx',
    tagline: 'Realtime Translator & Custom Glossary Platform',
    category: 'Real-Time Translation & Communication Platform',
    role: 'Creator, Product Designer & Full-Stack Engineer',
    year: '2026',
    liveUrl: 'https://waynx.jayss.id',
    tech: 'React, TypeScript, Tailwind CSS, Web Speech & Audio API, Real-Time Streaming, Figma',
    summary:
      'Real-time speech and text translator platform turning live speech into instant captions and voice playback across languages, featuring a custom glossary engine, automatic language detection, offline phrasebook packs, and per-listener language rooms.',
  },
  {
    slug: 'prolab',
    name: 'Prolab',
    tagline: 'Project Builder & Talent Recruitment Platform',
    category: 'Project Creation & Talent Recruitment',
    role: 'Creator & Full-Stack Engineer',
    year: '2026',
    liveUrl: 'https://prolab.jayss.id',
    tech: 'React, Next.js, TypeScript, Tailwind CSS, Escrow System, OAuth, Figma',
    summary:
      'Collaborative project creation and talent recruitment platform enabling project owners to structure multi-role scopes, configure hourly bid caps, recruit via open bidding or direct invites, and secure 3-stage milestones via automated escrow alongside the ProJob freelancer portal.',
  },
  {
    slug: 'scotchy',
    name: 'Scotchy',
    tagline: 'Digital Menu & QR Ordering Platform',
    category: 'F&B Digital Menu & QR Ordering',
    role: 'Creator & Full-Stack Engineer',
    year: '2026',
    liveUrl: 'https://scotchy.jayss.id',
    tech: 'React, Next.js, TypeScript, Tailwind CSS, QRIS Webhook, OpenAPI, Figma',
    summary:
      'Digital menu builder and table QR ordering platform for cafes and restaurants featuring a live theme studio, app-free variant selection and QRIS checkout, 1-click barista stock sync, thermal kitchen printing, and OpenAPI POS webhooks.',
  },
];

const NOTES = [
  {
    slug: 'constraints-are-a-filter',
    title: 'Constraints are a filter',
    summary: 'How deliberate limits cut away noise and clarify product design and engineering decisions.',
  },
  {
    slug: 'friction-isnt-always-the-enemy',
    title: "Friction isn't always the enemy",
    summary: 'Why thoughtful moments of pause can improve trust, comprehension, and user outcomes.',
  },
];

function normalizePath(rawPath: string): string {
  const clean = String(rawPath || '/').split('?')[0].split('#')[0].trim();
  if (!clean || clean === '/') return '/';
  const withSlash = clean.startsWith('/') ? clean : `/${clean}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

function parseQuality(paramPart: string): number {
  const match = paramPart.match(/(?:^|;)\s*q\s*=\s*([0-9.]+)/i);
  if (!match) return 1;
  const val = Number.parseFloat(match[1]);
  if (!Number.isFinite(val)) return 0;
  return Math.min(1, Math.max(0, val));
}

/**
 * Returns true if the HTTP Accept header requests Markdown over HTML.
 * Standard browser Accept headers (text/html, application/xhtml+xml, wildcard) return false.
 */
export function prefersMarkdown(acceptHeader?: string | string[]): boolean {
  const raw = Array.isArray(acceptHeader) ? acceptHeader.join(',') : String(acceptHeader || '');
  if (!raw.trim() || !raw.toLowerCase().includes('text/markdown')) {
    return false;
  }

  let markdownQ = -1;
  let htmlQ = -1;

  for (const part of raw.split(',')) {
    const trimmed = part.trim().toLowerCase();
    if (!trimmed) continue;
    const semiIdx = trimmed.indexOf(';');
    const mediaType = (semiIdx === -1 ? trimmed : trimmed.slice(0, semiIdx)).trim();
    const params = semiIdx === -1 ? '' : trimmed.slice(semiIdx + 1);
    const q = parseQuality(params);

    if (mediaType === 'text/markdown') {
      markdownQ = Math.max(markdownQ, q);
    } else if (mediaType === 'text/html' || mediaType === 'application/xhtml+xml') {
      htmlQ = Math.max(htmlQ, q);
    }
  }

  if (markdownQ <= 0) return false;
  if (htmlQ < 0) return true;
  return markdownQ >= htmlQ;
}

export function estimateMarkdownTokens(markdown: string): number {
  return Math.max(1, Math.ceil(markdown.length / 4));
}

export interface MarkdownResult {
  markdown: string;
  statusCode: number;
  robotsHeader: string;
  cacheControl: string;
  tokens: number;
}

function renderNavFooter(): string {
  return `
---

## Links

- [Home](${SITE_URL}/)
- [About Me](${SITE_URL}/aboutme)
- [Projects](${SITE_URL}/projects)
- [Notes](${SITE_URL}/notes)
- [Digital Store](${SITE_URL}/store)
- [Bio](${SITE_URL}/bio)
- [Contact & Meeting Booking](${SITE_URL}/contact)
- [llms.txt](${SITE_URL}/llms.txt)
- [llms-full.txt](${SITE_URL}/llms-full.txt)
`.trim();
}

function renderHomeMarkdown(): string {
  const projectLines = PROJECTS.map(
    (p, idx) =>
      `### ${idx + 1}. ${p.name} — ${p.tagline}\n- **Case Study**: ${SITE_URL}/project/${p.slug}${p.liveUrl ? `\n- **Live**: ${p.liveUrl}` : ''}\n- **Role**: ${p.role} (${p.year})\n- **Summary**: ${p.summary}`
  ).join('\n\n');

  return `# Jason — Designer & Software Engineer

> Minimalist editorial portfolio of Steward Jason Liuwindra (Jason), designer and frontend software engineer crafting high-performance, resilient, and human-centered digital products.

## Profile

- **Website**: ${SITE_URL}
- **Role**: Product Designer & Lead Frontend Engineer
- **Experience**: 5+ years of craft
- **Shipped Releases**: 30+ production releases
- **Active Users**: 100k+ users
- **Performance Standard**: 99.9% performance score
- **Instagram**: https://instagram.com/jasonn.doc
- **GitHub**: https://github.com/matchboxdevelopment

## Design Principles

1. **Say less, tell more**: Brevity and intentionality over ornamental noise.
2. **Simplicity is the hardest work**: Eliminating non-essentials until only meaning remains.
3. **Every detail is an intention**: Every pixel, transition, and line of code must justify its existence.
4. **Consistency builds trust**: Mathematical typography scales and coherent tokenized design systems.
5. **Haste ruins the beautiful**: Taking the time to craft lasting, reliable experiences.

## What I Do

- **Product & UI/UX Design**: Wireframing, user flows, Figma design systems, interactive prototyping, and UX audits.
- **Frontend Engineering**: React, Next.js, TypeScript, Tailwind CSS, motion UI, and performance optimization.
- **Design Systems & Tokenization**: Atomic component libraries, design tokens, WCAG AA accessibility, and documentation.
- **Digital Brand Identity & Micro-Interactions**: Typography pairings, 60fps micro-animations, and tactile UI feedback.

## Selected Projects

${projectLines}

## Contact & Availability

Open for product design contracts, frontend engineering, design systems, and advisory roles. Send a message or book a 30-minute meeting (Mon–Fri, 06:00–21:00 GMT+7) via [${SITE_URL}/contact](${SITE_URL}/contact).

${renderNavFooter()}
`;
}

function renderProjectMarkdown(project: ProjectMd): string {
  return `# ${project.name} — ${project.tagline}

- **Case Study URL**: ${SITE_URL}/project/${project.slug}${project.liveUrl ? `\n- **Live URL**: ${project.liveUrl}` : ''}
- **Category**: ${project.category}
- **Role**: ${project.role}
- **Year**: ${project.year}
- **Tech Stack**: ${project.tech}${project.metrics ? `\n- **Metrics**: ${project.metrics}` : ''}

## Overview

${project.summary}

Browse all case studies at [${SITE_URL}/projects](${SITE_URL}/projects) or inquire at [${SITE_URL}/contact](${SITE_URL}/contact).

${renderNavFooter()}
`;
}

export function renderMarkdownForPath(rawPath: string): MarkdownResult {
  const normalized = normalizePath(rawPath);
  const lower = normalized.toLowerCase();

  if (PRIVATE_PATTERNS.some((rx) => rx.test(lower))) {
    const markdown = `# Restricted Resource\n\nThis route is private and is not indexed or exposed to automated agents.\n\nReturn to [${SITE_URL}/](${SITE_URL}/).\n`;
    return {
      markdown,
      statusCode: 403,
      robotsHeader: 'noindex, nofollow',
      cacheControl: 'no-store',
      tokens: estimateMarkdownTokens(markdown),
    };
  }

  let markdown: string;
  let statusCode = 200;
  let robotsHeader = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  if (lower === '/') {
    markdown = renderHomeMarkdown();
  } else if (lower === '/aboutme') {
    markdown = `# About Jason (Steward Jason Liuwindra)

> "i trust my eye, not my hands."

Jason is a product designer and software engineer with 5+ years of experience turning complex product ideas into crisp, fast, durable software.

- **Location / Timezone**: Indonesia (GMT+7)
- **Shipped Releases**: 30+
- **Active Users**: 100k+
- **Core Stack**: React, Next.js, TypeScript, Tailwind CSS, Node.js, Firebase, Figma

## Philosophy

Beauty comes from taking away, not adding. Every interface balances visual restraint, typography hierarchy, and resilient frontend architecture.

${renderNavFooter()}
`;
  } else if (lower === '/projects') {
    const list = PROJECTS.map(
      (p) =>
        `## [${p.name}](${SITE_URL}/project/${p.slug}) — ${p.tagline}\n\n- **Category**: ${p.category}\n- **Role**: ${p.role} · **Year**: ${p.year}${p.liveUrl ? `\n- **Live**: ${p.liveUrl}` : ''}\n- **Tech**: ${p.tech}${p.metrics ? `\n- **Metrics**: ${p.metrics}` : ''}\n\n${p.summary}`
    ).join('\n\n---\n\n');
    markdown = `# Projects & Case Studies — Jason\n\n${list}\n\n${renderNavFooter()}\n`;
  } else if (lower.startsWith('/project/')) {
    const slug = lower.slice('/project/'.length).split('/')[0];
    const match = PROJECTS.find((p) => p.slug === slug);
    if (match) {
      markdown = renderProjectMarkdown(match);
    } else {
      statusCode = 404;
      robotsHeader = 'noindex, nofollow';
      markdown = `# Project Not Found\n\nNo case study exists at \`${normalized}\`.\n\nExplore available projects at [${SITE_URL}/projects](${SITE_URL}/projects).\n\n${renderNavFooter()}\n`;
    }
  } else if (lower === '/notes') {
    const list = NOTES.map(
      (n) => `- [${n.title}](${SITE_URL}/notes/${n.slug}): ${n.summary}`
    ).join('\n');
    markdown = `# Notes — Jason\n\nEssays on design restraint, systems thinking, and frontend engineering.\n\n${list}\n\n${renderNavFooter()}\n`;
  } else if (lower.startsWith('/notes/')) {
    const slug = lower.slice('/notes/'.length).split('/')[0];
    const note = NOTES.find((n) => n.slug === slug);
    if (note) {
      markdown = `# ${note.title}\n\n${note.summary}\n\nRead the full article at [${SITE_URL}/notes/${note.slug}](${SITE_URL}/notes/${note.slug}).\n\n${renderNavFooter()}\n`;
    } else {
      statusCode = 404;
      robotsHeader = 'noindex, nofollow';
      markdown = `# Note Not Found\n\nNo note exists at \`${normalized}\`.\n\nBrowse notes at [${SITE_URL}/notes](${SITE_URL}/notes).\n\n${renderNavFooter()}\n`;
    }
  } else if (lower === '/store') {
    markdown = `# Digital Store — Jason\n\nCurated digital products, templates, and creative engineering resources built by Jason.\n\nBrowse the store at [${SITE_URL}/store](${SITE_URL}/store).\n\n${renderNavFooter()}\n`;
  } else if (lower === '/bio') {
    markdown = `# Jason — Official Bio & Links\n\n- **Portfolio**: ${SITE_URL}\n- **Instagram**: https://instagram.com/jasonn.doc\n- **GitHub**: https://github.com/matchboxdevelopment\n- **Contact**: ${SITE_URL}/contact\n- **Email**: hello@itsjason.my.id\n\n${renderNavFooter()}\n`;
  } else if (lower === '/contact') {
    markdown = `# Contact & Meeting Booking — Jason\n\nSend a message directly or request a 30-minute meeting (Monday–Friday, 06:00–21:00 GMT+7) at [${SITE_URL}/contact](${SITE_URL}/contact).\n\n- **Email**: hello@itsjason.my.id\n- **Instagram**: [@jasonn.doc](https://instagram.com/jasonn.doc)\n- **Availability**: Open for product design contracts, frontend engineering, design systems, and advisory roles.\n\n${renderNavFooter()}\n`;
  } else {
    statusCode = 404;
    robotsHeader = 'noindex, nofollow';
    markdown = `# Page Not Found\n\nNo page exists at \`${normalized}\`.\n\n${renderNavFooter()}\n`;
  }

  return {
    markdown,
    statusCode,
    robotsHeader,
    cacheControl: statusCode === 200 ? 'public, max-age=300, must-revalidate' : 'no-store',
    tokens: estimateMarkdownTokens(markdown),
  };
}

export default function handler(req: any, res: any) {
  const rawQueryPath = req?.query?.path;
  const targetPath = Array.isArray(rawQueryPath)
    ? `/${rawQueryPath.join('/')}`
    : typeof rawQueryPath === 'string' && rawQueryPath.trim()
    ? rawQueryPath
    : String(req?.url || '/').split('?')[0];

  const result = renderMarkdownForPath(targetPath);

  res.status(result.statusCode);
  if (normalizePath(targetPath) === '/') {
    res.setHeader(
      'Link',
      '</.well-known/api-catalog>; rel="api-catalog", </openapi.json>; rel="service-desc"; type="application/openapi+json", </llms.txt>; rel="service-doc"; type="text/plain", </auth.md>; rel="describedby"; type="text/markdown"'
    );
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Vary', 'Accept');
  res.setHeader('X-Markdown-Tokens', String(result.tokens));
  res.setHeader('Content-Signal', CONTENT_SIGNAL);
  res.setHeader('X-Robots-Tag', result.robotsHeader);
  res.setHeader('Cache-Control', result.cacheControl);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req?.method === 'HEAD') {
    return res.end();
  }
  return res.send(result.markdown);
}
