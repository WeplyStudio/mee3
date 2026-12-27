import React, { useState, useRef } from 'react';
import { Language } from '../types';

interface AnimatedHeroPhotoProps {
  heroImage?: string;
  lang?: Language;
  className?: string;
  onPhotoClick?: () => void;
}

export const AnimatedHeroPhoto: React.FC<AnimatedHeroPhotoProps> = ({
  heroImage,
  lang = 'en',
  className = '',
  onPhotoClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const photoSrc = heroImage || '/profile-2.webp';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: x * 10, y: -y * 10 });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0 });
  };

  const subQuotes: Record<Language, string> = {
    en: 'out of infinite possibilities, i chose this one.',
    id: 'dari kemungkinan tanpa batas, aku memilih yang ini.',
    de: 'aus unendlichen möglichkeiten wählte ich diese eine.',
    ja: '無限の可能性の中から、これを選んだ。',
  };

  return (
    <div className={`relative z-10 flex flex-col items-center ${className}`}>
      {/* 3D Tilt Wrapper */}
      <div
        ref={containerRef}
        onClick={onPhotoClick}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        className="w-72 h-72 sm:w-96 sm:h-96 md:w-[440px] md:h-[440px] lg:w-[480px] lg:h-[480px] rounded-none bg-[#121214] overflow-hidden shadow-2xl relative group border border-zinc-900/10 select-none transition-shadow duration-300 hover:shadow-zinc-950/20"
        style={{
          transform: `perspective(1000px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          transition: isHovered ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out',
        }}
      >
        {/* Corner viewfinder markers like a camera */}
        <div className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-white/30 z-30 pointer-events-none" />
        <div className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-white/30 z-30 pointer-events-none" />
        <div className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-white/30 z-30 pointer-events-none" />
        <div className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-white/30 z-30 pointer-events-none" />

        {/* Live snapshot tag */}
        <div className="absolute top-3 left-3 z-30 pointer-events-none flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-[10px] font-mono-code text-white/70 uppercase tracking-wider">
            rec · portrait
          </span>
        </div>

        {/* Clean Static Profile Photo */}
        <div className="w-full h-full relative">
          <img
            src={photoSrc}
            alt="Steward Jason Liuwindra"
            width={480}
            height={480}
            decoding="async"
            className="w-full h-full object-cover object-center contrast-105 select-none pointer-events-none"
            draggable={false}
            loading="eager"
          />
        </div>
      </div>

      {/* Subquote */}
      <div className="mt-4 flex flex-col items-center gap-1 text-center">
        <p className="text-[11px] sm:text-xs font-mono-code text-zinc-400 font-normal tracking-tight lowercase">
          {subQuotes[lang] || subQuotes.en}
        </p>
        <span className="text-[10px] sm:text-[11px] font-mono-code text-zinc-400/70 lowercase">
          [steward jason liuwindra]
        </span>
      </div>
    </div>
  );
};

export default AnimatedHeroPhoto;
