import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Language, Project } from '../types';
import { ProjectMockup } from './ProjectMockup';

interface ProjectsHorizontalSectionProps {
  projects: Project[];
  lang: Language;
  label: string;
  onSelectProject: (project: Project) => void;
  onViewAllProjects?: () => void;
}

const SECTION_COPY: Record<
  Language,
  {
    works: string;
    viewAll: string;
    details: string;
    previewAria: (title: string) => string;
  }
> = {
  en: {
    works: 'works',
    viewAll: 'view all works',
    details: 'project details',
    previewAria: (title) => `preview ${title}`,
  },
  id: {
    works: 'karya',
    viewAll: 'lihat semua karya',
    details: 'detail proyek',
    previewAria: (title) => `pratinjau ${title}`,
  },
  de: {
    works: 'arbeiten',
    viewAll: 'alle arbeiten ansehen',
    details: 'projektdetails',
    previewAria: (title) => `vorschau ${title}`,
  },
  ja: {
    works: '制作実績',
    viewAll: 'すべての作品を見る',
    details: 'プロジェクト詳細',
    previewAria: (title) => `${title}をプレビュー`,
  },
};

function getDisplayTitle(project: Project): string {
  const short = project.title.split('|')[0]?.trim();
  return short || project.id;
}

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

export const ProjectsHorizontalSection: React.FC<ProjectsHorizontalSectionProps> = ({
  projects,
  lang,
  label,
  onSelectProject,
  onViewAllProjects,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const copy = SECTION_COPY[lang] || SECTION_COPY.en;

  const total = projects.length;
  const safeIndex = total > 0 ? wrapIndex(activeIndex, total) : 0;
  const activeProject = projects[safeIndex];

  const desktopSlots = useMemo(() => {
    if (total === 0) return [];
    const offsets = [-2, -1, 0, 1, 2];
    return offsets.map((offset) => {
      const idx = wrapIndex(safeIndex + offset, total);
      return { offset, idx, project: projects[idx] };
    });
  }, [projects, safeIndex, total]);

  if (!activeProject) return null;

  const displayTitle = getDisplayTitle(activeProject);
  const progressRatio = (safeIndex + 1) / total;
  const cleanLabel = label.replace(/^\[|\]$/g, '').trim() || copy.works;

  return (
    <section
      id="projects"
      aria-label={cleanLabel}
      className="relative mt-16 sm:mt-24 md:mt-32 mb-0 bg-white dark:bg-[#09090b] text-zinc-950 dark:text-zinc-100 transition-colors duration-200 overflow-hidden"
    >
      {/* ============================================================= */}
      {/* DESKTOP (>= 1024px): Stage 1 Static 100svh Showcase Layout    */}
      {/* ============================================================= */}
      <div className="hidden lg:flex relative h-[100svh] min-h-[680px] flex-col justify-between bg-white dark:bg-[#09090b] overflow-hidden">
        {/* TOP BAR */}
        <header className="relative z-30 flex items-center justify-between gap-6 px-10 xl:px-14 pt-8 pb-4">
          <div className="flex items-center gap-8">
            <h2 className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-950 dark:text-zinc-100 lowercase tracking-wider">
              {copy.works}
            </h2>
            {onViewAllProjects ? (
              <button
                type="button"
                onClick={onViewAllProjects}
                className="editorial-link inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-normal text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer lowercase"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <a
                href="/projects"
                className="editorial-link inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-normal text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors lowercase"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <div
            aria-live="polite"
            className="text-sm sm:text-[15px] font-mono-code font-normal text-zinc-900 dark:text-zinc-200 tabular-nums tracking-wide"
          >
            {safeIndex + 1} — {total}
          </div>
        </header>

        {/* CENTER STAGE: Huge Title Behind Horizontal Image Strip */}
        <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center w-full">
          {/* Oversized HTML display title behind the center image (bottom ~25-30% overlaps) */}
          <div className="relative z-0 w-full px-6 text-center pointer-events-none select-none mb-[-0.25em] text-[clamp(4.2rem,13.5vw,12rem)] leading-[0.82]">
            <h3
              aria-label={activeProject.title}
              className="font-display font-medium tracking-[-0.045em] text-zinc-950 dark:text-zinc-100 lowercase whitespace-nowrap"
            >
              {displayTitle}
            </h3>
          </div>

          {/* Static Horizontal Strip (active centered, neighbors dimmed, outer edges cropped) */}
          <div className="relative z-10 w-full flex items-center justify-center gap-6 xl:gap-8 overflow-visible">
            {desktopSlots.map(({ offset, idx, project }) => {
              const isActive = offset === 0;
              const isImmediateNeighbor = Math.abs(offset) === 1;
              const shortName = getDisplayTitle(project);

              return (
                <div
                  key={`${offset}-${project.id}`}
                  className={`relative shrink-0 ${
                    isActive
                      ? 'w-[42vw] max-w-[600px] min-w-[440px] z-20'
                      : 'w-[34vw] max-w-[480px] min-w-[340px] z-10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isActive) {
                        onSelectProject(project);
                      } else {
                        setActiveIndex(idx);
                      }
                    }}
                    aria-label={isActive ? `${copy.details}: ${shortName}` : copy.previewAria(shortName)}
                    className={`group block w-full aspect-[4/3] relative overflow-hidden bg-[#090a0f] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${
                      isActive
                        ? 'opacity-100 shadow-[0_24px_64px_-28px_rgba(0,0,0,0.35)] dark:shadow-[0_24px_64px_-28px_rgba(0,0,0,0.85)]'
                        : isImmediateNeighbor
                        ? 'opacity-65 hover:opacity-85 transition-opacity duration-200'
                        : 'opacity-35 hover:opacity-60 transition-opacity duration-200'
                    }`}
                  >
                    <ProjectMockup
                      type={project.imageType}
                      imageUrl={project.imageUrl}
                      variant="screen"
                      className="w-full h-full"
                    />
                    {!isActive && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-zinc-950/35 pointer-events-none"
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* BOTTOM BAR */}
        <footer className="relative z-30 flex items-end justify-between gap-10 px-10 xl:px-14 pt-4 pb-8">
          {/* Left: Category, 2-line description, stationary jayss.id button */}
          <div className="max-w-[460px] flex flex-col items-start gap-2.5">
            <div className="text-[11px] sm:text-xs font-mono-code font-normal text-zinc-500 dark:text-zinc-400 lowercase tracking-wide">
              {activeProject.category}
            </div>
            <p className="text-xs sm:text-[13.5px] leading-[1.55] font-normal text-zinc-600 dark:text-zinc-400 line-clamp-2">
              {activeProject.description}
            </p>
            <button
              type="button"
              onClick={() => onSelectProject(activeProject)}
              className="mt-1.5 inline-flex items-center gap-2.5 px-4 py-2 rounded-[7px] bg-[#1d1c1b] dark:bg-zinc-900 hover:bg-[#2c2b29] dark:hover:bg-zinc-800 dark:border dark:border-zinc-700 text-white text-xs font-medium tracking-tight lowercase transition-colors cursor-pointer active:scale-[0.98] whitespace-nowrap shadow-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#a3ff47] shrink-0" aria-hidden="true" />
              <span>{copy.details}</span>
            </button>
          </div>

          {/* Right: Year and client subtitle */}
          <div className="text-right shrink-0">
            <div className="text-3xl xl:text-[42px] font-medium leading-none tracking-[-0.03em] tabular-nums text-zinc-950 dark:text-zinc-100">
              {activeProject.year}
            </div>
            <div className="mt-1.5 text-[11px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 lowercase tracking-wide">
              {activeProject.client}
            </div>
          </div>
        </footer>

        {/* BOTTOM EDGE THIN PROGRESS BAR */}
        <div
          role="progressbar"
          aria-valuenow={safeIndex + 1}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-label={cleanLabel}
          className="absolute inset-x-0 bottom-0 z-40 h-[2px] bg-zinc-200 dark:bg-zinc-800"
        >
          <div
            className="h-full w-full bg-zinc-950 dark:bg-zinc-100 origin-left"
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>
      </div>

      {/* ============================================================= */}
      {/* MOBILE & TABLET (< 1024px): Clean Static Stack Fallback       */}
      {/* ============================================================= */}
      <div className="lg:hidden px-6 sm:px-10 py-14">
        <header className="flex items-center justify-between gap-4 pb-8 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div className="flex flex-col items-start gap-1.5">
            <h2 className="text-xs font-mono-code font-normal text-zinc-950 dark:text-zinc-100 lowercase tracking-wider">
              {copy.works}
            </h2>
            {onViewAllProjects ? (
              <button
                type="button"
                onClick={onViewAllProjects}
                className="editorial-link inline-flex items-center gap-1.5 text-xs font-normal text-zinc-500 dark:text-zinc-400 lowercase cursor-pointer"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <a
                href="/projects"
                className="editorial-link inline-flex items-center gap-1.5 text-xs font-normal text-zinc-500 dark:text-zinc-400 lowercase"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
          <div className="text-xs font-mono-code text-zinc-500 dark:text-zinc-400 tabular-nums">
            1 — {total}
          </div>
        </header>

        <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
          {projects.map((project, idx) => {
            const shortName = getDisplayTitle(project);
            return (
              <article key={project.id} className="py-10 first:pt-8">
                <div className="relative z-0 text-center select-none pointer-events-none mb-[-0.22em] text-[clamp(3.1rem,15vw,5.25rem)] leading-[0.84]">
                  <h3 className="font-display font-medium tracking-[-0.045em] text-zinc-950 dark:text-zinc-100 lowercase">
                    {shortName}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  aria-label={`${copy.details}: ${shortName}`}
                  className="relative z-10 block w-full aspect-[4/3] overflow-hidden bg-[#090a0f] cursor-pointer"
                >
                  <ProjectMockup
                    type={project.imageType}
                    imageUrl={project.imageUrl}
                    variant="card"
                    className="w-full h-full"
                  />
                </button>

                <div className="mt-5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-[11px] font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">
                      {project.category}
                    </div>
                    <p className="text-xs sm:text-[13.5px] leading-[1.55] text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {project.description}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-medium leading-none tracking-[-0.02em] tabular-nums text-zinc-950 dark:text-zinc-100">
                      {project.year}
                    </div>
                    <div className="mt-1 text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 tabular-nums">
                      {idx + 1} — {total}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[7px] bg-[#1d1c1b] dark:bg-zinc-900 hover:bg-[#2c2b29] dark:hover:bg-zinc-800 dark:border dark:border-zinc-700 text-white text-xs font-medium tracking-tight lowercase transition-colors cursor-pointer active:scale-[0.98] whitespace-nowrap shadow-sm"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#a3ff47] shrink-0" aria-hidden="true" />
                    <span>{copy.details}</span>
                  </button>
                  <span className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase truncate">
                    {project.client}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
