import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ScrollReveal } from './ScrollReveal';
import { Language } from '../types';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { sendTelegramNotification } from '../utils/telegram';
import { AntiSpamCaptcha, CaptchaRef } from './AntiSpamCaptcha';
import { validateEmail, getFormStatusText } from '../utils/emailValidation';
import {
  createMeetingBooking,
  formatDateKey,
  getNowInGmt7,
  isSlotInPastGmt7,
  MEETING_TIME_SLOTS,
  MeetingSlotTakenError,
  subscribeBookedSlotsForDate,
  triggerBookingEmail,
} from '../lib/firestoreMeetings';
import { SKETCH_DRAFT_KEY } from './FeatureCardsSection';

interface ContactPageProps {
  lang: Language;
  onNavigateHome?: () => void;
}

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

  const today = useMemo(() => {
    const now = getNowInGmt7();
    return new Date(now.year, now.month, now.day);
  }, []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [bookedTimes, setBookedTimes] = useState<Set<string>>(() => new Set());
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState(0);
  const [bookedStatusUrl, setBookedStatusUrl] = useState<string | null>(null);

  const selectedDateKey = selectedDate ? formatDateKey(selectedDate) : null;
  const combinedBookedTimes = bookedTimes;

  // Refresh "past slot" cutoff once per minute for today's date in GMT+7
  useEffect(() => {
    const interval = window.setInterval(() => setClockTick((t) => t + 1), 60_000);
    return () => window.clearInterval(interval);
  }, []);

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
  const [sketchDraft, setSketchDraft] = useState<string | null>(null);
  const captchaRef = useRef<CaptchaRef>(null);
  const formMountTimeRef = useRef<number>(Date.now());

  // Load sketch draft transferred from FeatureCardsSection Card 06
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SKETCH_DRAFT_KEY);
      if (saved && saved.startsWith('data:image/png;base64,')) {
        setSketchDraft(saved);
        setFormData((prev) => {
          if (prev.message.trim().length > 0) return prev;
          const starter =
            lang === 'id'
              ? 'saya baru menggambar sketsa ide di [what i do] — ingin mendiskusikannya lebih lanjut.'
              : lang === 'de'
              ? 'ich habe gerade eine idee auf der zeichenfläche skizziert und würde sie gern besprechen.'
              : lang === 'ja'
              ? 'アイデアのスケッチを描いてみました。ぜひ相談させてください。'
              : 'i just sketched an idea on the [what i do] canvas — would love to discuss building it.';
          return { ...prev, message: starter };
        });
      }
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  const hasName = formData.name.trim().length > 0;
  const hasMessage = formData.message.trim().length > 0;
  const hasEmail = formData.email.trim().length > 0;
  const emailValidation = validateEmail(formData.email, lang);
  const isEmailValid = emailValidation.isValid;
  const needsMeetingTime = Boolean(selectedDate && !selectedTime);

  const isFormValid =
    hasName && hasMessage && hasEmail && isEmailValid && isCaptchaValid && !needsMeetingTime;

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
      bookedLabel: 'sudah dibooking',
      pickTimeHint: 'pilih jam meeting dulu',
      slotTakenError: 'maaf, jam ini baru saja dibooking orang lain. silakan pilih jam lain.',
      slotTakenLive: 'jam yang kamu pilih baru saja dibooking. silakan pilih jam lain.',
      allBookedHint: 'semua jam di tanggal ini sudah penuh atau lewat.',
      loadingSlots: 'memuat jadwal...',
      slotsError: 'gagal memuat status jadwal. coba pilih tanggal lagi.',
      hoursHint: 'sen – jum · 06:00 – 21:00 (30 mnt)',
      sketchLabel: 'sketsa dari [what i do]',
      sketchDownload: 'unduh png',
      sketchRemove: 'hapus',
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
      bookedLabel: 'booked',
      pickTimeHint: 'pick a meeting time first',
      slotTakenError: 'sorry, that time was just booked. please choose another slot.',
      slotTakenLive: 'your selected time was just booked. please pick another slot.',
      allBookedHint: 'all slots on this date are booked or past.',
      loadingSlots: 'loading slots...',
      slotsError: 'could not load availability. try selecting the date again.',
      hoursHint: 'mon – fri · 06:00 – 21:00 (30 min)',
      sketchLabel: 'sketch from [what i do]',
      sketchDownload: 'download png',
      sketchRemove: 'remove',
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
      bookedLabel: 'belegt',
      pickTimeHint: 'bitte zuerst eine uhrzeit wählen',
      slotTakenError: 'dieser termin wurde gerade gebucht. bitte wähle eine andere zeit.',
      slotTakenLive: 'deine gewählte zeit wurde gerade gebucht. bitte wähle eine andere.',
      allBookedHint: 'alle zeiten an diesem tag sind belegt oder vorbei.',
      loadingSlots: 'lade zeiten...',
      slotsError: 'verfügbarkeit konnte nicht geladen werden.',
      hoursHint: 'mo – fr · 06:00 – 21:00 (30 min)',
      sketchLabel: 'skizze aus [was ich mache]',
      sketchDownload: 'png laden',
      sketchRemove: 'entfernen',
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
      bookedLabel: '予約済み',
      pickTimeHint: '時間を選択してください',
      slotTakenError: 'この時間はたった今予約されました。別の時間をお選びください。',
      slotTakenLive: '選択中の時間が予約されました。別の時間をお選びください。',
      allBookedHint: 'この日の空き枠はありません。',
      loadingSlots: '空き状況を取得中...',
      slotsError: '空き状況を取得できませんでした。',
      hoursHint: '月〜金 · 06:00 – 21:00 (30分刻み)',
      sketchLabel: '[私の仕事] のスケッチ',
      sketchDownload: 'png保存',
      sketchRemove: '削除',
    },
  };

  const c = localizedContent[lang] || localizedContent.en;
  const monthNames = MONTH_NAMES[lang] || MONTH_NAMES.en;
  const weekdayLabels = WEEKDAY_LABELS[lang] || WEEKDAY_LABELS.en;

  // Real-time subscription to booked slots for the currently selected date (Firestore)
  useEffect(() => {
    if (!selectedDateKey) {
      setBookedTimes(new Set());
      setIsLoadingSlots(false);
      setSlotNotice(null);
      return;
    }

    setIsLoadingSlots(true);
    setSlotNotice(null);

    const unsubscribe = subscribeBookedSlotsForDate(
      selectedDateKey,
      (nextBooked) => {
        setBookedTimes(nextBooked);
        setIsLoadingSlots(false);
        setSelectedTime((current) => {
          if (current && nextBooked.has(current)) {
            setSlotNotice(c.slotTakenLive);
            return null;
          }
          return current;
        });
      },
      () => {
        setIsLoadingSlots(false);
        setSlotNotice(c.slotsError);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [selectedDateKey, c.slotTakenLive, c.slotsError]);

  // Clear selectedTime if it slips into the past on today's date
  useEffect(() => {
    if (!selectedDateKey || !selectedTime) return;
    if (isSlotInPastGmt7(selectedDateKey, selectedTime)) {
      setSelectedTime(null);
    }
  }, [clockTick, selectedDateKey, selectedTime]);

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

  const formattedSelectedMeeting =
    selectedDate && selectedTime ? formatMeetingDate(selectedDate, selectedTime) : null;

  const hasAvailableSlot = useMemo(() => {
    if (!selectedDateKey) return true;
    return MEETING_TIME_SLOTS.some(
      (slot) => !combinedBookedTimes.has(slot) && !isSlotInPastGmt7(selectedDateKey, slot)
    );
  }, [selectedDateKey, combinedBookedTimes, clockTick]);

  const handleDateClick = (date: Date) => {
    const isPast = date.getTime() < today.getTime();
    if (isPast || !isWeekday(date)) return;
    setSlotNotice(null);
    setErrorMessage(null);
    if (isSameDay(selectedDate, date)) {
      setSelectedDate(null);
      setSelectedTime(null);
    } else {
      setSelectedDate(date);
      setSelectedTime(null);
    }
  };

  const handleTimeClick = (slot: string) => {
    if (!selectedDateKey) return;
    if (combinedBookedTimes.has(slot) || isSlotInPastGmt7(selectedDateKey, slot)) return;
    setSlotNotice(null);
    setErrorMessage(null);
    setSelectedTime((prev) => (prev === slot ? null : slot));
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

    if (selectedDate && !selectedTime) {
      setErrorMessage(c.pickTimeHint);
      return;
    }

    setIsSubmitting(true);

    const activeDateKey = selectedDate ? formatDateKey(selectedDate) : null;
    const activeTimeSlot = selectedTime;
    let createdBookingUrl: string | null = null;

    try {
      if (activeDateKey && activeTimeSlot) {
        if (isSlotInPastGmt7(activeDateKey, activeTimeSlot)) {
          setSelectedTime(null);
          setSlotNotice(c.slotTakenError);
          setErrorMessage(c.slotTakenError);
          setIsSubmitting(false);
          return;
        }

        // 1) Atomically create slot lock + booking request + private contact email in Firestore
        const createdBooking = await createMeetingBooking({
          name: formData.name,
          email: formData.email,
          topic: formData.message,
          dateKey: activeDateKey,
          timeSlot: activeTimeSlot,
        });
        createdBookingUrl = `/book/${createdBooking.token}`;

        // 2) Best-effort automated email via stateless Nodemailer endpoint
        void triggerBookingEmail({
          action: 'created',
          token: createdBooking.token,
          name: createdBooking.name,
          email: formData.email.trim().toLowerCase(),
          topic: createdBooking.topic,
          slotUtc: createdBooking.slotUtc,
          durationMinutes: createdBooking.durationMinutes,
          timezone: createdBooking.timezone,
          honeypot: captchaRef.current?.getHoneypotValue() || '',
        });
      }
    } catch (err) {
      setSelectedTime(null);
      if (err instanceof MeetingSlotTakenError) {
        setBookedTimes((prev) => new Set(prev).add(activeTimeSlot!));
        setSlotNotice(c.slotTakenError);
        setErrorMessage(c.slotTakenError);
      } else {
        setErrorMessage(err instanceof Error ? err.message : c.slotsError);
      }
      setIsSubmitting(false);
      return;
    }

    const meetingLine = formattedSelectedMeeting
      ? `\n\n[Meeting Requested]: ${formattedSelectedMeeting}${createdBookingUrl ? `\n[Status Page]: ${window.location.origin}${createdBookingUrl}` : ''}`
      : '';
    const sketchLine = sketchDraft
      ? '\n[Sketch Attached]: Visitor drew an idea on the [what i do] canvas.'
      : '';

    const clearSketchDraft = () => {
      setSketchDraft(null);
      try {
        sessionStorage.removeItem(SKETCH_DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
    };

    try {
      const result = await sendTelegramNotification({
        name: formData.name,
        email: formData.email,
        message: `${formData.message}${meetingLine}${sketchLine}`,
        subject: formattedSelectedMeeting
          ? `Contact + Meeting (${formattedSelectedMeeting})`
          : 'Contact Form Message',
        source: 'Conversational Contact Page (/contact)',
        honeypot: captchaRef.current?.getHoneypotValue() || '',
        formLoadTime: formMountTimeRef.current,
      });

      if (result.success || createdBookingUrl) {
        setBookedSummary(formattedSelectedMeeting);
        setBookedStatusUrl(createdBookingUrl);
        setIsSuccess(true);
        setFormData({
          name: '',
          email: '',
          message: '',
        });
        clearSketchDraft();
        setSelectedDate(null);
        setSelectedTime(null);
        setSlotNotice(null);
        captchaRef.current?.reset();
      } else {
        setErrorMessage(result.error || 'Gagal mengirim pesan. Silakan coba kembali.');
      }
    } catch {
      if (createdBookingUrl) {
        setBookedSummary(formattedSelectedMeeting);
        setBookedStatusUrl(createdBookingUrl);
        setIsSuccess(true);
        setFormData({
          name: '',
          email: '',
          message: '',
        });
        clearSketchDraft();
        setSelectedDate(null);
        setSelectedTime(null);
        setSlotNotice(null);
        captchaRef.current?.reset();
      } else {
        setErrorMessage('Terjadi masalah koneksi. Silakan coba lagi.');
      }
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
            <h1
              data-split-hero="true"
              aria-label={c.headline}
              className="text-base sm:text-lg font-normal text-zinc-900 dark:text-zinc-100 tracking-tight lowercase"
            >
              {c.headline}
            </h1>
            <p data-aos="fade-up" data-aos-delay="120" className="text-xs sm:text-[13px] text-zinc-400 dark:text-zinc-500 font-normal lowercase leading-relaxed">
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
                  <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 space-y-2 text-xs font-mono-code text-zinc-800 dark:text-zinc-200 lowercase">
                    <div>
                      <span className="text-zinc-400 dark:text-zinc-500">{c.meetingConfirmed}: </span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">{bookedSummary}</span>
                    </div>
                    {bookedStatusUrl && (
                      <a
                        href={bookedStatusUrl}
                        className="inline-block underline text-zinc-900 dark:text-zinc-100 hover:opacity-75 transition-opacity"
                      >
                        {lang === 'id' ? 'cek status & konfirmasi meeting →' : 'view meeting status →'}
                      </a>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsSuccess(false);
                    setBookedSummary(null);
                    setBookedStatusUrl(null);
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
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-4">
                    <span>{c.helloPrefix}</span>
                    <span className="floating-field">
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder=" "
                        className="floating-field-input bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white focus:outline-hidden px-1 py-0.5 text-base sm:text-[17px] md:text-lg font-normal transition-colors w-[135px] sm:w-[155px] inline-block lowercase"
                      />
                      <label htmlFor="contact-name" className="floating-field-label">
                        {c.namePlaceholder}
                      </label>
                    </span>
                    <span>.</span>
                  </div>

                  {/* Sentence 2: what i wanted to write to you */}
                  <div>
                    <span className="block text-zinc-800 dark:text-zinc-200">{c.writeTopic}</span>
                  </div>

                  {/* Sentence 3: "whatever is on your mind." */}
                  <div className="relative pt-2 pb-1">
                    <span className="text-zinc-300 dark:text-zinc-700 text-2xl font-serif select-none mr-1.5 align-top">“</span>
                    <span className="floating-field w-[86%] sm:w-[88%] align-top">
                      <textarea
                        id="contact-message"
                        rows={2}
                        required
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder=" "
                        className="floating-field-input w-full bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white focus:outline-hidden px-1 py-1 text-base sm:text-[17px] md:text-lg font-normal transition-colors resize-none leading-relaxed inline-block lowercase"
                      />
                      <label htmlFor="contact-message" className="floating-field-label">
                        {c.messagePlaceholder}
                      </label>
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700 text-2xl font-serif select-none ml-1 align-bottom">”</span>
                  </div>

                  {/* Sentence 4: you can reach me at [your email]. */}
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-4 pt-1">
                    <span>{c.reachPrefix}</span>
                    <span className="floating-field">
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder=" "
                        className="floating-field-input bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-zinc-200 text-zinc-900 dark:text-white focus:outline-hidden px-1 py-0.5 text-base sm:text-[17px] md:text-lg font-normal transition-colors w-[170px] sm:w-[195px] inline-block lowercase"
                      />
                      <label htmlFor="contact-email" className="floating-field-label">
                        {c.emailPlaceholder}
                      </label>
                    </span>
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
                        onClick={() => {
                          setSelectedDate(null);
                          setSelectedTime(null);
                          setSlotNotice(null);
                        }}
                        className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white underline cursor-pointer ml-1"
                      >
                        {c.clearMeeting}
                      </button>
                    </div>
                  )}

                  {/* Attached Sketch Preview from Feature Cards Card 06 */}
                  {sketchDraft && (
                    <div className="flex items-center gap-3.5 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70">
                      <img
                        src={sketchDraft}
                        alt={c.sketchLabel}
                        className="w-20 h-20 object-cover rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5 text-xs font-mono-code lowercase">
                        <div className="text-zinc-700 dark:text-zinc-200 truncate">
                          {c.sketchLabel}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          <a
                            href={sketchDraft}
                            download="jayss-idea-sketch.png"
                            className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white underline transition-colors"
                          >
                            {c.sketchDownload}
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setSketchDraft(null);
                              try {
                                sessionStorage.removeItem(SKETCH_DRAFT_KEY);
                              } catch {
                                // Ignore storage errors
                              }
                            }}
                            className="text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 underline cursor-pointer transition-colors"
                          >
                            {c.sketchRemove}
                          </button>
                        </div>
                      </div>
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
                    data-magnetic="true"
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
                      {hasName && hasMessage && hasEmail && isEmailValid && isCaptchaValid && needsMeetingTime
                        ? c.pickTimeHint
                        : getFormStatusText(hasName, hasMessage, hasEmail, isEmailValid, isCaptchaValid, formData.email, lang)}
                    </span>
                  )}

                  {errorMessage && (isFormValid || needsMeetingTime) && (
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

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start gap-6 sm:gap-6">
              {/* Calendar Cardless Minimal Grid */}
              <div className="w-full max-w-[260px] space-y-5 shrink-0">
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
                  {c.hoursHint}
                </p>
              </div>

              {/* Right-Side Time Slots Grid (06:00 – 21:00, 30-min intervals) */}
              <div className="w-full sm:w-[156px] lg:w-full xl:w-[156px] flex flex-col gap-2 shrink-0 xl:pt-9">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase">
                  <span>gmt+7</span>
                  {isLoadingSlots && <Loader2 size={11} className="animate-spin" aria-label={c.loadingSlots} />}
                </div>

                <div
                  data-lenis-prevent
                  data-lenis-prevent-wheel
                  data-lenis-prevent-touch
                  onWheel={(e) => e.stopPropagation()}
                  className="meeting-slots-scroll grid grid-cols-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-2 gap-1.5 max-h-[248px] overflow-y-auto overscroll-contain pr-2"
                >
                  {MEETING_TIME_SLOTS.map((slot) => {
                    const isBooked = Boolean(selectedDateKey && combinedBookedTimes.has(slot));
                    const isPastSlot = Boolean(selectedDateKey && isSlotInPastGmt7(selectedDateKey, slot));
                    const slotDisabled = !selectedDateKey || isBooked || isPastSlot;
                    const isActiveSlot = Boolean(selectedDateKey && selectedTime === slot && !slotDisabled);

                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={slotDisabled}
                        onClick={() => handleTimeClick(slot)}
                        aria-pressed={isActiveSlot}
                        aria-label={isBooked ? `${slot} (${c.bookedLabel})` : slot}
                        title={isBooked ? c.bookedLabel : undefined}
                        className={`px-2 py-1.5 rounded-[4px] text-[11px] font-mono-code tabular-nums transition-colors duration-150 whitespace-nowrap text-center ${
                          isActiveSlot
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium cursor-pointer'
                            : isBooked
                            ? 'bg-zinc-100 dark:bg-zinc-900/70 text-zinc-300 dark:text-zinc-600 line-through cursor-not-allowed'
                            : isPastSlot || !selectedDateKey
                            ? 'bg-zinc-100/80 dark:bg-zinc-900/60 text-zinc-300 dark:text-zinc-600 cursor-not-allowed'
                            : 'bg-zinc-200/75 dark:bg-zinc-800/80 hover:bg-zinc-300/80 dark:hover:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200 cursor-pointer'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                {slotNotice && (
                  <p className="text-[11px] font-mono-code text-rose-500 dark:text-rose-400 lowercase leading-snug pt-0.5">
                    {slotNotice}
                  </p>
                )}

                {selectedDateKey && !isLoadingSlots && !hasAvailableSlot && !slotNotice && (
                  <p className="text-[11px] font-mono-code text-zinc-400 dark:text-zinc-500 lowercase leading-snug pt-0.5">
                    {c.allBookedHint}
                  </p>
                )}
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
