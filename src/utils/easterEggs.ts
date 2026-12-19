import { useCallback, useEffect, useState } from 'react';
import { Language } from '../types';

export type SecretBadgeId = 'theme_breaker' | 'spin_master' | 'console_snooper' | 'source_hunter';

export interface SecretBadgeDefinition {
  id: SecretBadgeId;
  code: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
  hint: Record<Language, string>;
  accent: string;
}

export const SECRET_BADGES_STORAGE_KEY = 'jayss_secret_badges_v1';
export const SECRET_BADGES_EVENT = 'jayss:secret-badges-updated';
export const SECRET_BADGE_UNLOCKED_EVENT = 'jayss:secret-badge-unlocked';

export const SPIN_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowRight',
  'ArrowLeft',
] as const;

export const THEME_GLITCH_THRESHOLD = 10;
export const THEME_GLITCH_WINDOW_MS = 10_000;
export const THEME_GLITCH_DURATION_MS = 3_000;

export const SECRET_BADGES: SecretBadgeDefinition[] = [
  {
    id: 'theme_breaker',
    code: 'EGG-01',
    title: {
      id: 'Penghancur Theme',
      en: 'Theme Breaker',
      de: 'Theme-Brecher',
      ja: 'テーマ破壊者',
    },
    description: {
      id: 'Berhasil bikin web ngebug gonta-ganti light & dark gara-gara klik 10x dalam 10 detik.',
      en: 'Glitched the entire site by toggling themes 10 times within 10 seconds.',
      de: 'Die Seite durch 10 Theme-Wechsel in 10 Sekunden zum Flackern gebracht.',
      ja: '10秒間に10回テーマを切り替えてサイトをバグらせました。',
    },
    hint: {
      id: 'Coba mainin tombol theme dengan sangat cepat...',
      en: 'Try playing with the theme switcher really fast...',
      de: 'Probier den Theme-Schalter mal richtig schnell aus...',
      ja: 'テーマ切り替えボタンをものすごい速さで押してみて…',
    },
    accent: 'text-amber-500 border-amber-500/40 bg-amber-500/10',
  },
  {
    id: 'spin_master',
    code: 'EGG-02',
    title: {
      id: 'Anti Pusing Club',
      en: 'Spin Master',
      de: 'Drehmeister',
      ja: 'スピンマスター',
    },
    description: {
      id: 'Nemuin kombinasi tombol rahasia dan muterin seluruh halaman web.',
      en: 'Found the secret arrow key sequence and made the whole website spin.',
      de: 'Die geheime Pfeiltasten-Kombination entdeckt und die Seite gedreht.',
      ja: '秘密の矢印キーコマンドを発見してページ全体を回転させました。',
    },
    hint: {
      id: 'Ada kombinasi tombol arah di keyboard yang mencurigakan...',
      en: 'A suspicious arrow key combination works on the keyboard...',
      de: 'Eine verdächtige Pfeiltasten-Kombination versteckt sich hier...',
      ja: 'キーボードの矢印キーに怪しい組み合わせがあります…',
    },
    accent: 'text-sky-500 border-sky-500/40 bg-sky-500/10',
  },
  {
    id: 'console_snooper',
    code: 'EGG-03',
    title: {
      id: 'Tukang Ngintip Console',
      en: 'Console Snooper',
      de: 'Konsole-Spion',
      ja: 'コンソール探索者',
    },
    description: {
      id: 'Ketahuan buka Inspect Element dan klaim hadiah dari console browser.',
      en: 'Opened Inspect Element and claimed the hidden badge from DevTools console.',
      de: 'Inspect Element geöffnet und das geheime Abzeichen in der Konsole geholt.',
      ja: 'デベロッパーツールを開いてコンソールから隠しバッジを獲得しました。',
    },
    hint: {
      id: 'Anak tech pasti tau harus buka tab apa di browser...',
      en: 'Curious developers know which browser panel to inspect...',
      de: 'Neugierige Entwickler wissen, welches Browser-Panel hilft...',
      ja: '開発者ならブラウザのどのパネルを開くか分かりますよね…',
    },
    accent: 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10',
  },
  {
    id: 'source_hunter',
    code: 'EGG-04',
    title: {
      id: 'Pemburu Source Code',
      en: 'Source Code Hunter',
      de: 'Quellcode-Jäger',
      ja: 'ソースコード探索者',
    },
    description: {
      id: 'Niat hati mau ngintip kode lewat Ctrl+U / Ctrl+S, eh malah dapet easter egg mwehehe.',
      en: 'Tried to peek at the page source with Ctrl+U / Ctrl+S and triggered the decoy easter egg instead.',
      de: 'Versucht, den Seitenquelltext per Strg+U / Strg+S zu öffnen und das Easter Egg ausgelöst.',
      ja: 'Ctrl+U / Ctrl+S でソースを覗こうとして、おとりイースターエッグを発見しました。',
    },
    hint: {
      id: 'Shortcut klasik buat lihat kode halaman web...',
      en: 'A classic shortcut people press to view a webpage source...',
      de: 'Ein klassisches Kürzel, um den Seitenquelltext anzusehen...',
      ja: 'ウェブページのソースを見る定番ショートカット…',
    },
    accent: 'text-violet-500 border-violet-500/40 bg-violet-500/10',
  },
];

export interface StoredSecretBadge {
  id: SecretBadgeId;
  unlockedAt: number;
}

const VALID_BADGE_IDS = new Set<SecretBadgeId>(SECRET_BADGES.map((b) => b.id));

export function getUnlockedSecretBadges(): StoredSecretBadge[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SECRET_BADGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredSecretBadge =>
        item &&
        typeof item === 'object' &&
        VALID_BADGE_IDS.has(item.id) &&
        typeof item.unlockedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function unlockSecretBadge(id: SecretBadgeId): {
  newlyUnlocked: boolean;
  badges: StoredSecretBadge[];
} {
  if (typeof window === 'undefined') {
    return { newlyUnlocked: false, badges: [] };
  }
  const current = getUnlockedSecretBadges();
  const exists = current.some((b) => b.id === id);
  if (exists) {
    return { newlyUnlocked: false, badges: current };
  }
  const next: StoredSecretBadge[] = [...current, { id, unlockedAt: Date.now() }];
  try {
    window.localStorage.setItem(SECRET_BADGES_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new CustomEvent(SECRET_BADGES_EVENT, { detail: next }));
  window.dispatchEvent(new CustomEvent(SECRET_BADGE_UNLOCKED_EVENT, { detail: { id } }));
  return { newlyUnlocked: true, badges: next };
}

export function useSecretBadges() {
  const [unlocked, setUnlocked] = useState<StoredSecretBadge[]>(() => getUnlockedSecretBadges());

  useEffect(() => {
    const sync = () => setUnlocked(getUnlockedSecretBadges());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === SECRET_BADGES_STORAGE_KEY) {
        sync();
      }
    };
    window.addEventListener(SECRET_BADGES_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SECRET_BADGES_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const unlock = useCallback((id: SecretBadgeId) => {
    const result = unlockSecretBadge(id);
    setUnlocked(result.badges);
    return result.newlyUnlocked;
  }, []);

  const hasBadge = useCallback(
    (id: SecretBadgeId) => unlocked.some((b) => b.id === id),
    [unlocked]
  );

  return {
    unlockedBadges: unlocked,
    unlockedCount: unlocked.length,
    totalCount: SECRET_BADGES.length,
    allBadges: SECRET_BADGES,
    hasBadge,
    unlockBadge: unlock,
  };
}

let consoleEggPrinted = false;

declare global {
  interface Window {
    jayss?: {
      claim: () => string;
      easterEgg: () => string;
      badges: () => string[];
      help: () => string;
    };
  }
}

export function printConsoleEasterEgg(): void {
  if (typeof window === 'undefined' || consoleEggPrinted) return;
  consoleEggPrinted = true;

  const ascii = `
      ██╗ █████╗ ██╗   ██╗███████╗███████╗   ██╗██████╗ 
      ██║██╔══██╗╚██╗ ██╔╝██╔════╝██╔════╝   ██║██╔══██╗
      ██║███████║ ╚████╔╝ ███████╗███████╗   ██║██║  ██║
 ██   ██║██╔══██║  ╚██╔╝  ╚════██║╚════██║   ██║██║  ██║
 ╚█████╔╝██║  ██║   ██║   ███████║███████║██╗██║██████╔╝
  ╚════╝ ╚═╝  ╚═╝   ╚═╝   ╚══════╝╚══════╝╚═╝╚═╝╚═════╝ 
`;

  console.log(
    `%c${ascii}`,
    'color: #10b981; font-family: monospace; font-weight: bold; font-size: 10px; line-height: 1.15;'
  );
  console.log(
    '%c WOY KETAHUAN BUKA INSPECT ELEMENT! %c',
    'background: #18181b; color: #fafafa; padding: 6px 10px; border-radius: 4px; font-weight: 700; font-size: 12px; letter-spacing: 0.04em;',
    ''
  );
  console.log(
    '%cNgapain nih ngintip-ngintip? Kalau cuma iseng, selamat! Kamu nemuin ASCII art rahasia dari Steward Jason.\n' +
      '%c\nHint Easter Egg di web ini:\n' +
      '  01. Klik pindah-pindah theme 10x dalam 10 detik...\n' +
      '  02. Tekan ↑ ↑ ↓ → ← di keyboard (ketik "stop" buat berhenti)\n' +
      '  03. Ketik %cjayss.claim()%c di console ini buat klaim Secret Badge!\n' +
      '  04. Coba tekan Ctrl+U / Cmd+U (tenang, inspect & F12 tetap bebas!)\n',
    'color: #a1a1aa; font-family: monospace; font-size: 11px; line-height: 1.55;',
    'color: #e4e4e7; font-family: monospace; font-size: 11px; line-height: 1.7;',
    'color: #10b981; background: rgba(16,185,129,0.12); padding: 1px 5px; border-radius: 3px; font-weight: bold;',
    'color: #e4e4e7; font-family: monospace; font-size: 11px; line-height: 1.7;'
  );

  const claimHandler = () => {
    const { newlyUnlocked } = unlockSecretBadge('console_snooper');
    const msg = newlyUnlocked
      ? 'Secret Badge "Tukang Ngintip Console" berhasil diklaim! Cek popup di halaman web.'
      : 'Secret Badge "Tukang Ngintip Console" udah pernah kamu klaim sebelumnya, keren!';
    console.log(
      `%c[JAYSS.ID] ${msg}`,
      'color: #10b981; font-family: monospace; font-weight: bold; font-size: 12px;'
    );
    return msg;
  };

  window.jayss = {
    claim: claimHandler,
    easterEgg: claimHandler,
    badges: () => getUnlockedSecretBadges().map((b) => b.id),
    help: () =>
      'Commands: jayss.claim() | jayss.badges() | hint: theme 10x/10s & arrow keys ↑↑↓→←',
  };
}
