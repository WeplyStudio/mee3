import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/all';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import { Language, Project } from '../types';
import { ProjectMockup } from './ProjectMockup';
import { ImageTooltip, getProjectTooltipText } from './ImageTooltip';
import { ProjectTitleHover } from './ProjectTitleHover';
import { prefersReducedMotion } from './MotionSystem';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ProjectsHorizontalSectionProps {
  projects: Project[];
  lang: Language;
  label: string;
  onSelectProject: (project: Project) => void;
}

export const ProjectsHorizontalSection: React.FC<ProjectsHorizontalSectionProps> = ({
  projects,
  lang,
  label,
  onSelectProject,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const trackWrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const pinEl = pinRef.current;
      const track = trackRef.current;
      const wrapper = trackWrapperRef.current;
      if (!pinEl || !track || !wrapper || projects.length === 0) return;

      if (prefersReducedMotion()) return;

      const mm = gsap.matchMedia();

    // DESKTOP (>= 1024px): Pinned horizontal scroll + inner parallax + clip-path reveal + scale 1.3 -> 1
    // IMPORTANT: Pin inner `pinEl` (never the React-owned outer <section>) and revert in useLayoutEffect
    // so GSAP cleanly unwraps `.pin-spacer` BEFORE React unmounts this route.
    mm.add('(min-width: 1024px)', () => {
      const getScrollAmount = () => {
        const overflow = track.scrollWidth - wrapper.clientWidth;
        return overflow > 0 ? overflow : 0;
      };

      const horizontalTween = gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        scrollTrigger: {
          trigger: pinEl,
          start: 'top top',
          end: () => `+=${Math.max(getScrollAmount() + 240, window.innerHeight * 0.9)}`,
          pin: true,
          pinSpacing: true,
          scrub: 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      const cards = gsap.utils.toArray<HTMLElement>(track.querySelectorAll('[data-project-card]'));

      cards.forEach((card, index) => {
        const frame = card.querySelector<HTMLElement>('[data-project-frame]');
        const media = card.querySelector<HTMLElement>('[data-project-media]');

        if (frame && media) {
          if (index < 2) {
            // Opening visible cards reveal promptly as the section enters viewport
            gsap.fromTo(
              frame,
              { clipPath: 'inset(0% 100% 0% 0%)' },
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 1.0,
                delay: index * 0.12,
                ease: 'expo.out',
                scrollTrigger: {
                  trigger: pinEl,
                  start: 'top 78%',
                  once: true,
                },
              }
            );
            gsap.fromTo(
              media,
              { scale: 1.3 },
              {
                scale: 1,
                duration: 1.15,
                delay: index * 0.12,
                ease: 'expo.out',
                scrollTrigger: {
                  trigger: pinEl,
                  start: 'top 78%',
                  once: true,
                },
              }
            );
          } else {
            // Offscreen cards reveal via horizontal containerAnimation as user scrolls sideways
            gsap.fromTo(
              frame,
              { clipPath: 'inset(0% 100% 0% 0%)' },
              {
                clipPath: 'inset(0% 0% 0% 0%)',
                duration: 0.9,
                ease: 'expo.out',
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: horizontalTween,
                  start: 'left 92%',
                  once: true,
                },
              }
            );
            gsap.fromTo(
              media,
              { scale: 1.3 },
              {
                scale: 1,
                duration: 1.1,
                ease: 'expo.out',
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: horizontalTween,
                  start: 'left 92%',
                  once: true,
                },
              }
            );
          }

          // Smooth horizontal parallax inside frame during pinned scroll
          gsap.fromTo(
            media,
            { xPercent: -6 },
            {
              xPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: card,
                containerAnimation: horizontalTween,
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        }
      });

      return () => {
        horizontalTween.kill();
      };
    });

    // MOBILE & TABLET (< 1024px): NO horizontal pin, stacked vertically with clip-path + scale 1.3 -> 1
    mm.add('(max-width: 1023px)', () => {
      const cards = gsap.utils.toArray<HTMLElement>(track.querySelectorAll('[data-project-card]'));
      cards.forEach((card) => {
        const frame = card.querySelector<HTMLElement>('[data-project-frame]');
        const media = card.querySelector<HTMLElement>('[data-project-media]');
        if (frame && media) {
          gsap.fromTo(
            frame,
            { clipPath: 'inset(14% 0% 0% 0%)', opacity: 0 },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: 0.9,
              ease: 'power4.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true,
              },
            }
          );
          gsap.fromTo(
            media,
            { scale: 1.3 },
            {
              scale: 1,
              duration: 1.1,
              ease: 'expo.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true,
              },
            }
          );
        }
      });
    });

      return () => {
        mm.revert();
      };
    },
    { dependencies: [projects], scope: sectionRef, revertOnUpdate: true }
  );

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="relative mt-16 sm:mt-24 md:mt-32 mb-0 bg-white dark:bg-[#09090b] transition-colors duration-200"
    >
      <div
        ref={pinRef}
        className="relative pt-12 pb-6 lg:py-0 lg:min-h-screen lg:flex lg:flex-col lg:justify-center overflow-hidden bg-white dark:bg-[#09090b] transition-colors duration-200"
      >
      <div className="flex items-end justify-between gap-4 px-6 sm:px-12 max-w-7xl w-full mx-auto mb-8 sm:mb-10">
        <h2
          data-split-heading="true"
          aria-label={label}
          className="text-xs sm:text-[13px] font-mono-code font-normal text-zinc-400 dark:text-zinc-500 text-left lowercase tracking-wider"
        >
          {label}
        </h2>
        <div className="hidden lg:block text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase tracking-wider">
          {lang === 'id'
            ? '[gulir untuk jelajah →]'
            : lang === 'de'
            ? '[scrollen zum entdecken →]'
            : lang === 'ja'
            ? '[スクロールして閲覧 →]'
            : '[scroll to explore →]'}
        </div>
      </div>

      {/* Desktop: horizontal flex track | Mobile: vertical stack */}
      <div ref={trackWrapperRef} className="w-full overflow-hidden">
        <div
          ref={trackRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-nowrap gap-6 sm:gap-5 lg:gap-8 px-6 sm:px-12 lg:pr-24 will-change-transform"
        >
          {projects.map((project, idx) => (
            <article
              key={project.id}
              data-project-card="true"
              onClick={() => onSelectProject(project)}
              className="group cursor-pointer flex flex-col justify-between lg:shrink-0 lg:w-[44vw] xl:w-[38vw] lg:max-w-[560px] transition-colors"
            >
              <div
                data-project-frame="true"
                className="w-full aspect-[4/3] relative overflow-hidden bg-[#090a0f]"
              >
                <div
                  data-project-media="true"
                  className="w-full h-full will-change-transform"
                >
                  <ImageTooltip
                    tooltip={getProjectTooltipText(project.id, lang)}
                    lang={lang}
                    className="w-full h-full"
                  >
                    <ProjectMockup type={project.imageType} imageUrl={project.imageUrl} />
                  </ImageTooltip>
                </div>
              </div>

              <div className="pt-4 pb-2 flex items-start justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800/80">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs sm:text-[14px] font-medium text-zinc-900 dark:text-zinc-100 editorial-link lowercase flex items-center gap-2">
                    <span className="text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 tabular-nums">
                      0{idx + 1}
                    </span>
                    <ProjectTitleHover text={project.title} className="truncate" />
                  </div>
                  <div className="text-[11px] text-zinc-400 dark:text-zinc-500 font-normal lowercase">
                    {project.client}
                  </div>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0 text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-950 dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300"
                  aria-hidden="true"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
      </div>
    </section>
  );
};
