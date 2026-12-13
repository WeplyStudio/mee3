import React, { useState } from 'react';
import { StatItem } from '../types';
import { AnimatedCounter } from './AnimatedCounter';
import { uiSfx } from '../utils/audio';

interface AnimatedStatCardProps {
  stat: StatItem;
  idx: number;
}

export function AnimatedStatCard({ stat, idx }: AnimatedStatCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const isFeatured = idx === 0;

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
        try {
          uiSfx.playHover();
        } catch {}
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      className={`p-6 rounded-[12px] transition-all duration-300 space-y-3 group cursor-default select-none relative overflow-hidden ${
        isFeatured
          ? 'bg-[#0073db] text-white border border-[#0066cc] shadow-[0_14px_34px_rgba(13,139,242,0.26)]'
          : 'bg-[#f4f4f1] dark:bg-zinc-900 hover:bg-[#ecebe6] dark:hover:bg-zinc-800/90 text-[#1d1c1b] dark:text-zinc-100 border border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      {/* Top Osmo-style micro badge */}
      <div className="flex items-center justify-between">
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-mono-code uppercase tracking-wider leading-none ${
            isFeatured
              ? 'bg-[#1d1c1b] text-[#cce8ff]'
              : 'bg-[#0073db] text-white font-semibold'
          }`}
        >
          0{idx + 1}
        </span>
        <span
          className={`text-[11px] font-mono-code ${
            isFeatured ? 'text-white/75' : 'text-zinc-400 dark:text-zinc-500'
          }`}
        >
          ✶
        </span>
      </div>

      <div
        className={`flex items-baseline gap-1 text-3xl sm:text-4xl font-extrabold tracking-tight font-mono-code ${
          isFeatured ? 'text-white' : 'text-[#1d1c1b] dark:text-zinc-100'
        }`}
      >
        <AnimatedCounter
          value={stat.number}
          delay={idx * 120}
          duration={1300}
          triggerReplay={isHovered}
        />
        <span
          className={`group-hover:translate-x-1 transition-transform duration-300 ease-out inline-block ${
            isFeatured ? 'text-[#8ccbff]' : 'text-[#0073db] dark:text-[#38bdf8]'
          }`}
        >
          {stat.suffix}
        </span>
      </div>

      <div className="space-y-0.5 pt-1 border-t border-current/10">
        <div
          className={`text-xs font-mono-code font-bold lowercase ${
            isFeatured ? 'text-white' : 'text-[#1d1c1b] dark:text-zinc-100'
          }`}
        >
          {stat.label}
        </div>
        <div
          data-explanatory="true"
          className={`text-[11px] leading-relaxed lowercase ${
            isFeatured ? 'text-white/85' : 'text-zinc-500 dark:text-zinc-400'
          }`}
        >
          {stat.sublabel}
        </div>
      </div>
    </div>
  );
}
