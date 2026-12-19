import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Code2, Lock, RotateCw, Terminal, X, Zap, Check } from 'lucide-react';
import { Language } from '../types';
import {
  SECRET_BADGES,
  SecretBadgeId,
  StoredSecretBadge,
} from '../utils/easterEggs';
import { uiSfx } from '../utils/audio';

export type EasterEggPopupState =
  | { type: 'theme-glitch'; newlyUnlocked: boolean }
  | { type: 'spin-unlocked'; newlyUnlocked: boolean }
  | { type: 'console-unlocked'; newlyUnlocked: boolean }
  | { type: 'source-unlocked'; newlyUnlocked: boolean }
  | null;

interface Props {
  lang: Language;
  isThemeGlitching: boolean;
  isSpinMode: boolean;
  onStopSpin: () => void;
  popup: EasterEggPopupState;
  onClosePopup: () => void;
  isBadgesOpen: boolean;
  onOpenBadges: () => void;
  onCloseBadges: () => void;
  unlockedBadges: StoredSecretBadge[];
}

function getBadgeIcon(id: SecretBadgeId, size = 16) {
  if (id === 'theme_breaker') return <Zap size={size} aria-hidden="true" />;
  if (id === 'spin_master') return <RotateCw size={size} aria-hidden="true" />;
  if (id === 'source_hunter') return <Code2 size={size} aria-hidden="true" />;
  return <Terminal size={size} aria-hidden="true" />;
}

function formatUnlockDate(ts: number, lang: Language): string {
  const locale = lang === 'id' ? 'id-ID' : lang === 'de' ? 'de-DE' : lang === 'ja' ? 'ja-JP' : 'en-US';
  try {
    return new Date(ts).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const EasterEggOverlay: React.FC<Props> = ({
  lang,
  isThemeGlitching,
  isSpinMode,
  onStopSpin,
  popup,
  onClosePopup,
  isBadgesOpen,
  onOpenBadges,
  onCloseBadges,
  unlockedBadges,
}) => {
  const getPopupCopy = (state: NonNullable<EasterEggPopupState>) => {
    if (state.type === 'theme-glitch') {
      return {
        eyebrow:
          lang === 'id'
            ? '[easter egg ditemukan • 10x ganti theme]'
            : lang === 'de'
            ? '[easter egg entdeckt • 10x theme-wechsel]'
            : lang === 'ja'
            ? '[イースターエッグ発見 • テーマ10回]'
            : '[easter egg unlocked • 10x theme switches]',
        title:
          lang === 'id'
            ? 'Santai bro, web-nya nggak ngebug wkwkw!'
            : lang === 'de'
            ? 'Keine Panik, die Seite spinnt nicht wirklich!'
            : lang === 'ja'
            ? '安心して、バグじゃなくてイースターエッグです！'
            : 'Relax, the site is not broken lol!',
        body:
          lang === 'id'
            ? 'Ini tuh fitur easter egg gara-gara kamu pindah-pindah theme 10 kali dalam 10 detik terakhir. Tenang, 3 detik lagi balik normal kok.'
            : lang === 'de'
            ? 'Das ist ein verstecktes Easter Egg, weil du das Theme 10 Mal in 10 Sekunden gewechselt hast. Nach 3 Sekunden ist alles wieder normal.'
            : lang === 'ja'
            ? '10秒間に10回テーマを切り替えたので発動しました。3秒で元に戻ります。'
            : 'This is a hidden easter egg triggered because you switched themes 10 times in the last 10 seconds. It settles back to normal after 3 seconds.',
        badgeId: 'theme_breaker' as SecretBadgeId,
      };
    }
    if (state.type === 'spin-unlocked') {
      return {
        eyebrow:
          lang === 'id'
            ? '[easter egg ditemukan • ↑ ↑ ↓ → ←]'
            : '[easter egg unlocked • ↑ ↑ ↓ → ←]',
        title:
          lang === 'id'
            ? 'Mode Puter-Puter Aktif!'
            : lang === 'de'
            ? 'Dreh-Modus aktiviert!'
            : lang === 'ja'
            ? '回転モード発動！'
            : 'Spin Mode Activated!',
        body:
          lang === 'id'
            ? 'Kamu baru aja nemuin kombinasi rahasia ↑ ↑ ↓ → ←. Biar berhenti, tinggal ketik "stop" langsung di halaman web-nya!'
            : lang === 'de'
            ? 'Du hast die geheime Kombination ↑ ↑ ↓ → ← gefunden. Tipp einfach "stop" auf der Seite, um anzuhalten!'
            : lang === 'ja'
            ? '秘密のキー ↑ ↑ ↓ → ← を発見しました。「stop」と入力すると止まります。'
            : 'You found the secret ↑ ↑ ↓ → ← combo. Just type "stop" anywhere on the page to make it stop!',
        badgeId: 'spin_master' as SecretBadgeId,
      };
    }
    if (state.type === 'source-unlocked') {
      return {
        eyebrow:
          lang === 'id'
            ? '[easter egg ditemukan • ctrl+u / view source]'
            : lang === 'de'
            ? '[easter egg entdeckt • strg+u / quellcode]'
            : lang === 'ja'
            ? '[イースターエッグ発見 • ctrl+u / ソース表示]'
            : '[easter egg unlocked • ctrl+u / view source]',
        title:
          lang === 'id'
            ? 'Mau nyontek kode ya mwehehe!'
            : lang === 'de'
            ? 'Wolltest du in den Quellcode spicken?'
            : lang === 'ja'
            ? 'ソースコードを覗こうとしましたね？'
            : 'Trying to peek at the source code huh?',
        body:
          lang === 'id'
            ? 'Sayang banget yang muncul malah easter egg ini. Tapi tenang, Inspect Element & right-click tetap dibuka bebas kok!'
            : lang === 'de'
            ? 'Statt Quellcode gibt es hier nur dieses Easter Egg. Inspect Element & Rechtsklick bleiben aber komplett offen!'
            : lang === 'ja'
            ? '代わりにこのイースターエッグが出てしまいました。検証ツールや右クリックは自由に使えます！'
            : 'You got this easter egg instead of the source dump. Don’t worry, right-click & Inspect Element are totally unlocked!',
        badgeId: 'source_hunter' as SecretBadgeId,
      };
    }
    return {
      eyebrow:
        lang === 'id'
          ? '[easter egg ditemukan • devtools console]'
          : '[easter egg unlocked • devtools console]',
      title:
        lang === 'id'
          ? 'Ketahuan ngintip Inspect Element!'
          : lang === 'de'
          ? 'In der Konsole erwischt!'
          : lang === 'ja'
          ? 'コンソール探索を発見！'
          : 'Caught snooping in DevTools!',
      body:
        lang === 'id'
          ? 'Keren, kamu berhasil klaim secret badge langsung dari console browser!'
          : lang === 'de'
          ? 'Stark, du hast das geheime Abzeichen direkt aus der Browser-Konsole geholt!'
          : lang === 'ja'
          ? 'ブラウザコンソールから隠しバッジを獲得しました！'
          : 'Nice work claiming the secret badge straight from the browser console!',
      badgeId: 'console_snooper' as SecretBadgeId,
    };
  };

  return (
    <>
      {/* Un-rotated Floating Stop Banner while Spin Mode is active */}
      <AnimatePresence>
        {isSpinMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-3 px-4 py-2.5 rounded-full bg-zinc-950/95 dark:bg-zinc-100/95 text-white dark:text-zinc-950 border border-white/15 dark:border-zinc-900/15 shadow-2xl text-xs font-mono-code"
          >
            <RotateCw size={13} className="animate-spin shrink-0" aria-hidden="true" />
            <span>
              {lang === 'id'
                ? 'ketik "stop" di halaman buat berhenti'
                : lang === 'de'
                ? 'tippe "stop" zum beenden'
                : lang === 'ja'
                ? '「stop」と入力して停止'
                : 'type "stop" anywhere to stop'}
            </span>
            <button
              type="button"
              onClick={() => {
                uiSfx.playClick();
                onStopSpin();
              }}
              className="px-2.5 py-0.5 rounded-full bg-white/15 dark:bg-zinc-950/15 hover:bg-white/25 dark:hover:bg-zinc-950/25 cursor-pointer transition-colors lowercase"
            >
              stop
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Easter Egg Discovery Popup */}
      <AnimatePresence>
        {popup && (() => {
          const copy = getPopupCopy(popup);
          const badge = SECRET_BADGES.find((b) => b.id === copy.badgeId)!;
          return (
            <motion.div
              key={popup.type}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
              onClick={() => {
                uiSfx.playClick();
                onClosePopup();
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                className={`relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#141417] text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-4 ${
                  isThemeGlitching && popup.type === 'theme-glitch' ? 'easter-egg-glitch-shake' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[11px] font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">
                    {copy.eyebrow}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      uiSfx.playClick();
                      onClosePopup();
                    }}
                    aria-label="Close"
                    className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-medium tracking-tight leading-snug">
                    {copy.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {copy.body}
                  </p>
                </div>

                {popup.type === 'source-unlocked' && (
                  <pre className="p-3 rounded-xl bg-zinc-950 text-emerald-400 border border-zinc-800 text-[10.5px] leading-relaxed font-mono overflow-x-auto select-text">
{`<!doctype html>
<!-- nice try bro mwehehe -->
<html>
  <head><title>easter-egg.jayss.id</title></head>
  <body>
    <h1>mau cari kode apa hayo?</h1>
    <p>tidak ada kode rahasia di sini :)</p>
    <!-- coba buka Inspect Element aja -->
  </body>
</html>`}
                  </pre>
                )}

                {/* Unlocked Badge Preview */}
                <div className="flex items-center gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70">
                  <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${badge.accent}`}>
                    {getBadgeIcon(badge.id, 16)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 uppercase">
                      <span>{badge.code}</span>
                      <span>•</span>
                      <span>
                        {popup.newlyUnlocked
                          ? lang === 'id'
                            ? 'badge baru!'
                            : 'new badge!'
                          : lang === 'id'
                          ? 'sudah dimiliki'
                          : 'unlocked'}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {badge.title[lang] || badge.title.en}
                    </div>
                  </div>
                  <Check size={14} className="text-emerald-500 shrink-0" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      uiSfx.playClick();
                      onClosePopup();
                      onOpenBadges();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-900 dark:hover:border-zinc-200 text-[11px] font-mono-code text-zinc-800 dark:text-zinc-200 cursor-pointer lowercase transition-colors"
                  >
                    <Award size={12} aria-hidden="true" />
                    <span>
                      {lang === 'id'
                        ? `secret badge (${unlockedBadges.length}/${SECRET_BADGES.length})`
                        : `secret badges (${unlockedBadges.length}/${SECRET_BADGES.length})`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      uiSfx.playClick();
                      onClosePopup();
                    }}
                    className="px-4 py-2 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[11px] font-mono-code cursor-pointer lowercase transition-colors"
                  >
                    {lang === 'id' ? 'tutup' : lang === 'de' ? 'schließen' : lang === 'ja' ? '閉じる' : 'got it'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Secret Badges Collection Modal */}
      <AnimatePresence>
        {isBadgesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
            onClick={() => {
              uiSfx.playClick();
              onCloseBadges();
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141417] text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <div className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase">
                    [secret badges · {unlockedBadges.length}/{SECRET_BADGES.length}]
                  </div>
                  <h3 className="text-lg font-medium tracking-tight mt-0.5">
                    {lang === 'id'
                      ? 'Koleksi Badge Rahasia'
                      : lang === 'de'
                      ? 'Geheime Abzeichen'
                      : lang === 'ja'
                      ? 'シークレットバッジ'
                      : 'Secret Badge Vault'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    uiSfx.playClick();
                    onCloseBadges();
                  }}
                  aria-label="Close"
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3">
                {SECRET_BADGES.map((badge) => {
                  const found = unlockedBadges.find((u) => u.id === badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                        found
                          ? 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/80'
                          : 'border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30 opacity-80'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          found
                            ? badge.accent
                            : 'text-zinc-400 dark:text-zinc-500 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950'
                        }`}
                      >
                        {found ? getBadgeIcon(badge.id, 16) : <Lock size={14} aria-hidden="true" />}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {found ? badge.title[lang] || badge.title.en : '???'}
                          </span>
                          <span className="text-[10px] font-mono-code text-zinc-400 dark:text-zinc-500 shrink-0">
                            {found ? formatUnlockDate(found.unlockedAt, lang) : badge.code}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {found
                            ? badge.description[lang] || badge.description.en
                            : badge.hint[lang] || badge.hint.en}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
