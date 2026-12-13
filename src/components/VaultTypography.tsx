import React, { useState } from 'react';
import { Language } from '../types';
import { uiSfx } from '../utils/audio';

interface VaultTypographyProps {
  lang: Language;
  className?: string;
}

const COPY_LABELS: Record<Language, { idle: string; hover: string; copied: string }> = {
  en: {
    idle: 'the vault // 2026',
    hover: 'click to copy hello@jayss.id',
    copied: 'copied hello@jayss.id',
  },
  id: {
    idle: 'the vault // 2026',
    hover: 'klik untuk salin hello@jayss.id',
    copied: 'hello@jayss.id tersalin',
  },
  de: {
    idle: 'the vault // 2026',
    hover: 'klicken zum kopieren: hello@jayss.id',
    copied: 'hello@jayss.id kopiert',
  },
  ja: {
    idle: 'the vault // 2026',
    hover: 'クリックして hello@jayss.id をコピー',
    copied: 'hello@jayss.id をコピーしました',
  },
};

export const VaultTypography: React.FC<VaultTypographyProps> = ({
  lang,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const [hovered, setHovered] = useState(false);
  const labels = COPY_LABELS[lang] || COPY_LABELS.en;

  const handleCopyEmail = async () => {
    const email = 'hello@jayss.id';
    try {
      uiSfx.playClick();
    } catch {}

    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {}
      document.body.removeChild(textarea);
    }

    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
    }, 2200);
  };

  return (
    <section
      id="vault-typography"
      aria-label="JSD The Vault 2026 Typographic Lockup"
      className={`py-6 sm:py-8 px-4 max-w-xs sm:max-w-sm mx-auto my-6 sm:my-10 ${className}`}
    >
      <div className="w-full">
        <button
          type="button"
          onClick={handleCopyEmail}
          onMouseEnter={() => {
            setHovered(true);
            try {
              uiSfx.playHover();
            } catch {}
          }}
          onMouseLeave={() => setHovered(false)}
          className="group w-full block bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 cursor-pointer select-none"
          aria-label="JSD Built to Flex — The Vault hello@jayss.id 2026. Click to copy email."
          title={labels.hover}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 800 400"
            className="w-full h-auto block"
            role="img"
            aria-hidden="true"
          >
            <defs>
              <style>{`
                .vault-typo-txt {
                  font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
                  font-weight: 300;
                  fill: #000000;
                }
              `}</style>
            </defs>

            {/* Letter J */}
            <path
              fill="#000000"
              d="M103 66h31v92c0 33-20 47-47 47-5 0-9-.5-13-1.5V178c3 .5 6 1 9 1 13 0 20-8 20-22V66z"
            />

            {/* Letter S */}
            <path
              fill="#000000"
              d="M255 107h-30c-2-13-11-19-26-19-14 0-23 5-23 14 0 9 8 13 27 17l19 4c24 5 37 17 37 39 0 27-23 43-58 43-36 0-56-17-58-45h31c2 14 12 21 28 21 16 0 26-6 26-16 0-9-8-14-26-18l-20-4c-24-5-36-18-36-39 0-25 22-40 54-40 34 0 53 16 55 43z"
            />

            {/* Letter D */}
            <path
              fill="#000000"
              fillRule="evenodd"
              d="M387 66h-52c-43 0-69 27-69 68.5S292 203 335 203h52V66zm-31 26h-20c-27 0-39 17-39 42.5S309 177 336 177h20V92z"
            />

            {/* Pixel Checkerboard Grid */}
            <g fill="#000000">
              <rect x="405" y="65" width="28" height="28" />
              <rect x="461" y="65" width="28" height="28" />
              <rect x="517" y="65" width="28" height="28" />
              <rect x="433" y="93" width="28" height="28" />
              <rect x="489" y="93" width="28" height="28" />
              <rect x="405" y="121" width="28" height="28" />
              <rect x="461" y="121" width="28" height="28" />
              <rect x="517" y="121" width="28" height="28" />
              <rect x="433" y="149" width="28" height="28" />
              <rect x="489" y="149" width="28" height="28" />
              <rect x="405" y="177" width="28" height="28" />
              <rect x="461" y="177" width="28" height="28" />
              <rect x="517" y="177" width="28" height="28" />
            </g>

            {/* BUILT TO </> FLEX */}
            <text x="560" y="85" className="vault-typo-txt" fontSize="27" letterSpacing="0.5">
              BUILT TO
            </text>
            <text x="560" y="117" className="vault-typo-txt" fontSize="27" letterSpacing="0.5">
              &lt;/&gt; FLEX
            </text>

            {/* THE VAULT >>> HELLO@JAYSS.ID */}
            <text x="72" y="266" className="vault-typo-txt" fontSize="34" letterSpacing="1.2">
              THE VAULT
            </text>
            <text x="292" y="265" className="vault-typo-txt" fontSize="31" letterSpacing="2">
              &gt;&gt;&gt;
            </text>
            <text x="377" y="266" className="vault-typo-txt" fontSize="34" letterSpacing="1.2">
              HELLO@JAYSS.ID
            </text>

            {/* TO LEVEL UP */}
            <text x="74" y="317" className="vault-typo-txt" fontSize="34" letterSpacing="1.2">
              TO LEVEL UP
            </text>

            {/* Starburst Asterisk */}
            <g transform="translate(384, 315)">
              <g
                stroke="#000000"
                strokeWidth="13"
                className="[transform-box:fill-box] origin-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45"
              >
                <line x1="0" y1="-34" x2="0" y2="34" />
                <line x1="-34" y1="0" x2="34" y2="0" />
                <line x1="-24" y1="-24" x2="24" y2="24" />
                <line x1="-24" y1="24" x2="24" y2="-24" />
              </g>
            </g>

            {/* 20 — 26 */}
            <text x="453" y="317" className="vault-typo-txt" fontSize="34" letterSpacing="1">
              20
            </text>
            <line x1="504" y1="305" x2="626" y2="305" stroke="#000000" strokeWidth="1.5" />
            <text x="637" y="317" className="vault-typo-txt" fontSize="34" letterSpacing="1">
              26
            </text>
          </svg>
        </button>

        <div
          className={`mt-1 text-center text-[11px] font-mono-code tracking-wider lowercase transition-all duration-300 ${
            copied ? 'text-zinc-900 opacity-100' : hovered ? 'text-zinc-500 opacity-100' : 'text-zinc-400 opacity-0'
          }`}
        >
          [{copied ? labels.copied : labels.hover}]
        </div>
      </div>
    </section>
  );
};
