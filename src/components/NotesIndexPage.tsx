import React, { useEffect, useRef } from 'react';
import { Language } from '../types';
import { BLOG_NOTES, BlogNote, StampArtworkId, getLocalizedNote } from '../data/notesData';
import { uiSfx } from '../utils/audio';

interface NotesIndexPageProps {
  lang: Language;
  onSelectNote: (slug: string) => void;
  activeFlipSlug?: string | null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// 4x4 Bayer ordered dithering threshold matrix normalized to [0..1]
const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

/**
 * Evaluates a continuous 0..1 ink intensity field for each bespoke monochrome pixel landscape/object scene,
 * then quantizes through an ordered Bayer 4x4 halftone pass matching the postage-stamp reference aesthetic.
 */
function sampleSceneDensity(artworkId: StampArtworkId, nx: number, ny: number): number {
  const wave = (freq: number, phase: number, amp: number) => Math.sin(nx * freq + phase) * amp;

  switch (artworkId) {
    case 'horizon-ridge': {
      // Mountain ridge silhouette over reflective bay & lone pier silhouette (Stamp 01 cerulean)
      const cloud = Math.sin(nx * 14 + 0.5) * Math.cos(ny * 12) * 0.14 + (ny < 0.28 ? 0.18 : 0);
      const ridgeY = 0.34 + Math.abs(nx - 0.52) * 0.24 - Math.exp(-Math.pow((nx - 0.56) * 5.2, 2)) * 0.12 + wave(19, 1.1, 0.02);
      if (ny < ridgeY) return Math.max(0.05, Math.min(0.45, cloud + (ny < 0.16 ? 0.16 : 0.08)));
      if (ny < 0.56) return 0.94; // Deep solid mountain band
      // Calm water & small buoy/boat shadow
      const isBoat = nx > 0.52 && nx < 0.76 && ny > 0.68 && ny < 0.8 && (ny > 0.74 || (nx > 0.62 && nx < 0.71));
      if (isBoat) return 0.92;
      const ripple = Math.sin(ny * 42 + nx * 5) * 0.12;
      return Math.max(0.18, Math.min(0.75, 0.28 + (ny - 0.56) * 1.05 + ripple));
    }

    case 'sunlit-arch': {
      // Warm hilltop over twin stone arches / bridge piers (Stamp 02 marigold)
      const hillY = 0.29 + Math.pow(nx - 0.52, 2) * 0.78 + wave(17, 0.3, 0.015);
      if (ny < hillY) return 0.24 + (ny < 0.14 ? 0.06 : 0);
      if (ny < 0.56) return 0.93;
      if (ny < 0.68) return 0.24; // Bright horizon band
      // Twin arches below
      const leftArch = Math.hypot((nx - 0.18) * 1.15, (ny - 0.94) * 1.35);
      const rightArch = Math.hypot((nx - 0.82) * 1.15, (ny - 0.94) * 1.35);
      const pillar = Math.abs(nx - 0.5) < 0.045 && ny > 0.7;
      if (pillar) return 0.88;
      if (leftArch < 0.24 || rightArch < 0.24) return 0.91;
      if (leftArch < 0.31 || rightArch < 0.31) return 0.12;
      return 0.38;
    }

    case 'signal-peak': {
      // Magenta dome ridge with minimalist signpost on right (Stamp 03 magenta)
      const peakY = 0.28 + Math.pow(nx - 0.48, 2) * 0.85 + wave(16, 2.2, 0.018);
      // Signpost pole & directional boards on right
      const isPole = Math.abs(nx - 0.73) < 0.03 && ny > 0.42 && ny < 0.92;
      const isBoard1 = nx > 0.56 && nx < 0.86 && ny > 0.48 && ny < 0.54;
      const isBoard2 = nx > 0.62 && nx < 0.84 && ny > 0.57 && ny < 0.62;
      if (isBoard1 || isBoard2) return 0.04;
      if (isPole) return 0.48;
      if (ny < peakY) {
        const wisp = Math.abs(nx - 0.48) < 0.08 && ny < 0.15 ? 0.55 : 0.26;
        return wisp;
      }
      if (ny < 0.64) return 0.92;
      if (ny < 0.78) return 0.16;
      return 0.34 + wave(10, 0.8, 0.08);
    }

    case 'studio-sphere': {
      // Minimalist gallery frame & cut geometric sphere (Stamp 04 mint emerald)
      if (ny > 0.93) return 0.95; // Base shelf line
      // White gallery frame with centered dark sphere inside
      const inFrame = nx > 0.17 && nx < 0.63 && ny > 0.44 && ny < 0.9;
      if (inFrame) {
        const distInner = Math.hypot(nx - 0.4, ny - 0.67);
        if (distInner < 0.125) return 0.88;
        return 0.02;
      }
      // Secondary partial disc behind right edge of frame
      const distRight = Math.hypot(nx - 0.68, ny - 0.67);
      if (distRight < 0.21 && nx >= 0.63) {
        // Diagonal notch
        if (Math.abs((nx - 0.68) + (ny - 0.55) * 0.7) < 0.03 && ny < 0.68) return 0.08;
        return 0.88;
      }
      if (ny < 0.22) return 0.62 + (Math.sin(nx * 24) > 0.2 ? 0.25 : -0.15);
      return 0.28 + (ny > 0.84 ? 0.14 : 0);
    }

    case 'cliff-bridge': {
      // Coastal bridge deck & angled cliff pillars (Stamp 05 cerulean)
      const hillY = 0.29 + Math.abs(nx - 0.44) * 0.35 + wave(14, 0.7, 0.02);
      if (ny < hillY) return 0.24;
      // Diagonal stair / handrail structure on bottom-left
      const rail = nx > 0.12 && nx < 0.62 && Math.abs(ny - (0.48 + nx * 0.55)) < 0.055;
      const leftPost = nx > 0.06 && nx < 0.14 && ny > 0.44 && ny < 0.9;
      if (leftPost || rail) return 0.94;
      if (ny < 0.58 && nx < 0.82) return 0.88;
      if (ny < 0.78) return 0.56 - (nx < 0.3 ? 0.25 : 0);
      return 0.22;
    }

    case 'dune-cabin': {
      // Warm orange hill behind minimalist square shelter (Stamp 06 marigold)
      const hillY = 0.29 + Math.pow(nx - 0.48, 2) * 0.82 + wave(18, 1.4, 0.015);
      const isCabin = nx > 0.51 && nx < 0.74 && ny > 0.52 && ny < 0.75;
      if (isCabin) {
        const isWindow = nx > 0.57 && nx < 0.65 && ny > 0.58 && ny < 0.66;
        return isWindow ? 0.42 : 0.05;
      }
      if (ny < hillY) return 0.27;
      if (ny < 0.62) return 0.93;
      if (ny < 0.82) return 0.1;
      return 0.32 + wave(12, 2.0, 0.08);
    }

    case 'pink-valley': {
      // Magenta horizon ridge with terraced courtyard below (Stamp 07 magenta)
      const ridgeY = 0.28 + Math.pow(nx - 0.44, 2) * 0.75 + wave(15, 0.4, 0.02);
      if (ny < ridgeY) return 0.26;
      if (ny < 0.62) return 0.91;
      const courtyard = nx > 0.46 && nx < 0.76 && ny > 0.64 && ny < 0.82;
      if (courtyard) return 0.56 + (Math.sin(nx * 35) > 0 ? 0.2 : -0.15);
      if (ny > 0.86) return 0.26;
      return 0.1;
    }

    case 'pine-house':
    default: {
      // Emerald mountain slope with small studio cabin tucked in foreground (Stamp 08 mint)
      const ridgeY = 0.28 + Math.abs(nx - 0.46) * 0.34 + wave(16, 1.8, 0.02);
      if (ny < ridgeY) return 0.28;
      const inCabin = nx > 0.46 && nx < 0.82 && ny > 0.62 && ny < 0.84;
      if (inCabin) {
        const isDoor = nx > 0.57 && nx < 0.66 && ny > 0.69 && ny < 0.82;
        const isWall = nx > 0.5 && nx < 0.78 && ny > 0.66 && ny < 0.82;
        if (isDoor) return 0.1;
        if (isWall) return 0.72;
        return 0.45;
      }
      if (ny < 0.62) return 0.78;
      if (ny > 0.88) return 0.26;
      return 0.08;
    }
  }
}

/**
 * Crisp 56x56 ordered-dithered monochrome pixel-art stamp canvas
 */
export const DitheredStampArtwork: React.FC<{
  artworkId: StampArtworkId;
  inkColor: string;
  midColor: string;
  tintColor: string;
}> = ({ artworkId, inkColor, midColor, tintColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 56;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;

    const palette: [number, number, number][] = [
      [255, 255, 255],
      hexToRgb(tintColor),
      hexToRgb(midColor),
      hexToRgb(inkColor),
    ];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = x / (size - 1);
        const ny = y / (size - 1);
        const density = Math.max(0, Math.min(1, sampleSceneDensity(artworkId, nx, ny)));

        // Map 0..1 continuous density across 4 tones using Bayer 4x4 ordered dithering
        const scaled = density * 3;
        const baseIdx = Math.min(2, Math.floor(scaled));
        const frac = scaled - baseIdx;
        const threshold = BAYER_4X4[y & 3][x & 3];
        const toneIdx = frac > threshold ? baseIdx + 1 : baseIdx;

        const [r, g, b] = palette[toneIdx];
        const offset = (y * size + x) * 4;
        data[offset] = r;
        data[offset + 1] = g;
        data[offset + 2] = b;
        data[offset + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [artworkId, inkColor, midColor, tintColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full aspect-square block transition-transform duration-300 ease-out group-hover:scale-[1.018]"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

/**
 * Horizontal row of crisp circular postage-stamp perforations punched cleanly through the paper sheet
 */
const HorizontalPerforationRow: React.FC = () => (
  <div
    aria-hidden="true"
    className="w-full h-[14px] pointer-events-none select-none"
    style={{
      backgroundImage: 'radial-gradient(circle, var(--notes-hole-bg, #ffffff) 5px, transparent 5.6px)',
      backgroundSize: '18px 14px',
      backgroundPosition: 'center center',
      backgroundRepeat: 'repeat-x',
    }}
  />
);

/**
 * Vertical column of circular postage-stamp perforations between adjacent stamps
 */
const VerticalPerforationSeam: React.FC<{ position: 'left' | 'right' }> = ({ position }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none select-none absolute top-0 bottom-0 w-[14px] ${
      position === 'left' ? '-left-[7px]' : '-right-[7px]'
    }`}
    style={{
      backgroundImage: 'radial-gradient(circle, var(--notes-hole-bg, #ffffff) 5px, transparent 5.6px)',
      backgroundSize: '14px 18px',
      backgroundPosition: 'center center',
      backgroundRepeat: 'repeat-y',
    }}
  />
);

const StampCard: React.FC<{
  note: BlogNote;
  lang: Language;
  onSelect: (slug: string) => void;
  activeFlipSlug?: string | null;
}> = ({ note, lang, onSelect, activeFlipSlug }) => {
  const loc = getLocalizedNote(note, lang);
  const isOtherActive = Boolean(activeFlipSlug && activeFlipSlug !== note.slug);

  return (
    <button
      type="button"
      data-flip-id={`note-card-${note.slug}`}
      data-note-card-slug={note.slug}
      onClick={() => {
        uiSfx.playClick();
        onSelect(note.slug);
      }}
      onMouseEnter={() => uiSfx.playHover()}
      className={`group relative flex flex-col justify-between text-left bg-[#F7F7F7] dark:bg-[#141417] hover:bg-[#F3F3F3] dark:hover:bg-[#1b1b20] transition-[opacity,transform,background-color] duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] p-2.5 sm:p-5 md:p-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 h-full ${
        isOtherActive
          ? 'opacity-30 scale-[0.985] pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
      aria-label={`${loc.title} — ${note.stampDate}`}
    >
      {/* Top Square Monochrome Dithered Pixel Artwork */}
      <div
        data-flip-id={`note-cover-${note.slug}`}
        className="w-full overflow-hidden bg-white dark:bg-zinc-900"
      >
        <DitheredStampArtwork
          artworkId={note.artworkId}
          inkColor={note.inkColor}
          midColor={note.midColor}
          tintColor={note.tintColor}
        />
      </div>

      {/* Horizontal Perforation Line Inside the Stamp Sheet Separating Artwork & Title Band */}
      <div className="my-2 sm:my-3.5 -mx-2.5 sm:-mx-5 md:-mx-6">
        <HorizontalPerforationRow />
      </div>

      {/* Lower Stamp Footer: Date + 2-Line Italic Serif Title (Left) & Stamp Index (Right) */}
      <div className="flex items-end justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1 pb-0.5 sm:pb-1" style={{ color: note.inkColor }}>
        <div className="min-w-0">
          <div
            data-flip-id={`note-date-${note.slug}`}
            className="text-[9.5px] sm:text-[11px] font-medium tracking-wide tabular-nums leading-none mb-1.5 sm:mb-2"
          >
            {note.stampDate}
          </div>
          <h2
            data-flip-id={`note-title-${note.slug}`}
            className="font-editorial-serif italic font-normal text-[17px] sm:text-[24px] md:text-[26px] leading-[1.06] sm:leading-[1.03] tracking-[-0.01em]"
          >
            <span className="block truncate">{loc.stampTitle[0]}</span>
            <span className="block truncate">{loc.stampTitle[1]}</span>
          </h2>
        </div>

        <span className="text-[20px] sm:text-[28px] md:text-[32px] font-normal leading-[0.88] tracking-[-0.03em] tabular-nums shrink-0">
          {note.stampNumber}
        </span>
      </div>
    </button>
  );
};

export const NotesStampSheet: React.FC<{
  notes: BlogNote[];
  lang: Language;
  onSelectNote: (slug: string) => void;
  maxCols?: 2 | 4;
  activeFlipSlug?: string | null;
}> = ({ notes, lang, onSelectNote, maxCols = 4, activeFlipSlug = null }) => {
  const rows: BlogNote[][] = [];
  for (let i = 0; i < notes.length; i += maxCols) {
    rows.push(notes.slice(i, i + maxCols));
  }

  const colCount = Math.min(maxCols, Math.max(1, notes.length));
  const sheetWidthClass =
    maxCols === 2
      ? 'w-full'
      : colCount === 1
      ? 'max-w-[356px]'
      : colCount === 2
      ? 'max-w-[710px]'
      : colCount === 3
      ? 'max-w-[1050px]'
      : 'max-w-[1380px]';

  // Mobile always displays 2 notes per row whenever there are 2 or more notes
  const gridColsClass =
    colCount === 1
      ? 'grid-cols-1'
      : maxCols === 2 || colCount === 2
      ? 'grid-cols-2'
      : colCount === 3
      ? 'grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div
      role="region"
      aria-label={lang === 'id' ? 'Daftar catatan blog' : 'Blog notes archive'}
      className={`relative bg-[#F7F7F7] dark:bg-[#141417] px-1.5 sm:px-3 py-1 ${sheetWidthClass}`}
    >
      {/* Outer Left & Right Sheet Edge Perforations */}
      <VerticalPerforationSeam position="left" />
      <VerticalPerforationSeam position="right" />

      {/* Top Outer Sheet Edge Perforation */}
      <div className="-mt-[7px]">
        <HorizontalPerforationRow />
      </div>

      {rows.map((rowNotes, rowIdx) => (
        <React.Fragment key={rowIdx}>
          <div className={`grid ${gridColsClass} relative`}>
            {rowNotes.map((note, colIdx) => (
              <div key={note.slug} className="relative flex flex-col">
                {/* Mobile-only horizontal perforation when 3rd/4th stamps wrap into row 2 of 2-col grid */}
                {maxCols === 4 && colIdx >= 2 && (
                  <div className="lg:hidden">
                    <HorizontalPerforationRow />
                  </div>
                )}
                {/* Vertical Perforation Seam Between Columns (visible between col 1 & 2 on mobile too) */}
                {colIdx % 2 === 1 && <VerticalPerforationSeam position="left" />}
                {maxCols === 4 && colIdx > 0 && colIdx % 2 === 0 && (
                  <div className="hidden lg:block">
                    <VerticalPerforationSeam position="left" />
                  </div>
                )}
                <StampCard
                  note={note}
                  lang={lang}
                  onSelect={onSelectNote}
                  activeFlipSlug={activeFlipSlug}
                />
              </div>
            ))}
          </div>

          {/* Horizontal Perforation Seam Between Stamp Rows */}
          <div className="my-0">
            <HorizontalPerforationRow />
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};

export const NotesIndexPage: React.FC<NotesIndexPageProps> = ({
  lang,
  onSelectNote,
  activeFlipSlug = null,
}) => {
  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b] text-[#121212] dark:text-zinc-100 pt-24 sm:pt-28 pb-20 sm:pb-28 px-2.5 sm:px-6 lg:px-10">
      <div className="max-w-[1380px] mx-auto">
        <h1 className="sr-only">
          {lang === 'id' ? 'Catatan & Esai — Jason' : 'Notes & Essays — Jason'}
        </h1>

        <NotesStampSheet
          notes={BLOG_NOTES}
          lang={lang}
          onSelectNote={onSelectNote}
          maxCols={4}
          activeFlipSlug={activeFlipSlug}
        />
      </div>
    </main>
  );
};
