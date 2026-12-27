import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ScrollReveal } from './ScrollReveal';
import { Language } from '../types';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { sendTelegramNotification } from '../utils/telegram';
import { AntiSpamCaptcha, CaptchaRef } from './AntiSpamCaptcha';
import { validateEmail, getFormStatusText } from '../utils/emailValidation';

interface ContactPageProps {
  lang: Language;
  onNavigateHome?: () => void;
}

const TIME_SLOTS = ['18:00', '19:00', '20:00', '21:00', '22:00'];

const MONTH_NAMES: Record<Language, string[]> = {
  en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  id: ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'],
  de: ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  ja: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
};

const WEEKDAY_LABELS: Record<Language, string[]> = {
  en: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  id: ['sen', 'sel', 'rab', 'kam', 'jum', 'sab', 'min'],
  de: ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'],
  ja: ['月', '火', '水', '木', '金', '土', '日'],
};

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date | null, b: Date): boolean {
  if (!a) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// Strict Monday (1) to Friday (5) rule
function isWeekday(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

export const ContactPage: React.FC<ContactPageProps> = ({ lang }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const today = useMemo(() => startOfDay(new Date()), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('19:00');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [bookedSummary, setBookedSummary] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const captchaRef = useRef<CaptchaRef>(null);
  const formMountTimeRef = useRef<number>(Date.now());

  const hasName = formData.name.trim().length > 0;
  const hasMessage = formData.message.trim().length > 0;
  const hasEmail = formData.email.trim().length > 0;
  const emailValidation = validateEmail(formData.email, lang);
  const isEmailValid = emailValidation.isValid;

  const isFormValid = hasName && hasMessage && hasEmail && isEmailValid && isCaptchaValid;

  const localizedContent = {
    id: {
      tag: '[tulis untuk saya]',
      meetingTag: '[meeting]',
      headline: 'saya membaca semua yang anda tulis.',
      subheadline: 'saya tidak bisa membalas semuanya secara langsung.',
      helloPrefix: 'halo jason, saya',
      namePlaceholder: 'nama anda',
      writeTopic: 'apa yang ingin saya tuliskan kepada anda',
      messagePlaceholder: 'apa pun yang ada di pikiran anda.',
      reachPrefix: 'anda dapat menghubungi saya di',
      emailPlaceholder: 'email anda',
      btnSend: 'kirim',
      btnSending: 'mengirim...',
      email: 'hello@itsjason.my.id',
      successTitle: 'pesan anda terkirim!',
      successDesc: 'terima kasih sudah menulis pesan. saya akan membacanya secepatnya.',
      meetingConfirmed: 'jadwal meeting diminta',
      weekdayOnlyHint: 'meeting hanya tersedia senin – jumat',
      meetingSelectedPrefix: 'meeting:',
      clearMeeting: 'hapus',
      sendAnother: 'tulis pesan lain',
      prevMonth: 'bulan sebelumnya',
      nextMonth: 'bulan berikutnya',
    },
    en: {
      tag: '[write to me]',
      meetingTag: '[meeting]',
      headline: 'i read everything you write.',
      subheadline: "i can't answer all of it right away.",
      helloPrefix: "hello jason, i'm",
      namePlaceholder: 'your name',
      writeTopic: 'what i wanted to write to you',
      messagePlaceholder: 'whatever is on your mind.',
      reachPrefix: 'you can reach me at',
      emailPlaceholder: 'your email',
      btnSend: 'send',
      btnSending: 'sending...',
      email: 'hello@itsjason.my.id',
      successTitle: 'message sent!',
      successDesc: 'thank you for reaching out. i will read your message as soon as possible.',
      meetingConfirmed: 'meeting requested',
      weekdayOnlyHint: 'meetings available mon – fri only',
      meetingSelectedPrefix: 'meeting:',
      clearMeeting: 'clear',
      sendAnother: 'write another message',
      prevMonth: 'previous month',
      nextMonth: 'next month',
    },
    de: {
      tag: '[schreib mir]',
      meetingTag: '[meeting]',
      headline: 'ich lese alles, was du schreibst.',
      subheadline: 'ich kann nicht sofort auf alles antworten.',
      helloPrefix: 'hallo jason, ich bin',
      namePlaceholder: 'dein name',
      writeTopic: 'was ich dir schreiben wollte',
      messagePlaceholder: 'was auch immer dir auf dem herzen liegt.',
      reachPrefix: 'du erreichst mich unter',
      emailPlaceholder: 'deine e-mail',
      btnSend: 'senden',
      btnSending: 'wird gesendet...',
      email: 'hello@itsjason.my.id',
      successTitle: 'nachricht gesendet!',
      successDesc: 'vielen dank für deine nachricht. ich werde sie baldmöglichst lesen.',
      meetingConfirmed: 'meeting angefragt',
      weekdayOnlyHint: 'meetings nur mo – fr möglich',
      meetingSelectedPrefix: 'meeting:',
      clearMeeting: 'entfernen',
      sendAnother: 'weitere nachricht schreiben',
      prevMonth: 'vorheriger monat',
      nextMonth: 'nächster monat',
    },
    ja: {
      tag: '[メッセージを送信]',
      meetingTag: '[ミーティング]',
      headline: 'いただいたメッセージはすべて拝読しています。',
      subheadline: 'すぐにご返信できない場合がございます。',
      helloPrefix: 'ジェイソンさん、こんにちは。私は',
      namePlaceholder: 'お名前',
      writeTopic: 'お伝えしたいこと',
      messagePlaceholder: 'ご自由にご記入ください。',
      reachPrefix: '連絡先メールアドレスは',
      emailPlaceholder: 'メールアドレス',
      btnSend: '送信',
      btnSending: '送信中...',
      email: 'hello@itsjason.my.id',
      successTitle: '送信完了！',
      successDesc: 'メッセージを送信しました。確認次第、ご連絡いたします。',
      meetingConfirmed: 'ミーティング希望日時',
      weekdayOnlyHint: 'ミーティングは月〜金のみ予約可能',
      meetingSelectedPrefix: 'ミーティング:',
      clearMeeting: '解除',
      sendAnother: '別のメッセージを書く',
      prevMonth: '前の月',
      nextMonth: '次の月',
    },
  };

  const c = localizedContent[lang] || localizedContent.en;
  const monthNames = MONTH_NAMES[lang] || MONTH_NAMES.en;
  const weekdayLabels = WEEKDAY_LABELS[lang] || WEEKDAY_LABELS.en;

  // Build Monday-first calendar cells for the current month view
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert JS getDay() (Sun=0..Sat=6) to Mon=0..Sun=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ date: null, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(viewYear, viewMonth, d), key: `${viewYear}-${viewMonth}-${d}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const canGoPrev =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth > today.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formatMeetingDate = (date: Date, time: string) => {
    const locale = lang === 'id' ? 'id-ID' : lang === 'de' ? 'de-DE' : lang === 'ja' ? 'ja-JP' : 'en-US';
    const dayStr = date.toLocaleDateString(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return `${dayStr} · ${time} GMT+7`;
  };

  const formattedSelectedMeeting = selectedDate
    ? formatMeetingDate(selectedDate, selectedTime)
    : null;

  const handleDateClick = (date: Date) => {
    const isPast = date.getTime() < today.getTime();
    if (isPast || !isWeekday(date)) return;
    if (isSameDay(selectedDate, date)) {
      setSelectedDate(null);
    } else {
      setSelectedDate(date);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (captchaRef.current && !captchaRef.current.validate()) {
      return;
    }

    if (!formData.name.trim()) {
      setErrorMessage(lang === 'id' ? 'Nama wajib diisi.' : 'Name is required.');
      return;
    }

    const emailVal = validateEmail(formData.email, lang);
    if (!emailVal.isValid) {
      setErrorMessage(emailVal.errorReason || (lang === 'id' ? 'Email tidak valid.' : 'Invalid email address.'));
      return;
    }

    if (!formData.message.trim()) {
      setErrorMessage(lang === 'id' ? 'Pesan wajib diisi.' : 'Message is required.');
      return;
    }

    setIsSubmitting(true);

    const meetingLine = formattedSelectedMeeting
      ? `\n\n[Meeting Requested]: ${formattedSelectedMeeting}`
      : '';

    try {
      const result = await sendTelegramNotification({
        name: formData.name,
        email: formData.email,
        message: `${formData.message}${meetingLine}`,
        subject: formattedSelectedMeeting
          ? `Contact + Meeting (${formattedSelectedMeeting})`
          : 'Contact Form Message',
        source: 'Conversational Contact Page (/contact)',
        honeypot: captchaRef.current?.getHoneypotValue() || '',
        formLoadTime: formMountTimeRef.current,
      });

      if (result.success) {
        setBookedSummary(formattedSelectedMeeting);
        setIsSuccess(true);
        setFormData({
          name: '',
          email: '',
          message: '',
        });
        setSelectedDate(null);
        captchaRef.current?.reset();
      } else {
        setErrorMessage(result.error || 'Gagal mengirim pesan. Silakan coba kembali.');
      }
    } catch {
      setErrorMessage('Terjadi masalah koneksi. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] text-zinc-800 dark:text-zinc-200 pt-24 sm:pt-28 pb-12 px-6 sm:px-10 md:px-14 max-w-[1380px] mx-auto flex flex-col justify-between selection:bg-zinc-200 dark:selection:bg-zinc-800 transition-colors duration-200">
      {/* Main 3-Column Editorial Grid */}
      <ScrollReveal distance={24}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 xl:gap-12 items-start my-auto py-8 sm:py-14">
          {/* Column 1: Quiet Statement */}
          <div className="lg:col-span-3 space-y-2 lg:pt-12">
            <h1 className="text-base sm:text-lg font-normal text-zinc-900 dark:text-zinc-100 tracking-tight lowercase">
              {c.headline}
            </h1>
            <p className="text-xs sm:text-[13px] text-zinc-400 dark:text-zinc-500 font-normal lowercase leading-relaxed">
              {c.subheadline}
            </p>
          </div>

          {/* Column 2: [write to me] Conversational Form */}
          <div className="lg:col-span-5 space-y-8">
            <div className="text-[11px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono-code lowercase tracking-wider">
              {c.tag}
            </div>

            {isSuccess ? (
              <div className="p-7 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-4 max-w-md">
                <div className="flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100 font-medium text-sm lowercase">
                  <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{c.successTitle}</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed lowercase">
                  {c.successDesc}
                </p>
                {bookedSummary && (
                  <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 text-xs font-mono-code text-zinc-800 dark:text-zinc-200 lowercase">
                    <span className="text-zinc-400 dark:text-zinc-500">{c.meetingConfirmed}: </span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">{bookedSummary}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setBookedSummary(null);
                  }}
                  className="text-xs font-mono-code text-zinc-900 dark:text-zinc-100 underline hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors cursor-pointer lowercase pt-2"
                >
                  {c.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-7 max-w-lg">
                <div className="space-y-6 text-base sm:text-[17px] md:text-lg font-normal text-zinc-800 dark:text-zinc-200 leading-relaxed lowercase">
                  {/* Sentence 1: hello jason, i'm [your name]. */}
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2">
                    <span>{c.helloPrefix}</span>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder={c.namePlaceholder}
                      className="bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-hidden px-1 py-0.5 text-base sm:text-[17px] md:text-lg font-normal transition-colors w-[135px] sm:w-[155px] inline-block lowercase"
                    />
                    <span>.</span>
                  </div>

                  {/* Sentence 2: what i wanted to write to you */}
                  <div>
                    <span className="block text-zinc-800 dark:text-zinc-200">{c.writeTopic}</span>
                  </div>

                  {/* Sentence 3: "whatever is on your mind." */}
                  <div className="relative pt-0.5 pb-1">
                    <span className="text-zinc-300 dark:text-zinc-700 text-2xl font-serif select-none mr-1.5 align-top">“</span>
                    <textarea
                      rows={2}
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder={c.messagePlaceholder}
                      className="w-[86%] sm:w-[88%] bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-hidden px-1 py-1 text-base sm:text-[17px] md:text-lg font-normal transition-colors resize-none leading-relaxed inline-block lowercase"
                    />
                    <span className="text-zinc-300 dark:text-zinc-700 text-2xl font-serif select-none ml-1 align-bottom">”</span>
                  </div>

                  {/* Sentence 4: you can reach me at [your email]. */}
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2 pt-1">
                    <span>{c.reachPrefix}</span>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder={c.emailPlaceholder}
                      className="bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:outline-hidden px-1 py-0.5 text-base sm:text-[17px] md:text-lg font-normal transition-colors w-[170px] sm:w-[195px] inline-block lowercase"
                    />
                    <span>.</span>
                  </div>

                  {/* Selected Meeting Summary Line */}
                  {formattedSelectedMeeting && (
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-mono-code text-zinc-500 dark:text-zinc-400 lowercase">
                      <span>{c.meetingSelectedPrefix}</span>
                      <span className="text-zinc-900 dark:text-zinc-100 font-medium">
                        {formattedSelectedMeeting}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(null)}
                        className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white underline cursor-pointer ml-1"
                      >
                        {c.clearMeeting}
                      </button>
                    </div>
                  )}

                  {/* Anti-Spam Verification */}
                  <div className="pt-1">
                    <AntiSpamCaptcha
                      ref={captchaRef}
                      lang={lang}
                      variant="conversational"
                      onValidationChange={(valid) => setIsCaptchaValid(valid)}
                    />
                  </div>
                </div>

                {/* Submit Button & Status Text */}
                <div className="pt-1 flex flex-wrap items-center gap-3.5">
                  <button
                    type="submit"
                    disabled={!isFormValid || isSubmitting}
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-md text-xs font-mono-code transition-all duration-200 lowercase ${
                      isFormValid && !isSubmitting
                        ? 'bg-zinc-900 hover:bg-black text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 cursor-pointer active:scale-95 shadow-xs'
                        : 'bg-zinc-300/90 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-500 cursor-not-allowed select-none opacity-85'
                    }`}
                  >
                    {isSubmitting ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isFormValid
                            ? 'bg-emerald-400 dark:bg-emerald-500'
                            : 'bg-white/80 dark:bg-zinc-500'
                        }`}
                      />
                    )}
                    <span>{isSubmitting ? c.btnSending : c.btnSend}</span>
                  </button>

                  {!isFormValid && !isSubmitting && (
                    <span className="text-xs font-mono-code text-zinc-400 dark:text-zinc-500 lowercase select-none">
                      {getFormStatusText(hasName, hasMessage, hasEmail, isEmailValid, isCaptchaValid, formData.email, lang)}
                    </span>
                  )}

                  {errorMessage && isFormValid && (
                    <span className="text-xs font-mono-code text-rose-500 dark:text-rose-400 lowercase">
                      {errorMessage}
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Column 3: [meeting] Scheduler (Strictly Monday – Friday) */}
          <div className="lg:col-span-4 space-y-8">
            <div className="text-[11px] sm:text-xs text-zinc-400 dark:text-zinc-500 font-mono-code lowercase tracking-wider">
              {c.meetingTag}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-row items-start gap-6 sm:gap-7">
              {/* Calendar Cardless Minimal Grid */}
              <div className="w-full max-w-[270px] space-y-5">
                {/* Month Switcher Header */}
                <div className="flex items-center justify-between text-xs sm:text-[13px] text-zinc-800 dark:text-zinc-200 font-normal lowercase">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={!canGoPrev}
                    aria-label={c.prevMonth}
                    className={`p-1 rounded-md transition-colors ${
                      canGoPrev
                        ? 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer'
                        : 'text-zinc-200 dark:text-zinc-800 cursor-not-allowed'
                    }`}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="font-medium tracking-tight">
                    {monthNames[viewMonth]} {viewYear}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    aria-label={c.nextMonth}
                    className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                {/* Weekday Headers (Mon - Sun) */}
                <div className="grid grid-cols-7 gap-y-2 text-center text-[11px] font-normal lowercase">
                  {weekdayLabels.map((label, idx) => {
                    const isWeekendHeader = idx >= 5;
                    return (
                      <div
                        key={label}
                        className={
                          isWeekendHeader
                            ? 'text-zinc-300 dark:text-zinc-700'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>

                {/* Day Cells */}
                <div className="grid grid-cols-7 gap-y-2 gap-x-1 text-center text-xs tabular-nums">
                  {calendarCells.map((cell) => {
                    if (!cell.date) {
                      return <div key={cell.key} className="h-8" />;
                    }

                    const date = cell.date;
                    const isPast = date.getTime() < today.getTime();
                    const weekend = !isWeekday(date);
                    const disabled = isPast || weekend;
                    const selected = isSameDay(selectedDate, date);
                    const isTodayCell = isSameDay(today, date);

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleDateClick(date)}
                        aria-label={`${date.getDate()} ${monthNames[viewMonth]} ${viewYear}`}
                        aria-pressed={selected}
                        className={`h-8 w-full rounded-[4px] flex items-center justify-center gap-0.5 transition-colors duration-150 ${
                          selected
                            ? 'bg-[#86efac] text-zinc-950 font-semibold cursor-pointer shadow-xs'
                            : disabled
                            ? 'text-zinc-300 dark:text-zinc-700 cursor-not-allowed'
                            : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 cursor-pointer font-normal'
                        }`}
                      >
                        {isTodayCell && (
                          <span
                            aria-hidden="true"
                            className={`w-1 h-1 rounded-full ${
                              selected ? 'bg-zinc-950' : 'bg-emerald-500'
                            }`}
                          />
                        )}
                        <span>{date.getDate()}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase pt-1">
                  {c.weekdayOnlyHint}
                </p>
              </div>

              {/* Right-Side Time Slots Column */}
              <div className="flex flex-col gap-2 shrink-0 sm:pt-11">
                <span className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase mb-0.5">
                  gmt+7
                </span>
                {TIME_SLOTS.map((slot) => {
                  const isActiveSlot = selectedTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTime(slot)}
                      aria-pressed={isActiveSlot}
                      className={`px-3 py-1.5 rounded-[4px] text-xs font-mono-code tabular-nums transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        isActiveSlot && selectedDate
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                          : isActiveSlot
                          ? 'bg-zinc-300/80 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 font-medium'
                          : 'bg-zinc-200/75 dark:bg-zinc-800/80 hover:bg-zinc-300/80 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Bottom Footer Section */}
      <ScrollReveal distance={20}>
        <div className="pt-16 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs font-mono-code text-zinc-400 dark:text-zinc-500">
          <div className="flex items-center gap-3">
            <a
              href={`mailto:${c.email}`}
              className="text-zinc-800 dark:text-zinc-200 hover:text-black dark:hover:text-white transition-colors font-sans lowercase font-normal"
            >
              {c.email}
            </a>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-sans font-normal">
              <a
                href="https://instagram.com/jasonn.doc"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black dark:hover:text-white transition-colors lowercase"
              >
                instagram
              </a>
              <span className="text-zinc-300 dark:text-zinc-700">,</span>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-black dark:hover:text-white transition-colors lowercase"
              >
                github
              </a>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
};
