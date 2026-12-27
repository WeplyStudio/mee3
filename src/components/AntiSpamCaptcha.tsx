import React, { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { Language } from '../types';

export interface CaptchaRef {
  validate: () => boolean;
  getHoneypotValue: () => string;
  isBotSuspected: () => boolean;
  reset: () => void;
}

interface AntiSpamCaptchaProps {
  lang: Language;
  onValidationChange?: (isValid: boolean) => void;
  className?: string;
  variant?: 'box' | 'conversational';
}

interface Challenge {
  a: number;
  b: number;
  plus: boolean;
  answer: number;
  text: string;
}

type CapMode = '' | 'load' | 'ok' | 'bad';

const CAPTCHA_COPY: Record<
  Language,
  {
    title: string;
    clickToVerify: string;
    checkingBrowser: string;
    solveToContinue: string;
    verifying: string;
    wrongAnswer: string;
    tooFast: string;
    botDetected: string;
    verifiedIn: (sec: string) => string;
    newQuestion: string;
    incompleteHint: string;
  }
> = {
  id: {
    title: "I'm human",
    clickToVerify: 'Klik untuk verifikasi',
    checkingBrowser: 'Memeriksa browser…',
    solveToContinue: 'Hitung untuk lanjut',
    verifying: 'Memverifikasi…',
    wrongAnswer: 'Jawaban salah',
    tooFast: 'Terlalu cepat, coba lagi',
    botDetected: 'Bot terdeteksi',
    verifiedIn: (sec) => `Terverifikasi dalam ${sec}d`,
    newQuestion: 'soal baru',
    incompleteHint: 'Klik kotak verifikasi terlebih dahulu',
  },
  en: {
    title: "I'm human",
    clickToVerify: 'Click to verify',
    checkingBrowser: 'Checking browser…',
    solveToContinue: 'Solve to continue',
    verifying: 'Verifying…',
    wrongAnswer: 'Wrong answer',
    tooFast: 'Too fast, try again',
    botDetected: 'Bot detected',
    verifiedIn: (sec) => `Verified in ${sec}s`,
    newQuestion: 'new question',
    incompleteHint: 'Click the box to verify first',
  },
  de: {
    title: "I'm human",
    clickToVerify: 'Zum Bestätigen klicken',
    checkingBrowser: 'Browser wird geprüft…',
    solveToContinue: 'Zum Fortfahren lösen',
    verifying: 'Wird geprüft…',
    wrongAnswer: 'Falsche Antwort',
    tooFast: 'Zu schnell, erneut versuchen',
    botDetected: 'Bot erkannt',
    verifiedIn: (sec) => `Bestätigt in ${sec}s`,
    newQuestion: 'neue Aufgabe',
    incompleteHint: 'Bitte zuerst bestätigen',
  },
  ja: {
    title: "I'm human",
    clickToVerify: 'クリックして認証',
    checkingBrowser: 'ブラウザを確認中…',
    solveToContinue: '計算して続行',
    verifying: '確認中…',
    wrongAnswer: '答えが違います',
    tooFast: '早すぎます。もう一度お試しください',
    botDetected: 'ボットを検出しました',
    verifiedIn: (sec) => `${sec}秒で認証完了`,
    newQuestion: '別の問題',
    incompleteHint: '先にチェックボックスを押してください',
  },
};

function makeChallenge(): Challenge {
  const a = 11 + Math.floor(Math.random() * 20);
  const b = 1 + Math.floor(Math.random() * 9);
  const plus = Math.random() < 0.5;
  const answer = plus ? a + b : a - b;
  const text = `${a} ${plus ? '+' : '−'} ${b}`;
  return { a, b, plus, answer, text };
}

export const AntiSpamCaptcha = forwardRef<CaptchaRef, AntiSpamCaptchaProps>(
  ({ lang, onValidationChange, className = '' }, ref) => {
    const t = CAPTCHA_COPY[lang] || CAPTCHA_COPY.en;

    const capRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const qRef = useRef<HTMLDivElement>(null);
    const timerRef = useRef<number | null>(null);
    const turnRef = useRef(0);
    const shownAtRef = useRef(0);
    const keysRef = useRef(0);
    const mountTimeRef = useRef(Date.now());
    const challengeRef = useRef<Challenge>(makeChallenge());
    const scrambleTimersRef = useRef<number[]>([]);

    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<CapMode>('');
    const [statusText, setStatusText] = useState(t.clickToVerify);
    const [statusTick, setStatusTick] = useState(0);
    const [answerLen, setAnswerLen] = useState(2);
    const [value, setValue] = useState('');
    const [verified, setVerified] = useState(false);
    const [honeypot, setHoneypot] = useState('');
    const [refreshAngle, setRefreshAngle] = useState(0);
    const [sparks, setSparks] = useState<number[]>([]);
    const [challenge, setChallenge] = useState<Challenge>(() => challengeRef.current);

    const clearAllTimers = useCallback(() => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      for (const id of scrambleTimersRef.current) {
        window.clearTimeout(id);
      }
      scrambleTimersRef.current = [];
    }, []);

    const updateStatus = useCallback((nextMode: CapMode, text: string) => {
      setMode(nextMode);
      setStatusText(text);
      setStatusTick((n) => n + 1);
    }, []);

    // Keep idle status text synced when language changes
    useEffect(() => {
      if (!verified && !open && mode === '') {
        setStatusText(t.clickToVerify);
      }
    }, [lang, verified, open, mode, t.clickToVerify]);

    useEffect(() => {
      return () => {
        clearAllTimers();
      };
    }, [clearAllTimers]);

    const runScramble = useCallback((ch: Challenge) => {
      const container = qRef.current;
      if (!container) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const nodes = Array.from(container.querySelectorAll('i')) as HTMLElement[];
      nodes.forEach((node, idx) => {
        const finalChar = ch.text[idx];
        if (!finalChar || finalChar === ' ' || !/\d/.test(finalChar) || reduced) return;
        const end = performance.now() + 250 + idx * 90;
        const tick = () => {
          if (!qRef.current) return;
          if (performance.now() >= end) {
            node.textContent = finalChar;
            return;
          }
          node.textContent = String(Math.floor(Math.random() * 10));
          const id = window.setTimeout(tick, 45);
          scrambleTimersRef.current.push(id);
        };
        tick();
      });
    }, []);

    const loadNewQuestion = useCallback(() => {
      clearAllTimers();
      const next = makeChallenge();
      challengeRef.current = next;
      setChallenge(next);
      setAnswerLen(String(next.answer).length);
      setValue('');
      keysRef.current = 0;
      shownAtRef.current = performance.now();
      updateStatus('', t.solveToContinue);
      window.requestAnimationFrame(() => runScramble(next));
    }, [clearAllTimers, runScramble, t.solveToContinue, updateStatus]);

    const failAndRetry = useCallback(
      (message: string) => {
        updateStatus('bad', message);
        onValidationChange?.(false);
        timerRef.current = window.setTimeout(() => {
          loadNewQuestion();
          inputRef.current?.focus();
        }, 1200);
      },
      [loadNewQuestion, onValidationChange, updateStatus]
    );

    const checkAnswer = useCallback(
      (rawVal: string) => {
        const expectedLen = String(challengeRef.current.answer).length;
        if (rawVal.length < expectedLen) return;
        if (navigator.webdriver || honeypot.trim() !== '') {
          failAndRetry(t.botDetected);
          return;
        }
        if (keysRef.current === 0 || performance.now() - shownAtRef.current < 800) {
          failAndRetry(t.tooFast);
          return;
        }
        updateStatus('load', t.verifying);
        timerRef.current = window.setTimeout(() => {
          if (Number(rawVal) !== challengeRef.current.answer) {
            failAndRetry(t.wrongAnswer);
            return;
          }
          const elapsed = ((performance.now() - shownAtRef.current) / 1000).toFixed(1);
          setVerified(true);
          setOpen(false);
          updateStatus('ok', t.verifiedIn(elapsed));
          setSparks([0, 1, 2, 3, 4, 5, 6, 7]);
          window.setTimeout(() => setSparks([]), 800);
          onValidationChange?.(true);
        }, 900);
      },
      [failAndRetry, honeypot, onValidationChange, t, updateStatus]
    );

    const handleBoxClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (verified || open || !e.nativeEvent.isTrusted) return;
      const mine = ++turnRef.current;
      updateStatus('load', t.checkingBrowser);
      timerRef.current = window.setTimeout(() => {
        if (mine !== turnRef.current) return;
        setOpen(true);
        loadNewQuestion();
        window.setTimeout(() => inputRef.current?.focus(), 450);
      }, 700);
    };

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const digits = e.target.value.replace(/\D/g, '').slice(0, answerLen);
      setValue(digits);
      updateStatus('', t.solveToContinue);
      timerRef.current = window.setTimeout(() => checkAnswer(digits), 450);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.nativeEvent.isTrusted) {
        keysRef.current += 1;
      }
    };

    const handleRefresh = () => {
      setRefreshAngle((prev) => prev + 360);
      loadNewQuestion();
      inputRef.current?.focus();
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const el = capRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - r.left}px`);
      el.style.setProperty('--y', `${e.clientY - r.top}px`);
      if (
        e.pointerType === 'mouse' &&
        !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        el.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 5}deg`);
        el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 5}deg`);
      }
    };

    const handlePointerLeave = () => {
      const el = capRef.current;
      if (!el) return;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };

    const reset = useCallback(() => {
      clearAllTimers();
      turnRef.current += 1;
      setVerified(false);
      setOpen(false);
      setValue('');
      setHoneypot('');
      setSparks([]);
      keysRef.current = 0;
      mountTimeRef.current = Date.now();
      updateStatus('', t.clickToVerify);
      onValidationChange?.(false);
    }, [clearAllTimers, onValidationChange, t.clickToVerify, updateStatus]);

    useImperativeHandle(ref, () => ({
      validate: () => {
        if (honeypot.trim() !== '') {
          updateStatus('bad', t.botDetected);
          return false;
        }
        if (Date.now() - mountTimeRef.current < 800) {
          updateStatus('bad', t.tooFast);
          return false;
        }
        if (!verified) {
          updateStatus('bad', t.incompleteHint);
          return false;
        }
        return true;
      },
      getHoneypotValue: () => honeypot,
      isBotSuspected: () => honeypot.trim() !== '' || Date.now() - mountTimeRef.current < 800,
      reset,
    }));

    const doneSteps = mode === 'ok' ? 3 : statusText === t.verifying ? 2 : open ? 1 : 0;
    const activeSlotIndex = Math.min(value.length, Math.max(0, answerLen - 1));

    return (
      <div className={className}>
        <div
          ref={capRef}
          className={`cap ${open ? 'open' : ''} ${mode}`.trim()}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div className="cap-row">
            <button
              type="button"
              className="cap-box"
              role="checkbox"
              aria-checked={verified}
              aria-label={t.title}
              onClick={handleBoxClick}
            >
              <svg viewBox="0 0 28 28">
                <circle className="ring" cx="14" cy="14" r="11" />
                <path className="tick" d="M8 14.5l4 4 8-9" />
              </svg>
            </button>

            <div className="cap-label">
              {t.title}
              <small aria-live="polite">
                <span key={statusTick}>{statusText}</span>
              </small>
            </div>

            <svg className="cap-mark" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l7.5 3v5.5c0 4.5-3 7.7-7.5 9.500-4.500-1.800-7.500-5-7.500-9.500V6zM9 12l2 2 4-4" />
            </svg>
          </div>

          <div className="cap-panel">
            <div className="cap-clip">
              <div className="cap-in">
                <div
                  ref={qRef}
                  className="cap-q"
                  aria-label={`${challenge.a} ${challenge.plus ? 'plus' : 'minus'} ${challenge.b}`}
                >
                  {[...challenge.text].map((ch, idx) => (
                    <i
                      key={`${challenge.a}-${challenge.b}-${challenge.plus}-${idx}`}
                      className={ch === ' ' ? 'gap' : undefined}
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      {ch === ' ' ? '' : ch}
                    </i>
                  ))}
                </div>

                <div className="cap-slots">
                  {Array.from({ length: answerLen }).map((_, idx) => (
                    <b key={idx} className={idx === activeSlotIndex ? 'now' : undefined}>
                      {value[idx] ? <span key={`${idx}-${value[idx]}`}>{value[idx]}</span> : null}
                    </b>
                  ))}
                  <input
                    ref={inputRef}
                    className="cap-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={answerLen}
                    value={value}
                    onKeyDown={handleKeyDown}
                    onChange={handleInput}
                    autoComplete="off"
                    aria-label={`${challenge.a} ${challenge.plus ? 'plus' : 'minus'} ${challenge.b}`}
                  />
                </div>

                <button
                  type="button"
                  className="cap-btn"
                  onClick={handleRefresh}
                  aria-label={t.newQuestion}
                >
                  <svg
                    viewBox="0 0 24 24"
                    style={{ transform: `rotate(${refreshAngle}deg)` }}
                  >
                    <path d="M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="cap-dots" aria-hidden="true" />
          <div className="cap-steps" aria-hidden="true">
            <u className={doneSteps >= 1 ? 'on' : undefined} />
            <u className={doneSteps >= 2 ? 'on' : undefined} />
            <u className={doneSteps >= 3 ? 'on' : undefined} />
          </div>

          {sparks.map((i) => (
            <i
              key={i}
              className="cap-spark"
              style={{ ['--r' as string]: `${i * 45}deg` }}
              aria-hidden="true"
            />
          ))}

          <input
            className="cap-hp"
            type="text"
            name="website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }
);

AntiSpamCaptcha.displayName = 'AntiSpamCaptcha';
