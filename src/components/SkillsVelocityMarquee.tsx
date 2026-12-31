import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/all';
import { Language } from '../types';

gsap.registerPlugin(ScrollTrigger);

const SKILLS_ITEMS = [
  'UI/UX Design',
  'Design Systems',
  'React',
  'TypeScript',
  'Next.js',
  'Tailwind CSS',
  'GSAP & Motion',
  'Node.js',
  'Cloud Architecture',
  'Web Performance',
  'Figma',
  'Interactive Prototyping',
];

interface SkillsVelocityMarqueeProps {
  lang?: Language;
}

/**
 * SkillsVelocityMarquee
 * Infinite horizontal marquee whose direction and velocity dynamically follow
 * page scroll velocity via GSAP ticker + ScrollTrigger for silky 60fps motion.
 */
export const SkillsVelocityMarquee: React.FC<SkillsVelocityMarqueeProps> = ({ lang = 'en' }) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    let xPercent = 0;
    let direction = 1; // 1 = left, -1 = right
    let currentVelocity = 0;
    let targetVelocity = 0;
    const baseSpeed = 0.022; // Calm baseline cruise (% per frame)

    const velocityTrigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const vel = self.getVelocity();
        if (Math.abs(vel) > 15) {
          direction = vel > 0 ? 1 : -1;
          targetVelocity = Math.min(Math.abs(vel) / 4200, 0.36);
        }
      },
    });

    const tick = (_time: number, deltaTime: number) => {
      const dtFactor = Math.min(deltaTime || 16.67, 50) / 16.67;
      currentVelocity += (targetVelocity - currentVelocity) * 0.09;
      targetVelocity *= 0.88;

      xPercent -= (baseSpeed + currentVelocity) * direction * dtFactor;

      // Seamless loop across duplicated 2-copy track (-50% wraps identically to 0%)
      if (xPercent <= -50) {
        xPercent += 50;
      } else if (xPercent > 0) {
        xPercent -= 50;
      }

      gsap.set(track, { xPercent, force3D: true });
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      velocityTrigger.kill();
    };
  }, []);

  const repeated = [...SKILLS_ITEMS, ...SKILLS_ITEMS];

  return (
    <div
      ref={wrapperRef}
      role="region"
      aria-label={lang === 'id' ? 'Keahlian dan teknologi' : 'Skills and stack'}
      className="relative w-full overflow-hidden py-5 my-6 border-y border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/60 select-none"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center gap-8 sm:gap-12 will-change-transform"
      >
        {repeated.map((skill, idx) => (
          <span
            key={`${skill}-${idx}`}
            className="inline-flex items-center gap-8 sm:gap-12 text-lg sm:text-2xl md:text-3xl font-light tracking-tight text-zinc-900 dark:text-zinc-100 lowercase whitespace-nowrap"
          >
            <span>{skill}</span>
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 shrink-0"
            />
          </span>
        ))}
      </div>
    </div>
  );
};
