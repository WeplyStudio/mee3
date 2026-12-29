import React, { useState, useEffect } from 'react';
import { getProjectsData, TRANSLATIONS } from '../data/portfolioData';
import { ProjectMockup } from './ProjectMockup';
import { ScrollReveal } from './ScrollReveal';
import { InteractiveBrandName } from './InteractiveBrandName';
import { ImageTooltip, getProjectTooltipText } from './ImageTooltip';
import { AskTheCloud } from './AskTheCloud';
import { CursorTrailCtaSection } from './CursorTrailCtaSection';
import { ProjectTitleHover } from './ProjectTitleHover';
import { Language, Project } from '../types';

interface ProjectsPageProps {
  lang: Language;
  onBack: () => void;
  onOpenContact: () => void;
  onSelectProject: (project: Project) => void;
  customProjects?: Project[];
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  lang,
  onBack,
  onOpenContact,
  onSelectProject,
  customProjects,
}) => {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const projects = customProjects && customProjects.length > 0 ? customProjects : getProjectsData(lang);
  const [activeFilterId, setActiveFilterId] = useState<'all' | 'web' | 'fintech' | 'invitation' | 'translator' | 'recruitment' | 'menu'>('all');

  const filters: Array<{ id: 'all' | 'web' | 'fintech' | 'invitation' | 'translator' | 'recruitment' | 'menu'; label: string }> = [
    { id: 'all', label: t.all },
    { id: 'web', label: t.filterWeb },
    { id: 'fintech', label: t.filterFintech },
    { id: 'invitation', label: t.filterInvitation },
    { id: 'translator', label: t.filterTranslator },
    { id: 'recruitment', label: t.filterRecruitment },
    { id: 'menu', label: t.filterMenu }
  ];

  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Filter logic
  const filteredProjects = projects.filter((project) => {
    if (activeFilterId === 'all') return true;
    if (activeFilterId === 'web') {
      return project.id === 'zylo';
    }
    if (activeFilterId === 'fintech') {
      return project.id === 'trufin';
    }
    if (activeFilterId === 'invitation') {
      return project.id === 'krigstudio';
    }
    if (activeFilterId === 'translator') {
      return project.id === 'waynx';
    }
    if (activeFilterId === 'recruitment') {
      return project.id === 'prolab';
    }
    if (activeFilterId === 'menu') {
      return project.id === 'scotchy';
    }
    return true;
  });

  return (
    <>
    <div className="pt-24 sm:pt-28 pb-12 max-w-7xl mx-auto px-6 sm:px-12">
      
      {/* Section 1: Header Info Row & Filter Nav List */}
      <ScrollReveal distance={28}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 sm:pb-16 items-start">
          {/* Left Column Label */}
          <div className="md:col-span-3">
            <h1
              data-split-heading="true"
              aria-label={`[${t.works}]`}
              className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 lowercase"
            >
              [{t.works}]
            </h1>
          </div>

          {/* Right Column Intro Text */}
          <div className="md:col-span-9">
            <p data-aos="fade-up" className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-3xl lowercase">
              {lang === 'id'
                ? 'koleksi kurasi proyek unggulan yang saya bangun — zylo (perusahaan website hosting & platform cloud), trufin (web verifikasi keaslian instansi keuangan & pinjol), krigstudio (platform web pembuat undangan digital), waynx (platform realtime translator dengan fitur glosarium khusus), prolab (platform buat proyek & rekrut talenta pengembangan), dan scotchy (platform pembuat menu digital & pemesanan qr untuk kafe serta restoran). fokus saya adalah arsitektur kode yang bersih dan antarmuka yang bermakna.'
                : lang === 'de'
                ? 'eine kuratierte auswahl meiner leitprojekte: zylo (web-hosting & cloud-plattform), trufin (verifizierungsplattform für finanzinstitute & online-kredite), krigstudio (plattform für digitale einladungen), waynx (echtzeit-übersetzer mit glossar), prolab (plattform für projektaufbau & talentrekrutierung) und scotchy (digitale speisekarte & qr-bestellplattform für cafés und restaurants). mein fokus liegt auf sauberer architektur und intuitiven interfaces.'
                : lang === 'ja'
                ? '手掛けた代表的なプロジェクト（zylo：Webホスティング、trufin：金融機関・融資検証プラットフォーム、krigstudio：デジタル招待状ビルダー、waynx：リアルタイム翻訳＆用語集、prolab：プロジェクト構築＆人材採用、scotchy：カフェ・飲食店向けデジタルメニュー＆QR注文基盤）のケーススタディです。複雑な技術を明快で美しいインターフェースへと昇華させました。'
                : "a curated selection of core platforms i've founded, designed, and built — zylo (high-performance web hosting), trufin (financial institution & loan verification), krigstudio (digital invitation creator), waynx (realtime translator & custom glossary platform), prolab (project creation & talent recruitment platform), and scotchy (digital menu & qr ordering platform for cafes and restaurants). crafted with clean code architecture and intentional interfaces."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-12 text-xs sm:text-[13px] font-mono-code text-zinc-400 dark:text-zinc-500 select-none">
          {filters.map((filter) => {
            const isActive = activeFilterId === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilterId(filter.id)}
                className={`transition-colors flex items-center gap-1.5 cursor-pointer hover:text-black dark:hover:text-white py-1 ${
                  isActive ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                <span className="lowercase">{filter.label}</span>
              </button>
            );
          })}
        </div>
      </ScrollReveal>

      {/* Section 2: Projects Grid */}
      <ScrollReveal distance={28}>
        <div className="py-12">
          {filteredProjects.length === 0 ? (
            <div className="py-24 text-center text-zinc-400 dark:text-zinc-500 text-xs font-mono-code lowercase">
              {t.noProjects}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProjects.map((project, idx) => (
                <div
                  key={project.id}
                  data-aos="fade-up"
                  data-aos-delay={Math.min(idx * 80, 400)}
                  role="button"
                  tabIndex={0}
                  aria-label={project.title}
                  onClick={() => onSelectProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProject(project);
                    }
                  }}
                  className="group cursor-pointer flex flex-col justify-between h-full hover:bg-zinc-50 dark:hover:bg-zinc-900/70 transition-all duration-300 relative overflow-hidden rounded-xl"
                >
                  {/* High fidelity mockup frame */}
                  <div className="w-full aspect-[4/3] relative overflow-hidden bg-[#090a0f] rounded-xl">
                    <ImageTooltip tooltip={getProjectTooltipText(project.id, lang)} lang={lang} className="w-full h-full">
                      <ProjectMockup type={project.imageType} imageUrl={project.imageUrl} />
                    </ImageTooltip>
                  </div>

                  {/* Caption & Metadata below */}
                  <div className="p-4 sm:p-5 space-y-1.5">
                    <div
                      className="text-xs sm:text-[13px] font-bold text-zinc-950 dark:text-zinc-100 group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors lowercase leading-tight"
                    >
                      <ProjectTitleHover text={project.title} className="editorial-link" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500 font-mono-code lowercase">
                      <span>{project.client}</span>
                      {project.liveUrl && (
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <span>{project.liveUrl.replace(/^https?:\/\//, '')}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Section 3: Ask the Cloud — Gemini AI Portfolio Assistant */}
      <ScrollReveal distance={28}>
        <div className="max-w-xl sm:max-w-2xl mx-auto pt-4 pb-8">
          <AskTheCloud lang={lang} />
        </div>
      </ScrollReveal>

    </div>

    {/* Section 4: Editorial Statement Section [not the end] + Cursor Trail */}
    <CursorTrailCtaSection id="projects-not-the-end">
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
  );
};
