import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Project, Language } from '../types';
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { uiSfx } from '../utils/audio';

interface Props {
  project: Project;
  lang: Language;
  onBack: () => void;
  onOpenContact: () => void;
  onSelectProject: (project: Project) => void;
  allProjects: Project[];
}

interface ScreenItem {
  id: string;
  title: string;
  caption?: string;
  imageUrl: string;
  fallbackUrl?: string;
}

interface EditorialMeta {
  sayBold: string;
  sayMuted: string;
  problemHeadline: string;
  solutionHeadline: string;
  challengeHeadline: string;
  impactHeadline: string;
  problemNodes: string[];
  solutionFlow: string[];
  challengeFlow: string[];
}

const getSafeUrl = (url?: string): string | null => {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
};

const getProjectScreens = (project: Project, lang: Language): ScreenItem[] => {
  const key = (project.id || project.imageType || '').toLowerCase();
  const isZylo = key === 'zylo' || project.imageType === 'zylo';
  const isTrufin = key === 'trufin' || project.imageType === 'trufin';
  const isKrig = key === 'krigstudio' || project.imageType === 'krigstudio';
  const isWaynx = key === 'waynx' || project.imageType === 'waynx';
  const isProlab = key === 'prolab' || project.imageType === 'prolab';
  const isScotchy = key === 'scotchy' || project.imageType === 'scotchy';

  if (isTrufin) {
    return [
      {
        id: 'trufin-1',
        title: lang === 'id' ? 'pusat verifikasi instansi' : 'registry overview & instant check',
        caption:
          lang === 'id'
            ? 'pencarian cepat nama instansi, nomor izin resmi, dan status keamanan finansial'
            : 'instant fuzzy lookup for financial institutions, official licenses, and risk status',
        imageUrl: '/trufin1.png',
        fallbackUrl: '/trufin.webp',
      },
      {
        id: 'trufin-2',
        title: lang === 'id' ? 'direktori entitas & radar pinjol' : 'entity directory & fintech radar',
        caption:
          lang === 'id'
            ? 'perbandingan jelas antara platform berizin resmi dan pinjol ilegal berisiko tinggi'
            : 'side-by-side verification of licensed providers vs unauthorized lending apps',
        imageUrl: '/trufin2.png',
        fallbackUrl: '/trufin.webp',
      },
      {
        id: 'trufin-3',
        title: lang === 'id' ? 'matriks risiko & audit regulasi' : 'risk scoring & regulatory audit',
        caption:
          lang === 'id'
            ? 'pemeriksaan silang aturan otoritas dan riwayat kepatuhan entitas keuangan'
            : 'automated regulatory cross-checking, licensing records, and corporate entity lookup',
        imageUrl: '/trufin3.png',
        fallbackUrl: '/trufin-900.webp',
      },
      {
        id: 'trufin-4',
        title: lang === 'id' ? 'tampilan desktop & katalog pantauan' : 'desktop workspace & public watchlist',
        caption:
          lang === 'id'
            ? 'antarmuka terpadu yang merangkum lebih dari 50.000 entitas & tautan mencurigakan'
            : 'unified desktop portal cataloging over 50,000 flagged links, clones, and scam entities',
        imageUrl: '/trufin.webp',
        fallbackUrl: '/trufin-900.webp',
      },
    ];
  }

  if (isScotchy) {
    return [
      {
        id: 'scotchy-1',
        title: lang === 'id' ? 'studio tema menu & pesan meja' : 'menu theme studio & table preview',
        caption:
          lang === 'id'
            ? 'ganti tema kafe secara live, pratinjau menu qr ponsel, dan sinkronisasi pesanan meja ke dapur'
            : 'switch cafe themes live, preview customer QR menus, and sync table orders to the kitchen',
        imageUrl: '/scotchy6.webp',
        fallbackUrl: '/scotchy.webp',
      },
      {
        id: 'scotchy-2',
        title: lang === 'id' ? 'ekosistem pelanggan & barista' : 'customer QR & barista control',
        caption:
          lang === 'id'
            ? 'menu digital tanpa aplikasi dengan varian & qris, berpadu kontrol stok habis 1-klik'
            : 'app-free QR menu with drink modifiers & QRIS paired with 1-click stock toggles',
        imageUrl: '/scotchy2.png',
        fallbackUrl: '/scotchy.webp',
      },
      {
        id: 'scotchy-3',
        title: lang === 'id' ? 'integrasi webhook, printer & api pos' : 'real-time webhooks & POS API',
        caption:
          lang === 'id'
            ? 'webhook hmac order.created, cetak struk thermal bluetooth/lan, dan rest api openapi'
            : 'signed HMAC order.created webhooks, thermal receipt printing, and OpenAPI REST endpoints',
        imageUrl: '/scotchy3.png',
        fallbackUrl: '/scotchy.webp',
      },
      {
        id: 'scotchy-4',
        title: lang === 'id' ? 'paket harga kafe hingga multi-outlet' : 'transparent multi-outlet pricing',
        caption:
          lang === 'id'
            ? 'tier starter gratis, pro dengan custom domain & qris, hingga scale untuk grup multi-cabang'
            : 'starter free tier, pro with custom domains & QRIS, and scale for multi-branch cafe groups',
        imageUrl: '/scotchy4.png',
        fallbackUrl: '/scotchy.webp',
      },
      {
        id: 'scotchy-5',
        title: lang === 'id' ? 'pusat faq & peluncuran studio' : 'onboarding FAQ & studio launch',
        caption:
          lang === 'id'
            ? 'panduan custom domain, koneksi printer dapur, dan alur peluncuran menu dalam hitungan menit'
            : 'guidance on custom domains, kitchen printer setup, and instant QR onboarding',
        imageUrl: '/scotchy5.webp',
        fallbackUrl: '/scotchy.webp',
      },
    ];
  }

  if (isProlab) {
    return [
      {
        id: 'prolab-1',
        title: lang === 'id' ? 'hero & kontrol bidding proyek' : 'project creation & bid controls',
        caption:
          lang === 'id'
            ? 'buat proyek teknologi atau desain, atur batas bid per jam, dan pilih proteksi escrow'
            : 'launch tech or design projects, set hourly bid caps, and choose escrow or manual protection',
        imageUrl: '/prolab1.png',
        fallbackUrl: '/prolab.webp',
      },
      {
        id: 'prolab-2',
        title: lang === 'id' ? 'rekrutmen multi-role & moderasi' : 'multi-role hiring & moderation',
        caption:
          lang === 'id'
            ? 'open bidding atau undangan langsung, lencana pro & vip, serta pemindaian keamanan otomatis'
            : 'open bidding vs direct invite, PRO & VIP badges, and automated safety moderation',
        imageUrl: '/prolab2.png',
        fallbackUrl: '/prolab.webp',
      },
      {
        id: 'prolab-3',
        title: lang === 'id' ? 'brankas escrow & pelacak milestone' : 'automated escrow & milestone tracker',
        caption:
          lang === 'id'
            ? 'rekening bersama virtual account pencairan 3 tahap (30% · 45% · 25%) dan arbitrase kode 48 jam'
            : 'virtual account escrow with 3-stage payouts (30% · 45% · 25%) and 48h code arbitration',
        imageUrl: '/prolab3.png',
        fallbackUrl: '/prolab.webp',
      },
      {
        id: 'prolab-4',
        title: lang === 'id' ? 'dokumentasi tata kelola & faq' : 'categorized governance & FAQ',
        caption:
          lang === 'id'
            ? 'panduan terstruktur untuk proyek, escrow, projob, dan keamanan kerja yang transparan'
            : 'filterable guidance across projects, escrow, ProJob, and owner-talent security',
        imageUrl: '/prolab4.png',
        fallbackUrl: '/prolab.webp',
      },
      {
        id: 'prolab-5',
        title: lang === 'id' ? 'portal ganda pemilik proyek & projob' : 'dual owner & ProJob freelancer portal',
        caption:
          lang === 'id'
            ? 'akses terpadu untuk membuat proyek baru sekaligus menjelajahi tender aktif di projob'
            : 'unified onboarding to create projects or discover active tenders via ProJob',
        imageUrl: '/prolab5.png',
        fallbackUrl: '/prolab.webp',
      },
    ];
  }

  if (isWaynx) {
    return [
      {
        id: 'waynx-1',
        title: lang === 'id' ? 'workspace live interpreter' : 'live interpreter workspace',
        caption:
          lang === 'id'
            ? 'antarmuka waynx live dengan deteksi bahasa otomatis, input suara langsung, dan glosarium'
            : 'Waynx Live workspace with auto-detect language pairing, live audio, and custom glossary',
        imageUrl: '/waynx1.png',
        fallbackUrl: '/waynx.webp',
      },
      {
        id: 'waynx-2',
        title: lang === 'id' ? 'subtitle langsung & paket offline' : 'live captions & offline packs',
        caption:
          lang === 'id'
            ? 'subtitle real-time, pemutaran suara persona, paket frasa offline, dan riwayat transkrip'
            : 'real-time listener captions, voice playback, offline phrasebooks, and saved transcripts',
        imageUrl: '/waynx2.png',
        fallbackUrl: '/waynx.webp',
      },
      {
        id: 'waynx-3',
        title: lang === 'id' ? 'skenario komunikasi multibahasa' : 'multilingual communication modes',
        caption:
          lang === 'id'
            ? 'mode khusus untuk perjalanan internasional, rapat, konferensi, dukungan pelanggan, dan kelas'
            : 'dedicated translation workflows for travel, meetings, conferences, support, and classes',
        imageUrl: '/waynx3.png',
        fallbackUrl: '/waynx.webp',
      },
      {
        id: 'waynx-4',
        title: lang === 'id' ? 'ruang pendengar multibahasa' : 'per-listener language companion',
        caption:
          lang === 'id'
            ? 'satu pembicara berbicara sekali, tiap pendengar memilih bahasanya sendiri di ponsel'
            : 'host speaks once while every listener selects their preferred language on mobile',
        imageUrl: '/waynx4.png',
        fallbackUrl: '/waynx.webp',
      },
      {
        id: 'waynx-5',
        title: lang === 'id' ? 'ekosistem sesi & api terpadu' : 'instant session & API ecosystem',
        caption:
          lang === 'id'
            ? 'mulai sesi terjemahan real-time online maupun offline lintas perangkat tanpa hambatan'
            : 'launch live online or offline translation sessions seamlessly across devices',
        imageUrl: '/waynx5.png',
        fallbackUrl: '/waynx.webp',
      },
    ];
  }

  if (isZylo) {
    return [
      {
        id: 'zylo-1',
        title: lang === 'id' ? 'cari & cek nama domain' : 'domain search & RDAP availability',
        caption:
          lang === 'id'
            ? 'pengecekan domain instan langsung lewat protokol rdap tanpa perantara mahal'
            : 'instant domain search and availability lookup powered by direct RDAP queries',
        imageUrl: '/zylo1.png',
        fallbackUrl: '/zylo.webp',
      },
      {
        id: 'zylo-2',
        title: lang === 'id' ? 'matriks paket hosting nvme' : 'hosting plans & resource matrix',
        caption:
          lang === 'id'
            ? 'paket bulanan dan tahunan transparan dengan alokasi ssd nvme dan bandwidth jelas'
            : 'transparent monthly and annual tiers with NVMe SSD capacity and bandwidth breakdowns',
        imageUrl: '/zylo2.png',
        fallbackUrl: '/zylo.webp',
      },
      {
        id: 'zylo-3',
        title: lang === 'id' ? 'pusat peluncuran & onboarding' : 'conversion & onboarding center',
        caption:
          lang === 'id'
            ? 'setup situs instan, tautan cepat pelanggan, dan informasi jaminan uptime platform'
            : 'instant site provisioning, quick-start customer links, and live SLA overview',
        imageUrl: '/zylo3.png',
        fallbackUrl: '/zylo-900.webp',
      },
      {
        id: 'zylo-4',
        title: lang === 'id' ? 'dasbor infrastruktur cloud' : 'high-performance cloud console',
        caption:
          lang === 'id'
            ? 'status kluster server live, pemantau kapasitas cpu/ram, dan throughput jaringan'
            : 'live server cluster instances, CPU/RAM gauges, and global edge throughput',
        imageUrl: '/zylo.webp',
        fallbackUrl: '/zylo1.png',
      },
    ];
  }

  if (isKrig) {
    return [
      {
        id: 'krig-1',
        title: lang === 'id' ? 'kanvas undangan interaktif' : 'interactive invitation canvas',
        caption:
          lang === 'id'
            ? 'sampul eksklusif, linimasa kisah cinta beranimasi, dan hitung mundur acara'
            : 'bespoke cover reveal, animated couple narrative timeline, and live event countdown',
        imageUrl: '/krig1.png',
        fallbackUrl: '/krigstudio.webp',
      },
      {
        id: 'krig-2',
        title: lang === 'id' ? 'buku tamu rsvp & ucapan' : 'dynamic RSVP & guest ledger',
        caption:
          lang === 'id'
            ? 'konfirmasi kehadiran seketika lengkap dengan catatan doa restu tamu undangan'
            : 'instant attendance confirmations, live wishes feed, and headcount overview',
        imageUrl: '/krig2.png',
        fallbackUrl: '/krigstudio.webp',
      },
      {
        id: 'krig-3',
        title: lang === 'id' ? 'palet desain editorial & tipografi' : 'editorial typographic palette',
        caption:
          lang === 'id'
            ? 'tata letak elegan minimalis dengan kurasi font dan galeri foto yang lembut'
            : 'minimalist editorial aesthetic with refined type pairing and smooth sliders',
        imageUrl: '/krig3.png',
        fallbackUrl: '/krigstudio-900.webp',
      },
      {
        id: 'krig-4',
        title: lang === 'id' ? 'audio spasial & peta lokasi' : 'spatial audio & venue routing',
        caption:
          lang === 'id'
            ? 'musik latar terkurasi dipadu integrasi navigasi rute google maps langsung'
            : 'curated ambient soundtrack paired with one-tap Google Maps venue directions',
        imageUrl: '/krig4.png',
        fallbackUrl: '/krigstudio-600.webp',
      },
      {
        id: 'krig-5',
        title: lang === 'id' ? 'amplop digital & registri kado' : 'digital envelope & QR registry',
        caption:
          lang === 'id'
            ? 'kemudahan pengiriman kado via dompet digital qris dan transfer bank instan'
            : 'integrated e-wallet QR codes and direct wedding gift registry transfers',
        imageUrl: '/krig5.png',
        fallbackUrl: '/krigstudio.webp',
      },
      {
        id: 'krig-6',
        title: lang === 'id' ? 'galeri memori 60 fps' : '60fps photo memory gallery',
        caption:
          lang === 'id'
            ? 'pemuatan foto beresolusi tajam yang tetap responsif dan ringan di perangkat mobile'
            : 'fluid photo album transitions optimized for fast mobile and desktop browsing',
        imageUrl: '/krig6.png',
        fallbackUrl: '/krigstudio.webp',
      },
    ];
  }

  // Fallback for custom or Firestore-added projects without duplicating identical screens
  const customImages = Array.isArray(project.screenImages)
    ? Array.from(new Set(project.screenImages.filter(Boolean)))
    : [];
  const baseImg = project.imageUrl || (project.imageType ? `/${project.imageType}.webp` : '/trufin.webp');

  if (customImages.length > 0) {
    return customImages.map((img, i) => ({
      id: `${project.id}-screen-${i + 1}`,
      title: project.screens?.[i]?.title || `${project.title} — ${i + 1}`,
      caption: project.screens?.[i]?.caption || project.summary || project.description,
      imageUrl: img,
      fallbackUrl: baseImg,
    }));
  }

  return [
    {
      id: `${project.id}-screen-1`,
      title: project.screens?.[0]?.title || project.title,
      caption: project.screens?.[0]?.caption || project.summary || project.description,
      imageUrl: baseImg,
    },
  ];
};

const getEditorialMeta = (project: Project, lang: Language): EditorialMeta => {
  const key = (project.id || project.imageType || '').toLowerCase();

  if (key === 'trufin') {
    if (lang === 'id') {
      return {
        sayBold: 'verifikasi sebelum meminjam.',
        sayMuted: 'legal atau ilegal, cek dalam satu pencarian.',
        problemHeadline: 'banyak orang sulit membedakan aplikasi pinjaman yang aman',
        solutionHeadline: 'satu direktori resmi, diverifikasi langsung oleh tim',
        challengeHeadline: 'menandai penipuan sebelum era llm mudah diakses',
        impactHeadline: 'kejelasan finansial untuk publik dalam skala luas',
        problemNodes: ['aplikasi pinjol ilegal', 'pencurian data pribadi', 'eksploitasi finansial'],
        solutionFlow: ['crawl data', 'tinjau manual', 'validasi izin', 'api publik'],
        challengeFlow: ['heuristik pola', 'scraper regulasi', 'penandaan real-time'],
      };
    }
    return {
      sayBold: 'verify before you borrow.',
      sayMuted: 'legal or illegal, know it in one search.',
      problemHeadline: 'people can’t tell which loan app is safe',
      solutionHeadline: 'one directory, checked by humans',
      challengeHeadline: 'flagging fraud before LLMs were within reach',
      impactHeadline: 'clarity for people, at scale',
      problemNodes: ['illegal lending app', 'stolen personal data', 'financial exploitation'],
      solutionFlow: ['crawl', 'review', 'approve', 'public api'],
      challengeFlow: ['pattern heuristics', 'regulatory scrapers', 'real-time flag'],
    };
  }

  if (key === 'zylo') {
    if (lang === 'id') {
      return {
        sayBold: 'hosting cepat. deploy mudah.',
        sayMuted: 'cloud hosting yang dibangun untuk developer.',
        problemHeadline: 'hosting seharusnya bukan menjadi penghalang',
        solutionHeadline: 'infrastruktur cepat, ramah developer',
        challengeHeadline: 'membangun pencari domain mandiri tanpa biaya api',
        impactHeadline: 'hosting andal dalam skala luas',
        problemNodes: ['biaya awal tinggi', 'panel rumit', 'biaya perpanjangan tersembunyi'],
        solutionFlow: ['git push', 'rak ssd nvme', 'live · 1 klik'],
        challengeFlow: ['ketik domain', 'query rdap', 'terverifikasi'],
      };
    }
    return {
      sayBold: 'host fast. deploy easy.',
      sayMuted: 'cloud hosting built for developers.',
      problemHeadline: "hosting shouldn't be a barrier",
      solutionHeadline: 'fast infrastructure, developer-friendly',
      challengeHeadline: 'building an independent domain lookup',
      impactHeadline: 'reliable hosting, at scale',
      problemNodes: ['high entry price', 'convoluted panel', 'hidden renewal'],
      solutionFlow: ['push code', 'nvme ssd rack', 'deployed'],
      challengeFlow: ['type a domain', 'query rdap', 'result'],
    };
  }

  if (key === 'krigstudio') {
    if (lang === 'id') {
      return {
        sayBold: 'undangan yang terasa seperti dirimu.',
        sayMuted: 'dirancang khusus untuk setiap pasangan.',
        problemHeadline: 'semua undangan terlihat seragam',
        solutionHeadline: 'dirancang personal, pasangan demi pasangan',
        challengeHeadline: 'editor drag-and-drop yang tetap responsif',
        impactHeadline: 'dipercaya untuk kesan pertama yang berkesan',
        problemNodes: ['template sama, di mana-mana'],
        solutionFlow: ['pilih palet', 'tata letak personal'],
        challengeFlow: ['geser ke posisi', 'pengaturan live'],
      };
    }
    return {
      sayBold: 'invitations that feel like you.',
      sayMuted: 'made for every couple.',
      problemHeadline: 'every invitation looked the same',
      solutionHeadline: 'custom-tailored, couple by couple',
      challengeHeadline: 'a drag-and-drop editor that stays responsive',
      impactHeadline: 'trusted for lasting first impressions',
      problemNodes: ['same template, everywhere'],
      solutionFlow: ['pick a palette', 'your own layout'],
      challengeFlow: ['drag to place', 'live settings'],
    };
  }

  if (key === 'waynx') {
    if (lang === 'id') {
      return {
        sayBold: 'berbicara sekali.',
        sayMuted: 'dipahami dalam setiap bahasa.',
        problemHeadline: 'percakapan sering terputus karena batas bahasa',
        solutionHeadline: 'satu pembicara, setiap pendengar langsung paham',
        challengeHeadline: 'menjaga terjemahan live tetap sinkron',
        impactHeadline: 'saling paham di momen yang sama',
        problemNodes: ['pembicara', 'pendengar', 'koneksi terputus'],
        solutionFlow: ['satu pembicara', 'bahasa pilihan tiap pendengar'],
        challengeFlow: ['deteksi', 'cocokkan glosarium', 'putar suara'],
      };
    }
    return {
      sayBold: 'speak once.',
      sayMuted: 'be heard in every language.',
      problemHeadline: 'conversations break down across languages',
      solutionHeadline: 'one speaker, every listener understands',
      challengeHeadline: 'keeping live translation in sync',
      impactHeadline: 'understanding in the moment',
      problemNodes: ['speaker', 'listener', 'dropped connection'],
      solutionFlow: ['one speaker', 'own language per listener'],
      challengeFlow: ['detect', 'match glossary', 'playback'],
    };
  }

  if (key === 'prolab') {
    if (lang === 'id') {
      return {
        sayBold: 'bangun proyek, kunci dana dengan adil.',
        sayMuted: 'rekrutmen talenta terukur dengan pencairan escrow bertahap.',
        problemHeadline: 'sulit menjaga kontrol anggaran dan keamanan transaksi tim lepas',
        solutionHeadline: 'batas bid per jam, verifikasi pro/vip, dan escrow 3 tahap',
        challengeHeadline: 'merancang alur escrow 30/45/25 dengan arbitrase kode 48 jam',
        impactHeadline: 'kolaborasi pemilik proyek dan freelancer yang transparan',
        problemNodes: ['tarif tidak terkontrol', 'risiko gagal bayar', 'sengketa serah terima kode'],
        solutionFlow: ['set batas bid', 'verifikasi pro/vip', 'escrow 3 tahap', 'hak milik 100%'],
        challengeFlow: ['vault terpisah', 'audit milestone', 'arbitrase 48 jam'],
      };
    }
    return {
      sayBold: 'scope the project, lock milestones fairly.',
      sayMuted: 'structured tech hiring backed by 3-stage escrow protection.',
      problemHeadline: 'unpredictable freelance rates and fragile payment trust',
      solutionHeadline: 'hourly bid caps, verified PRO/VIP badges, and milestone vaults',
      challengeHeadline: 'architecting 30/45/25 automated payouts and 48h code arbitration',
      impactHeadline: 'transparent collaboration for founders and independent engineers',
      problemNodes: ['runaway hourly bids', 'unverified talent', 'source code disputes'],
      solutionFlow: ['hourly cap', 'open or invite', '3-stage escrow', '100% IP transfer'],
      challengeFlow: ['virtual vault', 'milestone release', '48h arbitration'],
    };
  }

  if (key === 'scotchy') {
    if (lang === 'id') {
      return {
        sayBold: 'pindai meja, langsung seduh di dapur.',
        sayMuted: 'menu qr tanpa aplikasi yang terhubung penuh ke kasir.',
        problemHeadline: 'menu cetak mahal dan sistem pemesanan terputus dari dapur',
        solutionHeadline: 'menu qr kustomisasi live, qris instan, dan webhook pos real-time',
        challengeHeadline: 'sinkronisasi stok 1-klik dengan cetak struk thermal otomatis',
        impactHeadline: 'operasional kafe lebih cepat dari meja hingga barista',
        problemNodes: ['cetak ulang menu mahal', 'antrean kasir menumpuk', 'stok habis terlambat update'],
        solutionFlow: ['scan qr meja', 'bayar qris', 'cetak dapur', 'sync webhook pos'],
        challengeFlow: ['studio tema', 'toggle stok 1-klik', 'printer lan/bluetooth'],
      };
    }
    return {
      sayBold: 'scan at the table, brew straight at the bar.',
      sayMuted: 'app-free QR menus wired directly into kitchen printers and POS.',
      problemHeadline: 'costly printed menus disconnected from live bar operations',
      solutionHeadline: 'live theme studio, instant QRIS checkout, and signed POS webhooks',
      challengeHeadline: 'zero-lag inventory sync paired with automated thermal kitchen receipts',
      impactHeadline: 'faster table turns from morning rush to multi-outlet chains',
      problemNodes: ['reprint waste', 'app download friction', 'out-of-sync bar stock'],
      solutionFlow: ['table QR scan', 'QRIS checkout', 'kitchen print', 'HMAC webhook'],
      challengeFlow: ['theme studio', '1-click stock mute', 'thermal print sync'],
    };
  }

  // Smart fallback for custom projects
  const firstSentenceEnd = project.summary?.indexOf('.') ?? -1;
  const fallbackBold =
    firstSentenceEnd > 12 && firstSentenceEnd < 80
      ? project.summary.slice(0, firstSentenceEnd + 1)
      : project.title.split('|')[0]?.trim() || project.title;
  const fallbackMuted =
    firstSentenceEnd > 12 && firstSentenceEnd < 80
      ? project.summary.slice(firstSentenceEnd + 1).trim()
      : project.category;

  const techSteps = (project.tech || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3);

  return {
    sayBold: fallbackBold,
    sayMuted: fallbackMuted,
    problemHeadline: lang === 'id' ? 'latar belakang & tantangan utama' : 'context & core friction',
    solutionHeadline: lang === 'id' ? 'arsitektur produk & solusi terarah' : 'focused product architecture',
    challengeHeadline: lang === 'id' ? 'penyelesaian kendala teknis' : 'engineering through constraints',
    impactHeadline: lang === 'id' ? 'hasil terukur di produksi' : 'measurable outcomes in production',
    problemNodes: project.deliverables?.slice(0, 3).length
      ? project.deliverables.slice(0, 3)
      : [project.category, project.role, project.year],
    solutionFlow: project.deliverables?.slice(0, 4).length
      ? project.deliverables.slice(0, 4)
      : ['discover', 'architect', 'build', 'ship'],
    challengeFlow: techSteps.length ? techSteps : ['architecture', 'optimization', 'production'],
  };
};

export const ProjectDetailPage: React.FC<Props> = ({
  project,
  lang,
  onBack,
  onSelectProject,
  allProjects,
}) => {
  const [selectedScreenIndex, setSelectedScreenIndex] = useState<number | null>(null);
  const [activeChapter, setActiveChapter] = useState<string>('problem');

  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const labels = {
    id: {
      overview: '[ringkasan]',
      company: '[perusahaan]',
      role: '[peran]',
      type: '[tipe]',
      tech: '[teknologi]',
      problem: 'latar belakang',
      decisions: 'solusi & keputusan',
      challenge: 'tantangan teknis',
      impact: 'dampak',
      screens: '[screens]',
      backToWorks: '• kembali ke karya',
      clickToZoom: 'klik untuk memperbesar',
      close: 'tutup',
      screenCount: 'tampilan layar',
    },
    en: {
      overview: '[overview]',
      company: '[company]',
      role: '[role]',
      type: '[type]',
      tech: '[tech]',
      problem: 'problem & background',
      decisions: 'solutions & decisions',
      challenge: 'technical challenge',
      impact: 'impact',
      screens: '[screens]',
      backToWorks: '• back to works',
      clickToZoom: 'click to zoom screen',
      close: 'close',
      screenCount: 'screens',
    },
    de: {
      overview: '[überblick]',
      company: '[unternehmen]',
      role: '[rolle]',
      type: '[typ]',
      tech: '[technologie]',
      problem: 'problem & hintergrund',
      decisions: 'lösungen & entscheidungen',
      challenge: 'technische herausforderung',
      impact: 'wirkung',
      screens: '[screens]',
      backToWorks: '• zurück zu den werken',
      clickToZoom: 'klicken zum vergrößern',
      close: 'schließen',
      screenCount: 'ansichten',
    },
    ja: {
      overview: '[概要]',
      company: '[クライアント]',
      role: '[担当領域]',
      type: '[カテゴリ]',
      tech: '[技術スタック]',
      problem: '背景と課題',
      decisions: '設計方針と解決策',
      challenge: '技術的挑戦',
      impact: '成果・影響',
      screens: '[screens]',
      backToWorks: '• 実績一覧へ戻る',
      clickToZoom: 'クリックして拡大',
      close: '閉じる',
      screenCount: '画面プレビュー',
    },
  };

  const l = labels[lang] || labels.en;
  const editorial = useMemo(() => getEditorialMeta(project, lang), [project, lang]);
  const screenItems = useMemo(() => getProjectScreens(project, lang), [project, lang]);
  const safeLiveUrl = useMemo(() => getSafeUrl(project.liveUrl), [project.liveUrl]);
  const nextProject = useMemo(
    () =>
      allProjects.find((p) => p.id === project.nextProjectId) ||
      allProjects.find((p) => p.id !== project.id) ||
      allProjects[0],
    [allProjects, project.id, project.nextProjectId]
  );

  const chapters = useMemo(() => {
    const list = [
      { id: 'problem', label: l.problem },
      { id: 'solution', label: l.decisions },
    ];
    if (project.challenge) {
      list.push({ id: 'challenge', label: l.challenge });
    }
    list.push({ id: 'impact', label: l.impact });
    return list;
  }, [l.problem, l.decisions, l.challenge, l.impact, project.challenge]);

  const titleWords = useMemo(() => project.title.split(/\s+/).filter(Boolean), [project.title]);

  // Reset scroll to top on project switch
  useEffect(() => {
    setSelectedScreenIndex(null);
    setActiveChapter('problem');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }, [project.id]);

  // Scroll progress bar & frame image subtle parallax (--pd-y)
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const updateScrollEffects = () => {
      rafId = 0;
      const scrollMax = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollMax > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollMax)) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      if (!calm && rootRef.current) {
        const frames = rootRef.current.querySelectorAll<HTMLElement>('.pd-frame-img');
        const vhHalf = window.innerHeight / 2;
        frames.forEach((img) => {
          const parent = img.parentElement;
          if (!parent) return;
          const rect = parent.getBoundingClientRect();
          const offset = (rect.top + rect.height / 2 - vhHalf) * -0.035;
          img.style.setProperty('--pd-y', `${offset.toFixed(2)}px`);
        });
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollEffects);
      }
    };

    updateScrollEffects();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [project.id, screenItems.length]);

  // Chapter active TOC tracking + reveal + stat number count-up
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Sticky TOC IntersectionObserver
    const chapterEls = Array.from(root.querySelectorAll('[data-pd-chapter]')) as HTMLElement[];
    const tocObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-pd-chapter');
            if (id) setActiveChapter(id);
          }
        });
      },
      { rootMargin: '-28% 0px -60% 0px' }
    );
    chapterEls.forEach((el) => tocObserver.observe(el));

    // 2. Scroll reveal + stat count-up
    const revealEls = Array.from(root.querySelectorAll('.pd-rv')) as HTMLElement[];
    const activeCountRafs: number[] = [];

    if (calm) {
      revealEls.forEach((el) => el.classList.add('in'));
      return () => {
        tocObserver.disconnect();
      };
    }

    // Reset `.in` on project change so elements animate cleanly on transition
    revealEls.forEach((el) => el.classList.remove('in'));

    const runCountUp = (el: HTMLElement) => {
      if (el.dataset.counted === 'true') return;
      el.dataset.counted = 'true';
      const targetText = el.dataset.countText || el.textContent || '';
      const match = targetText.match(/[\d.]+/);
      if (!match) return;

      const endVal = parseFloat(match[0]);
      if (Number.isNaN(endVal)) return;
      const decimals = match[0].includes('.') ? 1 : 0;
      const startTime = performance.now();
      const duration = 1200;

      const tick = (now: number) => {
        const k = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - k, 3);
        el.textContent =
          k < 1 ? targetText.replace(match[0], (endVal * eased).toFixed(decimals)) : targetText;
        if (k < 1) {
          const id = window.requestAnimationFrame(tick);
          activeCountRafs.push(id);
        }
      };

      const id = window.requestAnimationFrame(tick);
      activeCountRafs.push(id);
    };

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          target.classList.add('in');
          target.querySelectorAll<HTMLElement>('[data-count-text]').forEach(runCountUp);
          revealObserver.unobserve(target);
        });
      },
      { threshold: 0.08 }
    );

    revealEls.forEach((el) => revealObserver.observe(el));

    return () => {
      tocObserver.disconnect();
      revealObserver.disconnect();
      activeCountRafs.forEach((id) => window.cancelAnimationFrame(id));
    };
  }, [project.id, lang, project.challenge]);

  const openLightbox = (index: number) => {
    try {
      uiSfx.playClick();
    } catch {}
    setSelectedScreenIndex(index);
  };

  const closeLightbox = () => {
    try {
      uiSfx.playClick();
    } catch {}
    setSelectedScreenIndex(null);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      uiSfx.playClick();
    } catch {}
    setSelectedScreenIndex((prev) =>
      prev !== null ? (prev - 1 + screenItems.length) % screenItems.length : 0
    );
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      uiSfx.playClick();
    } catch {}
    setSelectedScreenIndex((prev) => (prev !== null ? (prev + 1) % screenItems.length : 0));
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (selectedScreenIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedScreenIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setSelectedScreenIndex((prev) =>
          prev !== null ? (prev - 1 + screenItems.length) % screenItems.length : 0
        );
      } else if (e.key === 'ArrowRight') {
        setSelectedScreenIndex((prev) => (prev !== null ? (prev + 1) % screenItems.length : 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedScreenIndex, screenItems.length]);

  const handleTocClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const target = document.getElementById(`pd-${targetId}`);
    if (!target) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    setActiveChapter(targetId);
  };

  const activeScreen = selectedScreenIndex !== null ? screenItems[selectedScreenIndex] : null;
  const displayLiveHost = project.liveUrl?.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const isZyloProject =
    (project.id || project.imageType || '').toLowerCase() === 'zylo' ||
    project.imageType === 'zylo';
  const isKrigProject =
    (project.id || project.imageType || '').toLowerCase() === 'krigstudio' ||
    project.imageType === 'krigstudio';
  const isWaynxProject =
    (project.id || project.imageType || '').toLowerCase() === 'waynx' ||
    project.imageType === 'waynx';
  const isProlabProject =
    (project.id || project.imageType || '').toLowerCase() === 'prolab' ||
    project.imageType === 'prolab';
  const isScotchyProject =
    (project.id || project.imageType || '').toLowerCase() === 'scotchy' ||
    project.imageType === 'scotchy';

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-white dark:bg-[#09090b] text-[#141416] dark:text-zinc-100 font-sans selection:bg-[#141416] dark:selection:bg-zinc-100 selection:text-white dark:selection:text-zinc-950 transition-colors duration-300"
    >
      {/* Top 2px Editorial Scroll Progress Bar */}
      <div ref={progressBarRef} className="pd-bar" aria-hidden="true" />

      <main className="w-[min(880px,100%-40px)] mx-auto pt-28 sm:pt-32 pb-20 text-[14px] leading-[1.6]">
        {/* ------------------------------------------------------------- */}
        {/* HERO TITLE & OVERVIEW SPLIT */}
        {/* ------------------------------------------------------------- */}
        <h1
          key={project.id}
          aria-label={project.title}
          className="text-[clamp(34px,5.4vw,52px)] font-medium leading-[1.12] tracking-[-0.04em] mb-10 text-[#141416] dark:text-zinc-50 lowercase"
        >
          {titleWords.map((word, idx) => (
            <React.Fragment key={`${project.id}-w-${idx}`}>
              <span className="pd-word" aria-hidden="true">
                <span
                  className="pd-word-inner"
                  style={{ '--pd-i': idx } as React.CSSProperties}
                >
                  {word}
                </span>
              </span>
              {idx < titleWords.length - 1 ? ' ' : ''}
            </React.Fragment>
          ))}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-2.5 md:gap-10 items-start">
          <div className="pd-rv text-[12px] text-[#9a9da5] dark:text-zinc-500 font-normal lowercase pt-1">
            {l.overview}
          </div>

          <div>
            <p className="pd-rv text-[clamp(22px,3vw,30px)] font-normal leading-[1.3] tracking-[-0.015em] text-[#9a9da5] dark:text-zinc-500 lowercase">
              <span className="font-medium text-[#141416] dark:text-zinc-100">
                {editorial.sayBold}
              </span>{' '}
              {editorial.sayMuted}
            </p>

            <p className="pd-rv text-[#6b6e76] dark:text-zinc-400 max-w-[680px] mt-4 mb-6 text-[14px] leading-[1.65]">
              {project.summary || project.description}
            </p>

            {safeLiveUrl && displayLiveHost && (
              <div className="pd-rv flex items-center gap-3">
                <a
                  href={safeLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group/btn inline-flex items-center gap-2.5 bg-[#222326] hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 rounded-full px-[18px] py-[9px] font-medium text-[12px] transition-colors cursor-pointer select-none min-h-[38px]"
                >
                  <span
                    className="pd-live-dot w-1.5 h-1.5 rounded-full bg-[#10c98a] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="lowercase">{displayLiveHost}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-[2px] group-hover/btn:-translate-y-[2px]"
                  />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Hairline Definition Metadata List */}
        <dl className="mt-14">
          {[
            { label: l.company, value: project.company || project.client },
            { label: l.role, value: project.role },
            { label: l.type, value: project.type || project.category },
            { label: l.tech, value: project.tech },
          ].map((row) => (
            <div
              key={row.label}
              className="pd-rv grid grid-cols-1 md:grid-cols-[200px_1fr] gap-1.5 md:gap-10 py-3 border-t border-[#f1f1f3] dark:border-zinc-800/80"
            >
              <dt className="text-[#9a9da5] dark:text-zinc-500 text-[12px] font-normal lowercase">
                {row.label}
              </dt>
              <dd className="text-[#141416] dark:text-zinc-200 text-[13.5px] font-normal lowercase">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* ------------------------------------------------------------- */}
        {/* STICKY LEFT TOC + CHAPTERS */}
        {/* ------------------------------------------------------------- */}
        <div className="mt-24 sm:mt-28 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-10 items-start">
          <nav
            aria-label="case study chapters"
            className="hidden md:grid sticky top-24 self-start text-[12px]"
          >
            {chapters.map((ch) => {
              const isActive = activeChapter === ch.id;
              return (
                <a
                  key={ch.id}
                  href={`#pd-${ch.id}`}
                  onClick={(e) => handleTocClick(e, ch.id)}
                  className={`py-1.5 pl-3 border-l-2 transition-colors lowercase ${
                    isActive
                      ? 'text-[#141416] dark:text-zinc-100 border-[#c92a37] font-medium'
                      : 'text-[#9a9da5] dark:text-zinc-500 border-[#ececef] dark:border-zinc-800 hover:text-[#c92a37] dark:hover:text-[#e04854]'
                  }`}
                >
                  {ch.label}
                </a>
              );
            })}
          </nav>

          <div className="space-y-24 sm:space-y-32">
            {/* Chapter 1: Problem & Background */}
            <section
              id="pd-problem"
              data-pd-chapter="problem"
              className="scroll-mt-24"
            >
              <span className="md:hidden block text-[12px] text-[#9a9da5] dark:text-zinc-500 mb-1.5 lowercase">
                [{l.problem}]
              </span>
              <h2 className="pd-rv text-[24px] sm:text-[28px] font-medium leading-[1.28] tracking-[-0.02em] text-[#141416] dark:text-zinc-50 mb-3 lowercase">
                {editorial.problemHeadline}
              </h2>
              <p className="pd-rv text-[#6b6e76] dark:text-zinc-400 text-[14px] leading-[1.68]">
                {project.problem}
              </p>

              {isZyloProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'ilustrasi biaya awal tinggi, panel rumit, dan perpanjangan tersembunyi'
                        : 'illustration of high entry price, convoluted panel, and hidden renewal'
                    }
                  >
                    <path className="pd-svg-track" d="M212 110 H238" />
                    <path className="pd-svg-track" d="M402 110 H438" />

                    <g className="pd-svg-bob">
                      <rect className="pd-svg-card" x="40" y="55" width="170" height="110" rx="20" />
                      <circle cx="72" cy="110" r="9" fill="none" stroke="var(--pd-track)" strokeWidth="2" />
                      <text className="pd-svg-ink" x="94" y="122" fontSize="34" fontWeight="500">
                        $$$
                      </text>
                    </g>
                    <text className="pd-svg-label" x="125" y="196">
                      {editorial.problemNodes[0]}
                    </text>

                    <rect className="pd-svg-card" x="240" y="40" width="160" height="140" rx="20" />
                    <line className="pd-svg-rail" x1="264" y1="85" x2="376" y2="85" />
                    <line className="pd-svg-rail" x1="264" y1="115" x2="376" y2="115" />
                    <line className="pd-svg-rail" x1="264" y1="145" x2="376" y2="145" />
                    <circle className="pd-svg-knob-1 pd-svg-ink" cx="292" cy="85" r="7" />
                    <circle className="pd-svg-knob-2 pd-svg-ink" cx="354" cy="115" r="7" />
                    <circle className="pd-svg-knob-3 pd-svg-ink" cx="310" cy="145" r="7" />
                    <text className="pd-svg-label" x="320" y="196">
                      {editorial.problemNodes[1]}
                    </text>

                    <g className="pd-svg-bob-slow">
                      <rect className="pd-svg-card" x="440" y="45" width="160" height="120" rx="20" />
                      <rect className="pd-svg-bar-bg" x="460" y="70" width="90" height="6" rx="3" />
                      <rect className="pd-svg-bar-bg" x="460" y="88" width="120" height="6" rx="3" />
                      <rect className="pd-svg-bar-bg" x="460" y="106" width="70" height="6" rx="3" />
                      <rect className="pd-svg-red pd-svg-redline" x="460" y="128" width="120" height="14" rx="7" />
                    </g>
                    <text className="pd-svg-label" x="520" y="196">
                      {editorial.problemNodes[2]}
                    </text>
                  </svg>
                </div>
              ) : isKrigProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'grid kartu undangan yang seragam, satu kartu bertanda merah'
                        : 'grid of identical invitation cards with one highlighted in red'
                    }
                  >
                    <g className="pd-svg-tile">
                      <rect className="pd-svg-card" x="70" y="24" width="130" height="70" rx="12" />
                      <rect className="pd-svg-bar-bg" x="88" y="40" width="50" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="88" y="56" width="94" height="4" rx="2" />
                      <rect className="pd-svg-soft" x="88" y="66" width="70" height="4" rx="2" />
                    </g>
                    <g className="pd-svg-tile d1">
                      <rect className="pd-svg-card" x="255" y="24" width="130" height="70" rx="12" />
                      <rect className="pd-svg-bar-bg" x="273" y="40" width="50" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="273" y="56" width="94" height="4" rx="2" />
                      <rect className="pd-svg-soft" x="273" y="66" width="70" height="4" rx="2" />
                    </g>
                    <g className="pd-svg-tile d2">
                      <rect className="pd-svg-card" x="440" y="24" width="130" height="70" rx="12" />
                      <rect className="pd-svg-bar-bg" x="458" y="40" width="50" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="458" y="56" width="94" height="4" rx="2" />
                      <rect className="pd-svg-soft" x="458" y="66" width="70" height="4" rx="2" />
                    </g>

                    <g className="pd-svg-tile d1">
                      <rect className="pd-svg-card" x="70" y="110" width="130" height="70" rx="12" />
                      <rect className="pd-svg-bar-bg" x="88" y="126" width="50" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="88" y="142" width="94" height="4" rx="2" />
                      <rect className="pd-svg-soft" x="88" y="152" width="70" height="4" rx="2" />
                    </g>
                    <g className="pd-svg-tile d3">
                      <rect className="pd-svg-card" x="255" y="110" width="130" height="70" rx="12" />
                      <rect className="pd-svg-bar-bg" x="273" y="126" width="50" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="273" y="142" width="94" height="4" rx="2" />
                      <rect className="pd-svg-soft" x="273" y="152" width="70" height="4" rx="2" />
                    </g>

                    <rect
                      className="pd-svg-guide-on"
                      x="440"
                      y="110"
                      width="130"
                      height="70"
                      rx="12"
                      fill="none"
                      stroke="#c92a37"
                      strokeWidth="2"
                    />
                    <rect className="pd-svg-card" x="440" y="110" width="130" height="70" rx="12" />
                    <rect className="pd-svg-bar-bg" x="458" y="126" width="50" height="6" rx="3" />
                    <rect className="pd-svg-soft" x="458" y="142" width="94" height="4" rx="2" />
                    <rect className="pd-svg-soft" x="458" y="152" width="70" height="4" rx="2" />

                    <text className="pd-svg-label" x="320" y="206">
                      {editorial.problemNodes[0]}
                    </text>
                  </svg>
                </div>
              ) : isWaynxProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'percakapan terputus antara pembicara dan pendengar yang beda bahasa'
                        : 'broken conversation connection between speaker and listener across languages'
                    }
                  >
                    <g className="pd-svg-bubble-l">
                      <rect className="pd-svg-card" x="60" y="44" width="180" height="70" rx="18" />
                      <text className="pd-svg-title" x="150" y="84" textAnchor="middle">
                        hello team
                      </text>
                    </g>

                    <path
                      className="pd-svg-crack"
                      d="M240 79 L280 95 L262 112 L310 128 L290 146 L360 150 L400 140"
                    />

                    <g className="pd-svg-bubble-r">
                      <rect className="pd-svg-card" x="400" y="106" width="180" height="70" rx="18" />
                      <rect className="pd-svg-bar-bg" x="422" y="130" width="120" height="8" rx="4" />
                      <rect className="pd-svg-soft" x="422" y="146" width="80" height="8" rx="4" />
                    </g>

                    <text className="pd-svg-label" x="150" y="206">
                      {editorial.problemNodes[0]}
                    </text>
                    <text className="pd-svg-label" x="490" y="206">
                      {editorial.problemNodes[1]}
                    </text>
                    <text className="pd-svg-label" x="320" y="206">
                      {editorial.problemNodes[2]}
                    </text>
                  </svg>
                </div>
              ) : isScotchyProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'menu kertas dengan harga dicoret, siklus cetak ulang, dan aplikasi yang minta diunduh'
                        : 'paper menu with strikethrough price, reprint cycle, and app download prompt'
                    }
                  >
                    <g className="pd-svg-bob">
                      <rect className="pd-svg-card" x="50" y="40" width="160" height="150" rx="14" />
                      <rect className="pd-svg-soft" x="72" y="62" width="80" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="72" y="86" width="90" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="72" y="110" width="70" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="72" y="134" width="84" height="6" rx="3" />
                      <rect className="pd-svg-bar-bg" x="168" y="62" width="26" height="6" rx="3" />
                      <rect className="pd-svg-bar-bg" x="168" y="110" width="26" height="6" rx="3" />
                      <line className="pd-svg-strike" x1="72" y1="86" x2="172" y2="86" />
                    </g>
                    <circle
                      className="pd-svg-ring"
                      cx="280"
                      cy="110"
                      r="26"
                      fill="none"
                      stroke="#c9cbd2"
                      strokeWidth="2"
                      strokeDasharray="6 6"
                    />
                    <text className="pd-svg-label" x="280" y="114" style={{ fill: 'var(--ink)' }}>
                      reprint
                    </text>
                    <rect className="pd-svg-card" x="390" y="34" width="120" height="152" rx="20" />
                    <rect className="pd-svg-soft" x="404" y="80" width="92" height="60" rx="10" />
                    <text className="pd-svg-title" x="450" y="108" textAnchor="middle" style={{ fontSize: '11px' }}>
                      install app?
                    </text>
                    <circle className="pd-svg-dot-red pd-svg-blink" cx="490" cy="58" r="5" />

                    <text className="pd-svg-label" x="130" y="206">{editorial.problemNodes[0] || 'paper menu'}</text>
                    <text className="pd-svg-label" x="280" y="206">{editorial.problemNodes[1] || 'reprint cost'}</text>
                    <text className="pd-svg-label" x="450" y="206">{editorial.problemNodes[2] || 'app download'}</text>
                  </svg>
                </div>
              ) : (
                <div className="pd-rv pd-viz mt-7 bg-[#fafafa] dark:bg-zinc-900/60 rounded-[22px] p-5 sm:p-7 flex flex-col gap-2.5 border border-[#f1f1f3] dark:border-zinc-800/70">
                  {editorial.problemNodes.map((item, idx) => (
                    <div
                      key={`prob-${idx}`}
                      style={{ '--pd-i': idx } as React.CSSProperties}
                      className="pd-viz-node bg-white dark:bg-zinc-950/90 rounded-[10px] px-4 py-3.5 text-[12.5px] text-[#141416] dark:text-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_10px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_10px_24px_rgba(0,0,0,0.25)] flex items-center gap-2.5 lowercase"
                    >
                      <span
                        className="pd-list-dot w-[7px] h-[7px] rounded-full bg-[#c92a37] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Chapter 2: Solutions & Decisions */}
            <section
              id="pd-solution"
              data-pd-chapter="solution"
              className="scroll-mt-24"
            >
              <span className="md:hidden block text-[12px] text-[#9a9da5] dark:text-zinc-500 mb-1.5 lowercase">
                [{l.decisions}]
              </span>
              <h2 className="pd-rv text-[24px] sm:text-[28px] font-medium leading-[1.28] tracking-[-0.02em] text-[#141416] dark:text-zinc-50 mb-3 lowercase">
                {editorial.solutionHeadline}
              </h2>
              <p className="pd-rv text-[#6b6e76] dark:text-zinc-400 text-[14px] leading-[1.68]">
                {project.decisions}
              </p>

              {isZyloProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'alur git push ke rak server NVMe lalu live dalam satu klik'
                        : 'flow from git push to NVMe server rack and live in one click'
                    }
                  >
                    <rect className="pd-svg-card" x="30" y="80" width="130" height="60" rx="14" />
                    <text className="pd-svg-title" x="95" y="116" textAnchor="middle">
                      git push
                    </text>

                    <path className="pd-svg-track" d="M160 110 H248" />
                    <circle className="pd-svg-red" r="4">
                      <animateMotion dur="2s" repeatCount="indefinite" path="M160 110 H248" />
                    </circle>
                    <circle className="pd-svg-red" r="4">
                      <animateMotion dur="2s" begin="1s" repeatCount="indefinite" path="M160 110 H248" />
                    </circle>

                    <rect className="pd-svg-card" x="248" y="40" width="172" height="140" rx="16" />
                    <rect className="pd-svg-soft" x="262" y="56" width="144" height="30" rx="8" />
                    <rect className="pd-svg-soft" x="262" y="96" width="144" height="30" rx="8" />
                    <rect className="pd-svg-soft" x="262" y="136" width="144" height="30" rx="8" />

                    <circle className="pd-svg-green pd-svg-led" cx="276" cy="71" r="4" />
                    <circle className="pd-svg-green pd-svg-led d1" cx="276" cy="111" r="4" />
                    <circle className="pd-svg-green pd-svg-led d2" cx="276" cy="151" r="4" />

                    <rect className="pd-svg-bar-bg" x="290" y="67" width="90" height="8" rx="4" />
                    <rect className="pd-svg-bar-fg" x="290" y="67" width="90" height="8" rx="4" />
                    <rect className="pd-svg-bar-bg" x="290" y="107" width="90" height="8" rx="4" />
                    <rect className="pd-svg-bar-fg d1" x="290" y="107" width="90" height="8" rx="4" />
                    <rect className="pd-svg-bar-bg" x="290" y="147" width="90" height="8" rx="4" />
                    <rect className="pd-svg-bar-fg d2" x="290" y="147" width="90" height="8" rx="4" />

                    <path className="pd-svg-track" d="M420 110 H458" />
                    <circle className="pd-svg-green" r="4">
                      <animateMotion dur="2s" begin="0.5s" repeatCount="indefinite" path="M420 110 H458" />
                    </circle>

                    <rect className="pd-svg-card" x="458" y="80" width="152" height="60" rx="14" />
                    <circle className="pd-svg-green pd-svg-led" cx="482" cy="110" r="5" />
                    <text className="pd-svg-title" x="498" y="115">
                      {lang === 'id' ? 'live · 1 klik' : 'live · 1 click'}
                    </text>

                    <text className="pd-svg-label" x="95" y="196">
                      {editorial.solutionFlow[0]}
                    </text>
                    <text className="pd-svg-label" x="334" y="196">
                      {editorial.solutionFlow[1]}
                    </text>
                    <text className="pd-svg-label" x="534" y="196">
                      {editorial.solutionFlow[2]}
                    </text>
                  </svg>
                </div>
              ) : isKrigProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'memilih palet warna lalu kartu undangan berubah mengikuti pilihan'
                        : 'picking a color palette and seeing the invitation card update dynamically'
                    }
                  >
                    <rect className="pd-svg-card" x="30" y="40" width="50" height="140" rx="16" />
                    <circle cx="55" cy="70" r="11" fill="var(--pd-ink)" />
                    <circle cx="55" cy="110" r="11" fill="#c92a37" />
                    <circle cx="55" cy="150" r="11" fill="#1673d9" />
                    <circle
                      className="pd-svg-pick"
                      cx="55"
                      cy="70"
                      r="16"
                      fill="none"
                      stroke="var(--pd-ink)"
                      strokeWidth="1.5"
                    />

                    <rect className="pd-svg-card" x="200" y="36" width="260" height="148" rx="16" />
                    <circle className="pd-svg-accent" cx="254" cy="90" r="26" />
                    <rect className="pd-svg-bar-bg" x="302" y="78" width="120" height="10" rx="5" />
                    <rect className="pd-svg-soft" x="302" y="96" width="84" height="8" rx="4" />
                    <rect className="pd-svg-soft" x="228" y="142" width="200" height="6" rx="3" />
                    <rect className="pd-svg-soft" x="228" y="156" width="150" height="6" rx="3" />

                    <text className="pd-svg-label" x="95" y="206">
                      {editorial.solutionFlow[0]}
                    </text>
                    <text className="pd-svg-label" x="330" y="206">
                      {editorial.solutionFlow[1]}
                    </text>
                  </svg>
                </div>
              ) : isWaynxProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'satu aliran suara dibagi ke pendengar dengan bahasa masing-masing'
                        : 'one audio stream routed to multiple listeners in their chosen languages'
                    }
                  >
                    <circle cx="95" cy="110" r="36" fill="var(--pd-ink)" />
                    <text
                      x="95"
                      y="115"
                      fontSize="14"
                      fontWeight="500"
                      fill="var(--pd-card)"
                      textAnchor="middle"
                    >
                      live
                    </text>

                    <path className="pd-svg-track" d="M131 110 C230 110 250 58 380 58" />
                    <path className="pd-svg-track" d="M131 110 H380" />
                    <path className="pd-svg-track" d="M131 110 C230 110 250 162 380 162" />

                    <circle className="pd-svg-red" r="4">
                      <animateMotion
                        dur="2.4s"
                        repeatCount="indefinite"
                        path="M131 110 C230 110 250 58 380 58"
                      />
                    </circle>
                    <circle className="pd-svg-red" r="4">
                      <animateMotion dur="2.4s" begin="0.8s" repeatCount="indefinite" path="M131 110 H380" />
                    </circle>
                    <circle className="pd-svg-red" r="4">
                      <animateMotion
                        dur="2.4s"
                        begin="1.6s"
                        repeatCount="indefinite"
                        path="M131 110 C230 110 250 162 380 162"
                      />
                    </circle>

                    <rect className="pd-svg-card pd-svg-node" x="380" y="36" width="220" height="44" rx="12" />
                    <text className="pd-svg-title" x="398" y="63">
                      id · bahasa indonesia
                    </text>
                    <rect
                      className="pd-svg-card pd-svg-node d1"
                      x="380"
                      y="88"
                      width="220"
                      height="44"
                      rx="12"
                    />
                    <text className="pd-svg-title" x="398" y="115">
                      en · english
                    </text>
                    <rect
                      className="pd-svg-card pd-svg-node d2"
                      x="380"
                      y="140"
                      width="220"
                      height="44"
                      rx="12"
                    />
                    <text className="pd-svg-title" x="398" y="167">
                      es · español
                    </text>

                    <text className="pd-svg-label" x="95" y="206">
                      {editorial.solutionFlow[0]}
                    </text>
                    <text className="pd-svg-label" x="490" y="206">
                      {editorial.solutionFlow[1]}
                    </text>
                  </svg>
                </div>
              ) : isProlabProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'open bidding dan direct hire menuju badge talent terverifikasi, lalu escrow'
                        : 'open bidding and direct hire leading to verified talent badge and escrow'
                    }
                  >
                    <rect className="pd-svg-card" x="30" y="50" width="170" height="44" rx="12" />
                    <text className="pd-svg-title" x="115" y="77" textAnchor="middle">
                      open bidding
                    </text>
                    <rect className="pd-svg-card" x="30" y="136" width="170" height="44" rx="12" />
                    <text className="pd-svg-title" x="115" y="163" textAnchor="middle">
                      direct hire
                    </text>

                    <path className="pd-svg-track" d="M200 72 C250 72 260 110 294 110" />
                    <path className="pd-svg-track" d="M200 158 C250 158 260 110 294 110" />
                    <path className="pd-svg-track" d="M376 110 H430" />

                    <circle className="pd-svg-red" r="4">
                      <animateMotion dur="2.4s" repeatCount="indefinite" path="M200 72 C250 72 260 110 294 110" />
                    </circle>
                    <circle className="pd-svg-red" r="4">
                      <animateMotion dur="2.4s" begin="1.2s" repeatCount="indefinite" path="M200 158 C250 158 260 110 294 110" />
                    </circle>
                    <circle className="pd-svg-green" r="4">
                      <animateMotion dur="2s" begin="0.6s" repeatCount="indefinite" path="M376 110 H430" />
                    </circle>

                    <circle
                      cx="335"
                      cy="110"
                      r="41"
                      fill="var(--pd-card)"
                      stroke="var(--pd-ink)"
                      strokeWidth="2"
                    />
                    <circle
                      className="pd-svg-ring"
                      cx="335"
                      cy="110"
                      r="50"
                      fill="none"
                      stroke="#c92a37"
                      strokeWidth="1.5"
                      strokeDasharray="4 6"
                    />
                    <text
                      className="pd-svg-ink"
                      x="335"
                      y="106"
                      fontSize="14"
                      fontWeight="500"
                      textAnchor="middle"
                    >
                      PRO
                    </text>
                    <text className="pd-svg-label" x="335" y="122">
                      verified
                    </text>

                    <rect className="pd-svg-card" x="430" y="82" width="180" height="56" rx="14" />
                    <text className="pd-svg-title" x="450" y="108">
                      escrow · 0.75%
                    </text>
                    <text className="pd-svg-label" x="450" y="126" style={{ textAnchor: 'start' }}>
                      or 0% manual
                    </text>

                    <text className="pd-svg-label" x="115" y="206">
                      {editorial.solutionFlow[0]}
                    </text>
                    <text className="pd-svg-label" x="335" y="206">
                      {editorial.solutionFlow[1]}
                    </text>
                    <text className="pd-svg-label" x="520" y="206">
                      {editorial.solutionFlow[2]}
                    </text>
                  </svg>
                </div>
              ) : isScotchyProject ? (
                <div className="pd-rv pd-ill">
                  <svg
                    viewBox="0 0 640 220"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? 'scan QR, pilih opsi di ponsel, lalu tiket keluar ke dapur'
                        : 'scan QR, pick options on mobile, then kitchen ticket prints'
                    }
                  >
                    <rect className="pd-svg-card" x="40" y="50" width="120" height="120" rx="12" />
                    <rect className="pd-svg-qr" x="52" y="62" width="28" height="28" />
                    <rect fill="#fff" x="58" y="68" width="16" height="16" />
                    <rect className="pd-svg-qr" x="62" y="72" width="8" height="8" />
                    <rect className="pd-svg-qr" x="112" y="62" width="28" height="28" />
                    <rect fill="#fff" x="118" y="68" width="16" height="16" />
                    <rect className="pd-svg-qr" x="122" y="72" width="8" height="8" />
                    <rect className="pd-svg-qr" x="52" y="108" width="28" height="28" />
                    <rect fill="#fff" x="58" y="114" width="16" height="16" />
                    <rect className="pd-svg-qr" x="62" y="118" width="8" height="8" />
                    <rect className="pd-svg-qr" x="88" y="70" width="6" height="6" />
                    <rect className="pd-svg-qr" x="96" y="96" width="6" height="6" />
                    <rect className="pd-svg-qr" x="104" y="108" width="6" height="6" />
                    <rect className="pd-svg-qr" x="120" y="104" width="6" height="6" />
                    <rect className="pd-svg-qr" x="132" y="116" width="6" height="6" />
                    <rect className="pd-svg-qr" x="88" y="120" width="6" height="6" />
                    <rect className="pd-svg-qr" x="112" y="128" width="6" height="6" />
                    <rect className="pd-svg-qr" x="72" y="144" width="6" height="6" />
                    <rect className="pd-svg-qr" x="96" y="140" width="6" height="6" />
                    <rect className="pd-svg-qr" x="120" y="144" width="6" height="6" />

                    <path className="pd-svg-track" d="M170 110 H230" />
                    <circle className="pd-svg-dot-red" r="4">
                      <animateMotion dur="2s" repeatCount="indefinite" path="M170 110 H230" />
                    </circle>

                    <rect className="pd-svg-card" x="236" y="40" width="130" height="140" rx="18" />
                    <rect className="pd-svg-chip-1" x="252" y="64" width="98" height="22" rx="11" />
                    <rect className="pd-svg-chip-2" x="252" y="94" width="98" height="22" rx="11" />
                    <rect className="pd-svg-chip-3" x="252" y="124" width="98" height="22" rx="11" />

                    <path className="pd-svg-track" d="M366 110 H416" />
                    <circle className="pd-svg-dot-green" r="4">
                      <animateMotion dur="2s" begin=".6s" repeatCount="indefinite" path="M366 110 H416" />
                    </circle>

                    <g className="pd-svg-bob-slow">
                      <rect className="pd-svg-card" x="416" y="50" width="184" height="120" rx="8" />
                      <rect className="pd-svg-soft" x="434" y="76" width="120" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="434" y="94" width="90" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="434" y="116" width="140" height="6" rx="3" />
                      <rect className="pd-svg-soft" x="434" y="134" width="60" height="6" rx="3" />
                    </g>

                    <text className="pd-svg-label" x="100" y="206">{editorial.solutionFlow[0]}</text>
                    <text className="pd-svg-label" x="300" y="206">{editorial.solutionFlow[1]}</text>
                    <text className="pd-svg-label" x="508" y="206">{editorial.solutionFlow[2]}</text>
                  </svg>
                </div>
              ) : (
                <div className="pd-rv pd-viz mt-7 bg-[#fafafa] dark:bg-zinc-900/60 rounded-[22px] p-5 sm:p-7 flex flex-col md:flex-row gap-2.5 border border-[#f1f1f3] dark:border-zinc-800/70">
                  {editorial.solutionFlow.map((step, idx) => (
                    <div
                      key={`sol-${idx}`}
                      style={{ '--pd-i': idx } as React.CSSProperties}
                      className="pd-viz-node relative flex-1 bg-white dark:bg-zinc-950/90 rounded-[10px] p-3.5 text-[12px] text-[#141416] dark:text-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_10px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_10px_24px_rgba(0,0,0,0.25)] lowercase"
                    >
                      <span>{step}</span>
                      {idx < editorial.solutionFlow.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="hidden md:inline-block absolute -right-[9px] top-1/2 -translate-y-1/2 text-[#9a9da5] dark:text-zinc-600 z-10 text-sm pointer-events-none"
                        >
                          ›
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Chapter 3: Technical Challenge (conditional) */}
            {project.challenge && (
              <section
                id="pd-challenge"
                data-pd-chapter="challenge"
                className="scroll-mt-24"
              >
                <span className="md:hidden block text-[12px] text-[#9a9da5] dark:text-zinc-500 mb-1.5 lowercase">
                  [{l.challenge}]
                </span>
                <h2 className="pd-rv text-[24px] sm:text-[28px] font-medium leading-[1.28] tracking-[-0.02em] text-[#141416] dark:text-zinc-50 mb-3 lowercase">
                  {editorial.challengeHeadline}
                </h2>
                <p className="pd-rv text-[#6b6e76] dark:text-zinc-400 text-[14px] leading-[1.68]">
                  {project.challenge}
                </p>

                {isZyloProject ? (
                  <div className="pd-rv pd-ill">
                    <svg
                      viewBox="0 0 640 220"
                      role="img"
                      aria-label={
                        lang === 'id'
                          ? 'mengetik domain, query ke RDAP, lalu hasil terverifikasi tanpa biaya API eksternal'
                          : 'typing domain, querying RDAP, and getting verified result with no external API fees'
                      }
                    >
                      <defs>
                        <clipPath id="pd-zylo-search-clip">
                          <rect x="30" y="70" width="210" height="56" rx="14" />
                        </clipPath>
                      </defs>

                      <rect className="pd-svg-card" x="30" y="70" width="210" height="56" rx="14" />
                      <g clipPath="url(#pd-zylo-search-clip)">
                        <text className="pd-svg-ink" x="50" y="104" fontSize="18" fontWeight="500">
                          zylo.id
                        </text>
                        <rect className="pd-svg-cover" x="48" y="76" width="180" height="44" />
                      </g>

                      <path className="pd-svg-track" d="M240 98 H300" />
                      <circle className="pd-svg-red" r="4">
                        <animateMotion dur="2.2s" repeatCount="indefinite" path="M240 98 H300" />
                      </circle>

                      <circle
                        className="pd-svg-ring"
                        cx="340"
                        cy="98"
                        r="34"
                        fill="none"
                        stroke="#c92a37"
                        strokeWidth="2"
                      />
                      <circle
                        cx="340"
                        cy="98"
                        r="34"
                        fill="var(--pd-card)"
                        stroke="var(--pd-ink)"
                        strokeWidth="2"
                      />
                      <text
                        className="pd-svg-ink"
                        x="340"
                        y="103"
                        fontSize="13"
                        fontWeight="500"
                        textAnchor="middle"
                      >
                        RDAP
                      </text>

                      <path className="pd-svg-track" d="M374 98 H420" />

                      <rect className="pd-svg-card" x="420" y="56" width="190" height="84" rx="14" />
                      <circle
                        cx="452"
                        cy="98"
                        r="16"
                        fill="none"
                        stroke="#10c98a"
                        strokeWidth="3"
                        opacity="0.25"
                      />
                      <path
                        className="pd-svg-check"
                        pathLength={1}
                        d="M444 98 l6 6 l12 -12"
                        fill="none"
                        stroke="#10c98a"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <text className="pd-svg-title pd-svg-fade" x="478" y="94" fontSize="13">
                        {lang === 'id' ? 'terverifikasi' : 'verified'}
                      </text>
                      <text
                        className="pd-svg-fade"
                        x="478"
                        y="116"
                        fontSize="12"
                        fill="var(--pd-mute)"
                      >
                        {lang === 'id' ? 'tanpa biaya api luar' : 'no external api fees'}
                      </text>

                      <text className="pd-svg-label" x="135" y="196">
                        {editorial.challengeFlow[0]}
                      </text>
                      <text className="pd-svg-label" x="340" y="196">
                        {editorial.challengeFlow[1]}
                      </text>
                      <text className="pd-svg-label" x="515" y="196">
                        {editorial.challengeFlow[2]}
                      </text>
                    </svg>
                  </div>
                ) : isKrigProject ? (
                  <div className="pd-rv pd-ill">
                    <svg
                      viewBox="0 0 640 220"
                      role="img"
                      aria-label={
                        lang === 'id'
                          ? 'elemen digeser ke posisi baru dengan garis panduan snap dan pengaturan live'
                          : 'element dragged into place with snap guides alongside live settings controls'
                      }
                    >
                      <rect className="pd-svg-card" x="30" y="30" width="350" height="160" rx="14" />
                      <line className="pd-svg-guide" x1="30" y1="110" x2="380" y2="110" />
                      <line className="pd-svg-guide" x1="205" y1="30" x2="205" y2="190" />
                      <line className="pd-svg-guide pd-svg-guide-on" x1="30" y1="150" x2="380" y2="150" />

                      <g className="pd-svg-drag">
                        <rect x="70" y="60" width="100" height="44" rx="10" fill="var(--pd-ink)" />
                        <text x="120" y="87" fontSize="12" fill="var(--pd-card)" textAnchor="middle">
                          photo
                        </text>
                      </g>

                      <rect className="pd-svg-card" x="410" y="30" width="200" height="160" rx="14" />
                      <rect className="pd-svg-bar-bg" x="428" y="52" width="90" height="8" rx="4" />
                      <rect className="pd-svg-soft" x="428" y="84" width="164" height="8" rx="4" />
                      <rect className="pd-svg-soft" x="428" y="104" width="130" height="8" rx="4" />
                      <rect className="pd-svg-bar-bg" x="428" y="134" width="90" height="8" rx="4" />
                      <rect x="520" y="130" width="36" height="18" rx="9" fill="#10c98a" />
                      <circle className="pd-svg-knob" cx="529" cy="139" r="7" fill="#ffffff" />

                      <text className="pd-svg-label" x="200" y="206">
                        {editorial.challengeFlow[0]}
                      </text>
                      <text className="pd-svg-label" x="510" y="206">
                        {editorial.challengeFlow[1]}
                      </text>
                    </svg>
                  </div>
                ) : isWaynxProject ? (
                  <div className="pd-rv pd-ill">
                    <svg
                      viewBox="0 0 640 220"
                      role="img"
                      aria-label={
                        lang === 'id'
                          ? 'alur deteksi suara, pencocokan glosarium, lalu pemutaran suara'
                          : 'pipeline from speech detection to glossary match and live voice playback'
                      }
                    >
                      <rect className="pd-svg-card" x="40" y="70" width="170" height="64" rx="14" />
                      <text className="pd-svg-title" x="125" y="107" textAnchor="middle">
                        speech → text
                      </text>

                      <rect className="pd-svg-card" x="235" y="70" width="170" height="64" rx="14" />
                      <text className="pd-svg-title" x="320" y="100" textAnchor="middle">
                        glossary match
                      </text>
                      <rect className="pd-svg-hl" x="265" y="116" width="110" height="4" rx="2" />

                      <rect className="pd-svg-card" x="430" y="70" width="170" height="64" rx="14" />
                      <text className="pd-svg-title" x="515" y="107" textAnchor="middle">
                        voice playback
                      </text>

                      <path className="pd-svg-track" d="M210 102 H235" />
                      <path className="pd-svg-track" d="M405 102 H430" />

                      <rect className="pd-svg-bar-bg" x="40" y="164" width="560" height="6" rx="3" />
                      <rect className="pd-svg-bar-fg" x="40" y="164" width="300" height="6" rx="3" />

                      <text className="pd-svg-label" x="125" y="206">
                        {editorial.challengeFlow[0]}
                      </text>
                      <text className="pd-svg-label" x="320" y="206">
                        {editorial.challengeFlow[1]}
                      </text>
                      <text className="pd-svg-label" x="515" y="206">
                        {editorial.challengeFlow[2]}
                      </text>
                    </svg>
                  </div>
                ) : isProlabProject ? (
                  <div className="pd-rv pd-ill">
                    <svg
                      viewBox="0 0 640 220"
                      role="img"
                      aria-label={
                        lang === 'id'
                          ? 'tiga tahap milestone terisi berurutan dengan arbitrase kode 48 jam'
                          : 'three milestone stages sequentially filled with 48h code arbitration'
                      }
                    >
                      <rect className="pd-svg-bar-bg" x="40" y="96" width="164" height="30" rx="8" />
                      <rect className="pd-svg-bar-bg" x="212" y="96" width="248" height="30" rx="8" />
                      <rect className="pd-svg-bar-bg" x="468" y="96" width="132" height="30" rx="8" />

                      <rect className="pd-svg-seg" x="40" y="96" width="164" height="30" rx="8" fill="var(--pd-ink)" />
                      <rect className="pd-svg-seg d1" x="212" y="96" width="248" height="30" rx="8" fill="#c92a37" />
                      <rect className="pd-svg-seg d2" x="468" y="96" width="132" height="30" rx="8" fill="#10c98a" />

                      <text
                        className="pd-svg-title"
                        x="122"
                        y="82"
                        fontSize="12"
                        fontWeight="500"
                        textAnchor="middle"
                      >
                        30%
                      </text>
                      <text
                        className="pd-svg-title"
                        x="336"
                        y="82"
                        fontSize="12"
                        fontWeight="500"
                        textAnchor="middle"
                      >
                        45%
                      </text>
                      <text
                        className="pd-svg-title"
                        x="534"
                        y="82"
                        fontSize="12"
                        fontWeight="500"
                        textAnchor="middle"
                      >
                        25%
                      </text>

                      <rect className="pd-svg-card" x="236" y="150" width="168" height="36" rx="18" />
                      <text className="pd-svg-label" x="320" y="173" style={{ fill: 'var(--pd-ink)' }}>
                        48h code arbitration
                      </text>

                      <text className="pd-svg-label" x="122" y="206">
                        {editorial.challengeFlow[0]}
                      </text>
                      <text className="pd-svg-label" x="336" y="206">
                        {editorial.challengeFlow[1]}
                      </text>
                      <text className="pd-svg-label" x="534" y="206">
                        {editorial.challengeFlow[2]}
                      </text>
                    </svg>
                  </div>
                ) : isScotchyProject ? (
                  <div className="pd-rv pd-ill">
                    <svg
                      viewBox="0 0 640 220"
                      role="img"
                      aria-label={
                        lang === 'id'
                          ? 'toggle stok di kasir, tanda tangan HMAC, lalu printer dapur mencetak tiket'
                          : 'stock toggle at counter, HMAC signature, then kitchen printer prints ticket'
                      }
                    >
                      <rect className="pd-svg-card" x="40" y="70" width="160" height="80" rx="16" />
                      <text className="pd-svg-title" x="60" y="112">stock</text>
                      <rect className="pd-svg-bar-bg" x="130" y="98" width="52" height="24" rx="12" />
                      <circle className="pd-svg-knob" cx="144" cy="110" r="9" fill="#141416" />

                      <path className="pd-svg-track" d="M200 110 H250" />
                      <circle className="pd-svg-dot-red" r="4">
                        <animateMotion dur="1.8s" repeatCount="indefinite" path="M200 110 H250" />
                      </circle>

                      <path
                        className="pd-svg-pulse"
                        d="M320 66 L352 78 V112 Q352 140 320 154 Q288 140 288 112 V78 Z"
                        fill="#fff"
                        stroke="#141416"
                        strokeWidth="2"
                      />
                      <text className="pd-svg-ink" x="320" y="116" fontSize="11" fontWeight="500" textAnchor="middle">
                        HMAC
                      </text>

                      <path className="pd-svg-track" d="M352 110 H400" />
                      <circle className="pd-svg-dot-green" r="4">
                        <animateMotion dur="1.8s" begin=".9s" repeatCount="indefinite" path="M352 110 H400" />
                      </circle>

                      <rect className="pd-svg-card" x="400" y="72" width="200" height="78" rx="14" />
                      <rect className="pd-svg-bar-bg" x="420" y="120" width="160" height="6" rx="3" />
                      <rect className="pd-svg-card pd-svg-paper" x="436" y="48" width="128" height="30" rx="4" />

                      <text className="pd-svg-label" x="120" y="206">{editorial.challengeFlow[0]}</text>
                      <text className="pd-svg-label" x="320" y="206">{editorial.challengeFlow[1]}</text>
                      <text className="pd-svg-label" x="500" y="206">{editorial.challengeFlow[2]}</text>
                    </svg>
                  </div>
                ) : (
                  <div className="pd-rv pd-viz mt-7 bg-[#fafafa] dark:bg-zinc-900/60 rounded-[22px] p-5 sm:p-7 flex flex-col md:flex-row gap-2.5 border border-[#f1f1f3] dark:border-zinc-800/70">
                    {editorial.challengeFlow.map((step, idx) => (
                      <div
                        key={`ch-${idx}`}
                        style={{ '--pd-i': idx } as React.CSSProperties}
                        className="pd-viz-node relative flex-1 bg-white dark:bg-zinc-950/90 rounded-[10px] p-3.5 text-[12px] text-[#141416] dark:text-zinc-200 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_10px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.35),0_10px_24px_rgba(0,0,0,0.25)] lowercase"
                      >
                        <span>{step}</span>
                        {idx < editorial.challengeFlow.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="hidden md:inline-block absolute -right-[9px] top-1/2 -translate-y-1/2 text-[#9a9da5] dark:text-zinc-600 z-10 text-sm pointer-events-none"
                          >
                            ›
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Chapter 4: Impact & Animated Stats Card */}
            <section
              id="pd-impact"
              data-pd-chapter="impact"
              className="scroll-mt-24"
            >
              <span className="md:hidden block text-[12px] text-[#9a9da5] dark:text-zinc-500 mb-1.5 lowercase">
                [{l.impact}]
              </span>
              <h2 className="pd-rv text-[24px] sm:text-[28px] font-medium leading-[1.28] tracking-[-0.02em] text-[#141416] dark:text-zinc-50 mb-3 lowercase">
                {editorial.impactHeadline}
              </h2>
              <p className="pd-rv text-[#6b6e76] dark:text-zinc-400 text-[14px] leading-[1.68]">
                {project.impact}
              </p>

              <div className="pd-rv mt-7 bg-[#fafafa] dark:bg-zinc-900/60 rounded-[22px] p-6 sm:p-7 border border-[#f1f1f3] dark:border-zinc-800/70">
                {project.achievements.map((item, idx) => (
                  <div
                    key={`${item.number}-${idx}`}
                    className="pb-6 mb-6 border-b border-[#ececef] dark:border-zinc-800/80 last:border-b-0 last:mb-0 last:pb-0"
                  >
                    <strong
                      data-count-text={item.number}
                      className="block text-[36px] sm:text-[44px] font-medium leading-[1.1] tracking-[-0.03em] text-[#141416] dark:text-white mb-2"
                    >
                      {item.number}
                    </strong>
                    <b className="block font-medium text-[14px] text-[#141416] dark:text-zinc-100 lowercase mb-1">
                      {item.title}
                    </b>
                    <p className="text-[#6b6e76] dark:text-zinc-400 text-[12.5px] leading-[1.6] lowercase">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* SCREENS STACKED EDITORIAL GALLERY */}
        {/* ------------------------------------------------------------- */}
        <section className="mt-24 sm:mt-28 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 md:gap-10 items-start">
          <div className="pd-rv flex md:flex-col items-center md:items-start justify-between gap-1 text-[12px] text-[#9a9da5] dark:text-zinc-500 lowercase md:sticky md:top-24">
            <span>{l.screens}</span>
            <span className="text-[11px] opacity-75">
              [{screenItems.length} {l.screenCount}]
            </span>
          </div>

          <div>
            {screenItems.map((screen, idx) => (
              <figure
                key={screen.id}
                role="button"
                tabIndex={0}
                aria-label={`${screen.title} - ${l.clickToZoom}`}
                onClick={() => openLightbox(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openLightbox(idx);
                  }
                }}
                className="pd-rv group mb-11 last:mb-0 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#c92a37] focus-visible:outline-offset-4 rounded-[22px]"
              >
                <div className="relative bg-[#f4f4f6] dark:bg-zinc-900/90 border border-[#ececef] dark:border-zinc-800/80 rounded-[22px] aspect-[16/11] grid place-items-center p-[5%] sm:p-[6%] overflow-hidden">
                  <img
                    src={screen.imageUrl}
                    alt={screen.title}
                    width={960}
                    height={660}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    onError={(e) => {
                      if (screen.fallbackUrl && !e.currentTarget.src.endsWith(screen.fallbackUrl)) {
                        e.currentTarget.src = screen.fallbackUrl;
                      }
                    }}
                    className="pd-frame-img w-full h-full object-contain rounded-[10px] shadow-[0_24px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_50px_rgba(0,0,0,0.55)]"
                  />

                  <span
                    aria-hidden="true"
                    className="absolute top-3.5 right-3.5 bg-black/75 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center gap-1 pointer-events-none"
                  >
                    <Maximize2 className="w-2.5 h-2.5" />
                    <span>zoom</span>
                  </span>
                </div>

                <figcaption className="mt-2.5 text-[12px] text-[#6b6e76] dark:text-zinc-400 flex flex-wrap items-baseline justify-between gap-2 px-1 lowercase">
                  <span className="text-[#141416] dark:text-zinc-200 font-medium">
                    {screen.title}
                  </span>
                  {screen.caption && (
                    <span className="text-[#9a9da5] dark:text-zinc-500 text-[11.5px]">
                      {screen.caption}
                    </span>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* BOTTOM PAGER NAVIGATION */}
        {/* ------------------------------------------------------------- */}
        <section className="pd-rv mt-16 sm:mt-20 pt-10 sm:pt-12 border-t border-[#ececef] dark:border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-[12px]">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-[#6b6e76] dark:text-zinc-400 hover:text-[#c92a37] dark:hover:text-[#e04854] hover:-translate-y-[3px] transition-all cursor-pointer py-2 min-h-[44px] lowercase"
          >
            <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{l.backToWorks}</span>
          </button>

          {safeLiveUrl && displayLiveHost && (
            <a
              href={safeLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group/btn inline-flex items-center gap-2.5 bg-[#222326] hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 rounded-full px-[18px] py-[9px] font-medium text-[12px] transition-colors cursor-pointer select-none min-h-[38px]"
            >
              <span
                className="pd-live-dot w-1.5 h-1.5 rounded-full bg-[#10c98a] shrink-0"
                aria-hidden="true"
              />
              <span className="lowercase">{displayLiveHost}</span>
              <ArrowUpRight
                aria-hidden="true"
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-[2px] group-hover/btn:-translate-y-[2px]"
              />
            </a>
          )}

          {nextProject && (
            <button
              type="button"
              onClick={() => onSelectProject(nextProject)}
              className="inline-flex items-center gap-2 text-[#141416] dark:text-zinc-200 hover:text-[#c92a37] dark:hover:text-[#e04854] hover:-translate-y-[3px] transition-all cursor-pointer text-left sm:text-right py-2 min-h-[44px] lowercase"
            >
              <span className="truncate max-w-[280px] sm:max-w-[320px] font-medium">
                {nextProject.title}
              </span>
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </section>
      </main>

      {/* ------------------------------------------------------------- */}
      {/* FULLSCREEN LIGHTBOX MODAL WITH MULTI-SCREEN BROWSING */}
      {/* ------------------------------------------------------------- */}
      {selectedScreenIndex !== null && activeScreen && (
        <div
          onClick={closeLightbox}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6 select-none cursor-zoom-out"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl mx-auto flex items-center justify-between text-xs text-zinc-400 pb-2 border-b border-zinc-800/80 cursor-default"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-white font-medium tracking-wider lowercase">[screens]</span>
              <span>•</span>
              <span className="text-zinc-300 truncate max-w-[180px] sm:max-w-md lowercase">
                {activeScreen.title}
              </span>
              <span className="text-zinc-500">
                [{selectedScreenIndex + 1} / {screenItems.length}]
              </span>
            </div>

            <button
              type="button"
              onClick={closeLightbox}
              className="p-2 rounded-full bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer flex items-center gap-1.5 min-w-[44px] min-h-[44px] justify-center"
              title={`${l.close} (Esc)`}
              aria-label={l.close}
            >
              <span className="text-[10px] hidden sm:inline uppercase tracking-wider">esc</span>
              <X className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Middle Stage */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl mx-auto flex-1 flex items-center justify-center p-2 sm:p-4 cursor-default"
          >
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-1 sm:left-2 z-30 p-2.5 sm:p-3 rounded-full bg-zinc-950/85 hover:bg-zinc-900 text-white transition-all hover:scale-110 active:scale-95 border border-zinc-800 shadow-xl cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Previous screen"
              aria-label="Previous screen"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            </button>

            <div className="w-full h-full flex items-center justify-center max-h-[72vh] sm:max-h-[76vh]">
              <img
                key={activeScreen.id}
                src={activeScreen.imageUrl}
                alt={activeScreen.title}
                width={1280}
                height={800}
                loading="eager"
                decoding="async"
                onError={(e) => {
                  if (
                    activeScreen.fallbackUrl &&
                    !e.currentTarget.src.endsWith(activeScreen.fallbackUrl)
                  ) {
                    e.currentTarget.src = activeScreen.fallbackUrl;
                  }
                }}
                className="w-auto h-auto max-w-full max-h-full object-contain rounded-xl shadow-2xl border border-zinc-800/80"
              />
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="absolute right-1 sm:right-2 z-30 p-2.5 sm:p-3 rounded-full bg-zinc-950/85 hover:bg-zinc-900 text-white transition-all hover:scale-110 active:scale-95 border border-zinc-800 shadow-xl cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Next screen"
              aria-label="Next screen"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom Strip */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl mx-auto pt-3 border-t border-zinc-800/80 space-y-3 cursor-default"
          >
            {activeScreen.caption && (
              <div className="text-center text-[11px] sm:text-xs text-zinc-400 lowercase max-w-xl mx-auto leading-relaxed truncate">
                {activeScreen.caption}
              </div>
            )}

            <div className="flex items-center justify-center gap-2 overflow-x-auto py-1 px-2">
              {screenItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    try {
                      uiSfx.playClick();
                    } catch {}
                    setSelectedScreenIndex(idx);
                  }}
                  className={`w-14 sm:w-16 h-10 rounded-md overflow-hidden border transition-all shrink-0 cursor-pointer ${
                    selectedScreenIndex === idx
                      ? 'border-white scale-105 shadow-md ring-1 ring-white/50 opacity-100'
                      : 'border-zinc-800 opacity-45 hover:opacity-85 hover:border-zinc-600'
                  }`}
                  title={item.title}
                  aria-label={item.title}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    width={64}
                    height={40}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (item.fallbackUrl && !e.currentTarget.src.endsWith(item.fallbackUrl)) {
                        e.currentTarget.src = item.fallbackUrl;
                      }
                    }}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
