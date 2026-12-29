import React, { useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/all';
import { useGSAP } from '@gsap/react';
import { prefersReducedMotion } from './MotionSystem';

gsap.registerPlugin(SplitText, useGSAP);

interface ProjectTitleHoverProps {
  text: string;
  className?: string;
}

/**
 * ProjectTitleHover
 * Renders a real, SEO-friendly title whose characters subtly shift (< 4px)
 * in a crisp staggered wave on hover using GSAP SplitText.
 */
export const ProjectTitleHover: React.FC<ProjectTitleHoverProps> = ({
  text,
  className = '',
}) => {
  const titleRef = useRef<HTMLSpanElement>(null);
  const splitRef = useRef<SplitText | null>(null);
  const { contextSafe } = useGSAP({ scope: titleRef });

  useGSAP(
    () => {
      const el = titleRef.current;
      if (!el || prefersReducedMotion()) return;

      const split = SplitText.create(el, {
        type: 'chars',
        charsClass: 'inline-block will-change-transform',
      });
      splitRef.current = split;

      return () => {
        split.revert();
        splitRef.current = null;
      };
    },
    { dependencies: [text], scope: titleRef, revertOnUpdate: true }
  );

  const handleEnter = contextSafe(() => {
    const chars = splitRef.current?.chars;
    if (!chars || chars.length === 0 || prefersReducedMotion()) return;
    gsap.to(chars, {
      y: -3,
      duration: 0.28,
      stagger: 0.015,
      ease: 'power2.out',
      overwrite: 'auto',
      yoyo: true,
      repeat: 1,
      repeatDelay: 0.02,
      clearProps: 'transform',
    });
  });

  return (
    <span
      ref={titleRef}
      aria-label={text}
      onMouseEnter={handleEnter}
      className={`inline-block ${className}`}
    >
      {text}
    </span>
  );
};

export default ProjectTitleHover;
