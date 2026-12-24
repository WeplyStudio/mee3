import React from 'react';
import { Award, Code2, Lock, RotateCw, Terminal, Zap } from 'lucide-react';
import { Language } from '../types';
import { SECRET_BADGES, SecretBadgeId, useSecretBadges } from '../utils/easterEggs';

function renderBadgeIcon(id: SecretBadgeId) {
  if (id === 'theme_breaker') return <Zap size={14} aria-hidden="true" />;
  if (id === 'spin_master') return <RotateCw size={14} aria-hidden="true" />;
  if (id === 'source_hunter') return <Code2 size={14} aria-hidden="true" />;
  return <Terminal size={14} aria-hidden="true" />;
}

interface SecretBadgesPanelProps {
  lang: Language;
  variant?: 'inline' | 'card';
}

export const SecretBadgesPanel: React.FC<SecretBadgesPanelProps> = ({
  lang,
  variant = 'inline',
}) => {
  const { unlockedBadges, unlockedCount, totalCount } = useSecretBadges();

  // Hide the entire secret badge section until the user discovers at least one easter egg
  if (unlockedCount === 0) {
    return null;
  }

  const content = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono-code text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
          <Award size={13} aria-hidden="true" />
          <span>
            {lang === 'id'
              ? 'Secret Badge'
              : lang === 'de'
              ? 'Geheime Abzeichen'
              : lang === 'ja'
              ? 'シークレットバッジ'
              : 'Secret Badges'}
          </span>
        </div>
        <span className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 tabular-nums">
          {unlockedCount}/{totalCount}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SECRET_BADGES.map((badge) => {
          const found = unlockedBadges.find((u) => u.id === badge.id);
          return (
            <div
              key={badge.id}
              className={`p-4 border transition-colors flex flex-col gap-2 ${
                found
                  ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/80'
                  : 'border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141417] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-7 h-7 border flex items-center justify-center ${
                    found
                      ? badge.accent
                      : 'text-zinc-400 dark:text-zinc-500 border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900'
                  }`}
                >
                  {found ? renderBadgeIcon(badge.id) : <Lock size={12} aria-hidden="true" />}
                </div>
                <span className="text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 uppercase">
                  {found ? badge.code : 'locked'}
                </span>
              </div>
              <div className="text-xs font-medium text-zinc-950 dark:text-zinc-100">
                {found ? badge.title[lang] || badge.title.en : '???'}
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                {found
                  ? badge.description[lang] || badge.description.en
                  : badge.hint[lang] || badge.hint.en}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (variant === 'card') {
    return (
      <div className="bg-white dark:bg-[#141417] border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 transition-colors">
        {content}
      </div>
    );
  }

  return (
    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
      {content}
    </div>
  );
};
