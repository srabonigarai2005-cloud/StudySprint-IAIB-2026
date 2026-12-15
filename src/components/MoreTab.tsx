import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  Check,
  Coffee,
  Database,
  Download,
  Layers,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Send,
  Sun,
  Timer,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SUBJECT_IDS,
  getActiveSubjects,
  getSubjectLabel,
  isSubjectVisible,
} from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  ExamItem,
  Language,
  ReminderItem,
  ReminderRepeatMinutes,
  StreamProfileId,
  StudyAppState,
  ThemeMode,
  TimerMode,
  TimerState,
} from '../types/study';
import { computeLocalCoachAnalysis } from '../utils/analytics';
import {
  answerCoachQuestion,
  getSuggestedCoachQuestions,
  type CoachQaResponse,
} from '../utils/coachQa';
import {
  addDaysYmd,
  computeExamCountdownParts,
  formatHours,
  formatHrMin,
  formatShortDate,
  formatTimerClock,
  getReminderStatus,
  isReminderSnoozed,
  isValidYmd,
  toLocalYmd,
  type ReminderStatus,
} from '../utils/dates';
import { getBrowserNotificationPermission } from '../utils/notifications';
import type { ResetBackupSnapshot } from '../utils/storage';
import { LiveExamCountdownText } from './LiveExamCountdownText';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

interface MoreTabProps {
  state: StudyAppState;
  todayYmd: string;
  clockNowMs: number;
  timer: TimerState;
  elapsedMs: number;
  lang: Language;
  theme: ThemeMode;
  t: TranslationDictionary;
  reminderPrefill?: { subject: string; note?: string; date?: string; token: number } | null;
  onConsumeReminderPrefill?: () => void;
  onUpdateTimer: (updater: (prev: TimerState) => TimerState) => void;
  onSendTimerToLog: (minutes: number, subject: string, roundedUpFromSubMinute: boolean) => void;
  onStartCoachTimer: (minutes: number, subject: string) => void;
  onQuickLog: (subject: string, topic?: string) => void;
  onAddExam: (name: string, date: string) => void;
  onDeleteExam: (id: string) => void;
  onAddReminder: (payload: {
    subject: string;
    note: string;
    date: string;
    time: string;
    repeatMinutes: ReminderRepeatMinutes;
  }) => void;
  onToggleReminderDone: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onToggleBrowserNotifications: () => void | Promise<void>;
  onSendTestNotification: () => void | Promise<void>;
  onSetStreamProfile: (stream: StreamProfileId) => void;
  onToggleHiddenSubject: (subject: string) => void;
  onAddCustomSubject: (name: string) => void;
  onRemoveCustomSubject: (name: string) => void;
  onSetDailySoftCapHours: (hours: number) => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
  onExportCsv: () => void;
  resetBackup: ResetBackupSnapshot | null;
  onLoadSample: () => void;
  onResetAll: () => void;
  onUndoReset: () => void;
  onSetTheme: (theme: ThemeMode) => void;
  onSetLanguage: (lang: Language) => void;
}

function formatBackupTimestamp(savedAt: number, lang: Language): string {
  const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(savedAt));
  } catch {
    return new Date(savedAt).toLocaleString();
  }
}

type MoreSectionId = 'timer' | 'coach' | 'exams' | 'reminders' | 'stream' | 'data';

const STREAM_LIST: StreamProfileId[] = ['pcmb', 'pcm', 'commerce', 'humanities', 'custom'];

const MODE_TARGET_MS: Record<Exclude<TimerMode, 'stopwatch' | 'custom'>, number> = {
  pomodoro: 25 * 60 * 1000,
  deep: 45 * 60 * 1000,
};

export function MoreTab({
  state,
  todayYmd,
  clockNowMs,
  timer,
  elapsedMs,
  lang,
  theme,
  t,
  reminderPrefill,
  onConsumeReminderPrefill,
  onUpdateTimer,
  onSendTimerToLog,
  onStartCoachTimer,
  onQuickLog,
  onAddExam,
  onDeleteExam,
  onAddReminder,
  onToggleReminderDone,
  onDeleteReminder,
  onToggleBrowserNotifications,
  onSendTestNotification,
  onSetStreamProfile,
  onToggleHiddenSubject,
  onAddCustomSubject,
  onRemoveCustomSubject,
  onSetDailySoftCapHours,
  onExportJson,
  onImportJson,
  onExportCsv,
  resetBackup,
  onLoadSample,
  onResetAll,
  onUndoReset,
  onSetTheme,
  onSetLanguage,
}: MoreTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const voiceHandledRef = useRef(false);
  const lastQaSubmitRef = useRef<{ q: string; ts: number }>({ q: '', ts: 0 });

  const activeSubjects = getActiveSubjects(state);

  // Exam form
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examError, setExamError] = useState('');

  // Reminder form
  const [remSubject, setRemSubject] = useState(activeSubjects[0] ?? 'Mathematics');
  const [remNote, setRemNote] = useState('');
  const [remDate, setRemDate] = useState(todayYmd);
  const [remTime, setRemTime] = useState('18:00');
  const [remRepeat, setRemRepeat] = useState<ReminderRepeatMinutes>(15);
  const [remError, setRemError] = useState('');
  const [remSuccess, setRemSuccess] = useState('');

  // Interactive Coach Q&A & Voice recognition
  const [qaInput, setQaInput] = useState('');
  const [qaMessages, setQaMessages] = useState<
    Array<{ id: string; question: string; response: CoachQaResponse; createdAt: number }>
  >([]);
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'unsupported' | 'error'>(
    'idle',
  );
  const [notifPermTick, setNotifPermTick] = useState(0);
  const isEmbeddedIframe = (() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  })();

  // Stream custom subject form & daily soft cap
  const [customSubInput, setCustomSubInput] = useState('');
  const [customSubError, setCustomSubError] = useState('');
  const [capInput, setCapInput] = useState(String(state.dailySoftCapHours));

  // Inline confirmations
  const [confirmSample, setConfirmSample] = useState(false);
  const [resetPanelOpen, setResetPanelOpen] = useState(false);
  const [resetAcknowledged, setResetAcknowledged] = useState(false);
  const [importError, setImportError] = useState('');

  useEffect(() => {
    setCapInput(String(state.dailySoftCapHours));
  }, [state.dailySoftCapHours]);

  useEffect(() => {
    if (
      activeSubjects.length > 0 &&
      !activeSubjects.some((s) => s.toLowerCase() === remSubject.toLowerCase())
    ) {
      setRemSubject(activeSubjects[0]);
    }
  }, [activeSubjects, remSubject]);

  useEffect(() => {
    if (!reminderPrefill) return;
    if (reminderPrefill.subject) setRemSubject(reminderPrefill.subject);
    if (reminderPrefill.note !== undefined) setRemNote(reminderPrefill.note);
    if (reminderPrefill.date && isValidYmd(reminderPrefill.date)) {
      setRemDate(reminderPrefill.date);
    }
    setRemError('');
    setRemSuccess('');
    onConsumeReminderPrefill?.();
  }, [reminderPrefill, onConsumeReminderPrefill]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  const isCountdown = timer.mode !== 'stopwatch';
  const clampedElapsedMs = isCountdown ? Math.min(elapsedMs, timer.targetMs) : elapsedMs;
  const displaySeconds = isCountdown
    ? Math.ceil(Math.max(0, timer.targetMs - clampedElapsedMs) / 1000)
    : Math.floor(clampedElapsedMs / 1000);
  const elapsedSeconds = Math.floor(clampedElapsedMs / 1000);
  const isCompletedCountdown = isCountdown && clampedElapsedMs >= timer.targetMs && timer.targetMs > 0;
  const sendableMinutes =
    elapsedSeconds <= 0 ? 0 : Math.min(1440, Math.max(1, Math.round(elapsedSeconds / 60)));

  const liveBreakMs =
    timer.status === 'paused' && timer.breakStartedAtMs !== null
      ? timer.breakAccumulatedMs + Math.max(0, clockNowMs - timer.breakStartedAtMs)
      : timer.breakAccumulatedMs;
  const liveBreakSeconds = Math.floor(liveBreakMs / 1000);
  const isOnBreak =
    timer.status === 'paused' && timer.breakStartedAtMs !== null && !isCompletedCountdown;

  const timerProgressPct = isCountdown
    ? Math.min(100, Math.round((clampedElapsedMs / Math.max(1, timer.targetMs)) * 100))
    : 0;

  function switchTimerMode(nextMode: TimerMode) {
    const customMins = Math.max(1, Math.min(360, Math.round(Number(timer.customMinutes) || 30)));
    const nextTarget =
      nextMode === 'stopwatch'
        ? timer.targetMs
        : nextMode === 'custom'
          ? customMins * 60 * 1000
          : MODE_TARGET_MS[nextMode];
    onUpdateTimer((prev) => ({
      ...prev,
      mode: nextMode,
      status: 'idle',
      startedAtMs: null,
      accumulatedMs: 0,
      breakStartedAtMs: null,
      breakAccumulatedMs: 0,
      targetMs: nextTarget,
      completedNotified: false,
    }));
  }

  function handleStartOrResume() {
    const now = Date.now();
    onUpdateTimer((prev) => {
      const extraBreak =
        prev.breakStartedAtMs !== null ? Math.max(0, now - prev.breakStartedAtMs) : 0;
      if (prev.mode !== 'stopwatch' && prev.accumulatedMs >= prev.targetMs) {
        return {
          ...prev,
          status: 'running',
          startedAtMs: now,
          accumulatedMs: 0,
          breakStartedAtMs: null,
          breakAccumulatedMs: 0,
          completedNotified: false,
        };
      }
      return {
        ...prev,
        status: 'running',
        startedAtMs: now,
        breakStartedAtMs: null,
        breakAccumulatedMs: prev.breakAccumulatedMs + extraBreak,
        completedNotified: false,
      };
    });
  }

  function handlePause() {
    const now = Date.now();
    onUpdateTimer((prev) => {
      if (prev.status !== 'running' || prev.startedAtMs === null) return prev;
      const total = prev.accumulatedMs + Math.max(0, now - prev.startedAtMs);
      return {
        ...prev,
        status: 'paused',
        startedAtMs: null,
        accumulatedMs: prev.mode !== 'stopwatch' ? Math.min(total, prev.targetMs) : total,
        breakStartedAtMs: now,
      };
    });
  }

  function handleResetTimer() {
    onUpdateTimer((prev) => ({
      ...prev,
      status: 'idle',
      startedAtMs: null,
      accumulatedMs: 0,
      breakStartedAtMs: null,
      breakAccumulatedMs: 0,
      completedNotified: false,
    }));
  }

  function handleSendMinutes() {
    if (elapsedSeconds <= 0) return;
    const roundedSubMinute = elapsedSeconds < 60;
    const minsToSend = sendableMinutes;
    const subjectTag = timer.subject;
    const now = Date.now();
    onUpdateTimer((prev) => {
      const studyDelta =
        prev.status === 'running' && prev.startedAtMs !== null
          ? Math.max(0, now - prev.startedAtMs)
          : 0;
      const breakDelta =
        prev.breakStartedAtMs !== null ? Math.max(0, now - prev.breakStartedAtMs) : 0;
      const total = prev.accumulatedMs + studyDelta;
      return {
        ...prev,
        status: 'paused',
        startedAtMs: null,
        accumulatedMs: prev.mode !== 'stopwatch' ? Math.min(total, prev.targetMs) : total,
        breakStartedAtMs: null,
        breakAccumulatedMs: prev.breakAccumulatedMs + breakDelta,
      };
    });
    onSendTimerToLog(minsToSend, subjectTag, roundedSubMinute);
  }

  function handleExamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!examName.trim()) {
      setExamError(t.more.exams.errorName);
      return;
    }
    if (!isValidYmd(examDate)) {
      setExamError(t.more.exams.errorDate);
      return;
    }
    onAddExam(examName.trim(), examDate);
    setExamName('');
    setExamDate('');
    setExamError('');
  }

  function applyReminderPreset(preset: 'today' | 'tomorrow' | '+15m' | '+30m' | '+1h' | '18:00' | '20:00') {
    setRemError('');
    setRemSuccess('');
    if (preset === 'today') {
      setRemDate(todayYmd);
      return;
    }
    if (preset === 'tomorrow') {
      setRemDate(addDaysYmd(todayYmd, 1));
      return;
    }
    if (preset === '18:00' || preset === '20:00') {
      setRemTime(preset);
      return;
    }
    const offsetMins = preset === '+15m' ? 15 : preset === '+30m' ? 30 : 60;
    const target = new Date(Date.now() + offsetMins * 60_000);
    setRemDate(toLocalYmd(target));
    setRemTime(
      `${String(target.getHours()).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`,
    );
  }

  function handleReminderSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRemSuccess('');
    if (!isValidYmd(remDate) || !/^\d{2}:\d{2}$/.test(remTime)) {
      setRemError(t.more.reminders.errorDateTime);
      return;
    }
    const subjectToSave = remSubject || activeSubjects[0] || 'Mathematics';
    onAddReminder({
      subject: subjectToSave,
      note: remNote.trim(),
      date: remDate,
      time: remTime,
      repeatMinutes: remRepeat,
    });
    setRemSuccess(
      t.more.reminders.savedConfirm(
        getSubjectLabel(subjectToSave, lang),
        formatShortDate(remDate, lang, true),
        remTime,
      ),
    );
    setRemNote('');
    setRemError('');
  }

  function handleAddCustomSubjectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = customSubInput.trim();
    if (!cleaned) {
      setCustomSubError(t.streams.errorCustomEmpty);
      return;
    }
    if (
      DEFAULT_SUBJECT_IDS.some((s) => s.toLowerCase() === cleaned.toLowerCase()) ||
      state.customSubjects.some((s) => s.toLowerCase() === cleaned.toLowerCase())
    ) {
      setCustomSubError(t.streams.errorCustomDuplicate);
      return;
    }
    onAddCustomSubject(cleaned);
    setCustomSubInput('');
    setCustomSubError('');
  }

  function handleSaveCap(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(capInput);
    if (!Number.isFinite(num)) return;
    const clamped = Math.max(1, Math.min(24, Math.round(num)));
    setCapInput(String(clamped));
    onSetDailySoftCapHours(clamped);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onImportJson(text);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.onerror = () => {
      setImportError(t.toasts.jsonImportFailed);
    };
    reader.readAsText(file);
  }

  function scrollToSection(id: MoreSectionId) {
    document.getElementById(`more-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function submitCoachQuestion(rawQuestion: string) {
    const cleaned = rawQuestion.trim();
    if (!cleaned) return;
    const normalized = cleaned.toLowerCase();
    const now = Date.now();
    if (
      lastQaSubmitRef.current.q === normalized &&
      now - lastQaSubmitRef.current.ts < 1500
    ) {
      return;
    }
    lastQaSubmitRef.current = { q: normalized, ts: now };
    const response = answerCoachQuestion(cleaned, state, todayYmd, lang);
    setQaMessages((prev) => {
      if (
        prev.some(
          (m) => m.question.trim().toLowerCase() === normalized && now - m.createdAt < 2500,
        )
      ) {
        return prev;
      }
      const deduped = prev.filter((m) => m.question.trim().toLowerCase() !== normalized);
      return [
        {
          id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
          question: cleaned,
          response,
          createdAt: now,
        },
        ...deduped.slice(0, 11),
      ];
    });
    setQaInput('');
  }

  function handleQaSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitCoachQuestion(qaInput);
  }

  function handleVoiceToggle() {
    if (voiceState === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setVoiceState('idle');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructorLike;
      webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceState('unsupported');
      return;
    }

    try {
      const recognition = new SpeechRec();
      voiceHandledRef.current = false;
      recognition.lang = lang === 'bn' ? 'bn-BD' : lang === 'hi' ? 'hi-IN' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        if (voiceHandledRef.current) return;
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        voiceHandledRef.current = true;
        setVoiceState('idle');
        try {
          recognition.stop();
        } catch {
          // Ignore
        }
        if (transcript) {
          setQaInput(transcript);
          submitCoachQuestion(transcript);
        }
      };
      recognition.onerror = () => {
        setVoiceState('error');
      };
      recognition.onend = () => {
        setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
      };
      recognitionRef.current = recognition;
      setVoiceState('listening');
      recognition.start();
    } catch {
      setVoiceState('error');
    }
  }

  const coach = computeLocalCoachAnalysis(state, todayYmd);
  const suggestedCoachQuestions = getSuggestedCoachQuestions(lang);
  void notifPermTick;
  const notifPermission = getBrowserNotificationPermission();
  const browserNotificationsActive =
    state.browserNotificationsEnabled && notifPermission === 'granted';
  const sortedExams: ExamItem[] = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));

  const sortedReminders: ReminderItem[] = [...state.reminders].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
  );

  const activeReminders: Array<{ item: ReminderItem; status: Exclude<ReminderStatus, 'done'> }> = [];
  const completedReminders: ReminderItem[] = [];
  for (const rem of sortedReminders) {
    const status = getReminderStatus(rem, clockNowMs, todayYmd);
    if (status === 'done') {
      completedReminders.push(rem);
    } else {
      activeReminders.push({ item: rem, status });
    }
  }

  const sectionJumps: Array<[MoreSectionId, string]> = [
    ['timer', t.more.sections.timer],
    ['coach', t.more.sections.coach],
    ['exams', t.more.sections.exams],
    ['reminders', t.more.sections.reminders],
    ['stream', t.more.sections.stream],
    ['data', t.more.sections.data],
  ];

  const capNumeric = Math.max(1, Math.min(24, Math.round(Number(capInput) || state.dailySoftCapHours)));

  return (
    <div className="tab-enter space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[28px]">
            {t.more.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.more.subtitle}</p>
        </div>

        <nav className="no-print flex flex-wrap gap-1 rounded-lg bg-slate-200/75 p-1 dark:bg-slate-800/80">
          {sectionJumps.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-50"
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* 1. Timestamp-Accurate Focus Study Timer */}
      <section
        id="more-timer"
        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6"
      >
        <div className="flex items-start gap-2.5">
          <Timer className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.more.timer.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.more.timer.subtitle}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(
            [
              ['stopwatch', t.more.timer.stopwatch],
              ['pomodoro', t.more.timer.pomodoro],
              ['deep', t.more.timer.deepFocus],
              ['custom', t.more.timer.custom],
            ] as Array<[TimerMode, string]>
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => switchTimerMode(m)}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                timer.mode === m
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isCountdown ? t.more.timer.remainingLabel : t.more.timer.elapsedLabel}
            </p>
            <p className="mt-1 font-mono text-5xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50 sm:text-6xl">
              {formatTimerClock(displaySeconds)}
            </p>
            {isCountdown && (
              <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full w-full origin-left rounded-full bg-teal-700 transition-transform duration-300 dark:bg-teal-400"
                  style={{ transform: `scaleX(${timerProgressPct / 100})` }}
                />
              </div>
            )}
            {isOnBreak && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-700 tabular-nums dark:text-amber-300">
                <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.more.timer.breakElapsedLabel(formatTimerClock(liveBreakSeconds))}
              </p>
            )}
            {!isOnBreak && liveBreakSeconds >= 60 && (
              <p className="mt-2 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {t.more.timer.totalBreakNote(
                  formatHrMin(Math.round(liveBreakSeconds / 60), t.units),
                )}
              </p>
            )}
            {isCompletedCountdown && (
              <p className="mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {t.more.timer.completedNote}
              </p>
            )}
          </div>

          <div className="space-y-3 sm:col-span-6">
            {timer.mode === 'custom' && (
              <div>
                <label
                  htmlFor="timer-custom-mins"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.timer.customMinsLabel}
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <input
                    id="timer-custom-mins"
                    type="number"
                    min="1"
                    max="360"
                    disabled={timer.status === 'running'}
                    value={timer.customMinutes}
                    onChange={(e) => {
                      const val = e.target.value;
                      const parsed = Math.max(1, Math.min(360, Math.round(Number(val) || 1)));
                      onUpdateTimer((prev) => ({
                        ...prev,
                        customMinutes: val,
                        targetMs: parsed * 60 * 1000,
                        accumulatedMs: 0,
                        breakStartedAtMs: null,
                        breakAccumulatedMs: 0,
                        completedNotified: false,
                      }));
                    }}
                    className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-900 tabular-nums disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  />
                  {(() => {
                    const customParsedMins = Math.max(
                      1,
                      Math.min(360, Math.round(Number(timer.customMinutes) || 1)),
                    );
                    return (
                      <span className="font-mono text-xs font-medium text-teal-700 tabular-nums dark:text-teal-400">
                        {t.more.timer.customFormatPreview(
                          formatHrMin(customParsedMins, t.units),
                          customParsedMins,
                        )}
                      </span>
                    );
                  })()}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="timer-subject"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.more.timer.subjectTagLabel}
              </label>
              <select
                id="timer-subject"
                value={timer.subject}
                onChange={(e) => onUpdateTimer((prev) => ({ ...prev, subject: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              >
                <option value="">{t.more.timer.subjectTagNone}</option>
                {activeSubjects.map((s) => (
                  <option key={s} value={s}>
                    {getSubjectLabel(s, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {timer.status === 'running' ? (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.more.timer.pauseBreak}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartOrResume}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {timer.status === 'paused' ? t.more.timer.resume : t.more.timer.start}
                </button>
              )}

              <button
                type="button"
                onClick={handleResetTimer}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t.more.timer.reset}
              </button>
            </div>

            <button
              type="button"
              disabled={elapsedSeconds <= 0}
              onClick={handleSendMinutes}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-teal-700 bg-teal-50/70 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 transition-colors disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-teal-400/60 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950/70 dark:disabled:border-slate-800 dark:disabled:bg-slate-900 dark:disabled:text-slate-600"
            >
              <span>
                {elapsedSeconds > 0
                  ? t.more.timer.sendToLog(sendableMinutes)
                  : t.more.timer.sendToLogDisabled}
              </span>
              {elapsedSeconds > 0 && <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          {t.more.timer.backgroundAccurateNote}
        </p>
      </section>

      {/* 2. Local Rule-Based AI Study Coach (Zero API Keys) */}
      <section
        id="more-coach"
        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          {t.more.coach.title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.more.coach.subtitle}</p>

        {!coach.hasData ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {t.more.coach.emptyPrompt}
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {/* 4-Card Interactive Summary */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.more.coach.summaryHoursLabel}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {formatHrMin(coach.allTimeMinutes, t.units)}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {t.more.coach.summaryTodayWeekMeta(
                    formatHrMin(coach.todayMinutes, t.units),
                    formatHrMin(coach.rolling7Minutes, t.units),
                  )}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.more.coach.summaryConfLabel}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums dark:text-teal-400">
                  {coach.overallAvgConfidence !== null
                    ? `${coach.overallAvgConfidence.toFixed(1)} / 5`
                    : '—'}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {t.more.coach.summaryTotalSub(coach.sessionCount, coach.activeDaysCount)}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.more.coach.summaryWeakStrongLabel}
                </p>
                <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                  {coach.strongest
                    ? `${getSubjectLabel(coach.strongest.subject, lang)} (${coach.strongest.avgConfidence.toFixed(1)}/5)`
                    : '—'}
                </p>
                <p className="mt-1 truncate text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {t.more.coach.summaryStrongWeakMeta(
                    coach.strongest ? getSubjectLabel(coach.strongest.subject, lang) : '—',
                    coach.weakest
                      ? `${getSubjectLabel(coach.weakest.subject, lang)} (${coach.weakest.avgConfidence.toFixed(1)}/5)`
                      : '—',
                  )}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.more.coach.summaryProgressLabel}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {coach.weeklyTargetMinutes > 0
                    ? `${Math.min(100, Math.round((coach.rolling7Minutes / coach.weeklyTargetMinutes) * 100))}%`
                    : `${coach.subjectAimsCompleted}/${coach.subjectAimsTotal}`}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {t.more.coach.summaryProgressMeta(
                    coach.subjectAimsCompleted,
                    coach.subjectAimsTotal,
                  )}
                </p>
              </div>
            </div>

            {coach.nextStep && (
              <div className="rounded-lg border border-teal-700/25 bg-teal-50/60 p-4 dark:border-teal-400/25 dark:bg-teal-950/30">
                <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                  {t.more.coach.nextStepLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                  {t.more.coach.nextStepAction(
                    getSubjectLabel(coach.nextStep.subject, lang),
                    coach.nextStep.topic,
                    formatHrMin(coach.nextStep.recommendedMinutes, t.units),
                    coach.nextStep.recommendedMinutes,
                  )}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {coach.nextStep.reason.type === 'overdue'
                    ? t.more.coach.nextStepReasonOverdue(coach.nextStep.reason.daysSince)
                    : coach.nextStep.reason.type === 'weakest'
                      ? t.more.coach.nextStepReasonWeakest(
                          coach.nextStep.reason.avgConfidence.toFixed(1),
                        )
                      : coach.nextStep.reason.type === 'topic'
                        ? t.more.coach.nextStepReasonTopic(
                            coach.nextStep.reason.pct,
                            formatHrMin(coach.nextStep.reason.remainingMinutes, t.units),
                          )
                        : coach.nextStep.reason.type === 'exam'
                          ? t.more.coach.nextStepReasonExam(
                              coach.nextStep.reason.examName,
                              coach.nextStep.reason.daysLeft,
                            )
                          : t.more.coach.nextStepReasonSteady}
                </p>
                <div className="no-print mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onStartCoachTimer(
                        coach.nextStep!.recommendedMinutes,
                        coach.nextStep!.subject,
                      );
                      scrollToSection('timer');
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    <Play className="h-3 w-3" aria-hidden="true" />
                    {t.more.coach.startTimerCta}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickLog(coach.nextStep!.subject, coach.nextStep!.topic)
                    }
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-teal-700/30 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 transition-colors dark:border-teal-400/30 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-slate-800"
                  >
                    {t.more.coach.logStepCta}
                  </button>
                </div>
              </div>
            )}

            <dl className="divide-y divide-slate-100 dark:divide-slate-800">
              <CoachRow
                label={t.more.coach.todayVsAvgTitle}
                body={`${
                  coach.todayMinutes === 0
                    ? t.more.coach.todayZero(formatHours(coach.prevSixDayAvgMinutes, 1))
                    : coach.todayMinutes > coach.prevSixDayAvgMinutes
                      ? t.more.coach.todayHigher(
                          formatHours(coach.todayMinutes, 1),
                          formatHours(coach.prevSixDayAvgMinutes, 1),
                          coach.todayMinutes - coach.prevSixDayAvgMinutes,
                        )
                      : coach.todayMinutes < coach.prevSixDayAvgMinutes
                        ? t.more.coach.todayLower(
                            formatHours(coach.todayMinutes, 1),
                            formatHours(coach.prevSixDayAvgMinutes, 1),
                            coach.prevSixDayAvgMinutes - coach.todayMinutes,
                          )
                        : t.more.coach.todayEqual(formatHours(coach.todayMinutes, 1))
                } ${t.more.coach.yesterdayNote(formatHrMin(coach.yesterdayMinutes, t.units))} · ${t.more.coach.sevenDayAvgLabel(formatHrMin(coach.sevenDayAvgMinutes, t.units))} · ${t.more.coach.activeDayAvgLabel(formatHrMin(coach.activeDayAvgMinutes, t.units), coach.rolling7ActiveDays)}`}
              />

              {coach.weakest && (
                <CoachRow
                  label={t.more.coach.weakestTitle}
                  body={t.more.coach.weakestBody(
                    getSubjectLabel(coach.weakest.subject, lang),
                    coach.weakest.avgConfidence.toFixed(1),
                    formatHours(coach.weakest.totalMinutes, 1),
                    coach.weakest.avgConfidence <= 2.5 ? 60 : 45,
                  )}
                />
              )}

              {coach.strongest && (
                <CoachRow
                  label={t.more.coach.strongestTitle}
                  body={t.more.coach.strongestBody(
                    getSubjectLabel(coach.strongest.subject, lang),
                    coach.strongest.avgConfidence.toFixed(1),
                    formatHours(coach.strongest.totalMinutes, 1),
                  )}
                />
              )}

              <CoachRow
                label={t.more.coach.inactiveTitle}
                body={`${
                  coach.overdue.length > 0
                    ? t.more.coach.inactiveBody(
                        coach.overdue
                          .map((i) => `${getSubjectLabel(i.subject, lang)} (${i.daysSince}d)`)
                          .join(', '),
                        0,
                      )
                    : t.more.coach.inactiveClear(0)
                }${
                  coach.neverSubjects.length > 0
                    ? ` ${t.more.coach.unstudiedListNote(
                        coach.neverSubjects
                          .slice(0, 4)
                          .map((s) => getSubjectLabel(s, lang))
                          .join(', '),
                        Math.max(0, coach.neverSubjects.length - 4),
                      )}`
                    : ''
                }`}
              />

              <CoachRow
                label={t.more.coach.targetTitle}
                body={t.more.coach.targetBody(
                  formatHours(coach.recommendedTodayMinutes, 1),
                  coach.recommendedTodayMinutes,
                  coach.recommendationReason.type === 'remaining'
                    ? t.more.coach.reasonRemaining(
                        formatHours(coach.recommendationReason.remainingMinutes, 1),
                      )
                    : coach.recommendationReason.type === 'exam'
                      ? t.more.coach.reasonExam(
                          coach.recommendationReason.examName,
                          coach.recommendationReason.daysLeft,
                        )
                      : t.more.coach.reasonSteady,
                )}
              />

              {coach.spotlightTopic && (
                <CoachRow
                  label={t.more.coach.topicTitle}
                  body={t.more.coach.topicBody(
                    coach.spotlightTopic.topic,
                    getSubjectLabel(coach.spotlightTopic.subject, lang),
                    coach.spotlightTopic.remainingMinutes,
                    coach.spotlightTopic.pct,
                  )}
                />
              )}
            </dl>

            {/* Subject Time Share Breakdown */}
            {coach.subjectShareBreakdown.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {t.more.coach.shareTitle}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.more.coach.shareSubtitle}
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {coach.subjectShareBreakdown.map((item) => (
                    <div key={item.subject} className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {getSubjectLabel(item.subject, lang)}
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                          {formatHrMin(item.totalMinutes, t.units)} · {item.sharePct}% ·{' '}
                          {item.sessionCount > 0
                            ? `${item.avgConfidence.toFixed(1)}/5 (${item.sessionCount})`
                            : t.more.coach.unstudiedTag}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                        <div
                          className="h-full origin-left rounded-full bg-teal-700 transition-transform duration-300 dark:bg-teal-400"
                          style={{
                            transform: `scaleX(${
                              item.totalMinutes === 0 ? 0 : Math.max(0.03, Math.min(1, item.sharePct / 100))
                            })`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Confidence Trend Analysis & Study Recovery Tracker */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {t.more.coach.trendTitle}
                  </h3>
                  {coach.confidenceTrend.hasEnoughData && coach.confidenceTrend.overallDirection && (
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        coach.confidenceTrend.overallDirection === 'improving'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : coach.confidenceTrend.overallDirection === 'declining'
                            ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {coach.confidenceTrend.overallDirection === 'improving'
                        ? t.more.coach.trendDirImproving
                        : coach.confidenceTrend.overallDirection === 'declining'
                          ? t.more.coach.trendDirDeclining
                          : t.more.coach.trendDirSteady}
                    </span>
                  )}
                </div>

                {!coach.confidenceTrend.hasEnoughData ||
                coach.confidenceTrend.overallEarlierAvg === null ||
                coach.confidenceTrend.overallRecentAvg === null ||
                coach.confidenceTrend.overallDelta === null ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {t.more.coach.trendInsufficient}
                  </p>
                ) : (
                  <div className="mt-2 space-y-2.5">
                    <p className="text-xs leading-relaxed text-slate-700 tabular-nums dark:text-slate-300">
                      {t.more.coach.trendOverallSummary(
                        coach.confidenceTrend.overallEarlierAvg.toFixed(1),
                        coach.confidenceTrend.overallRecentAvg.toFixed(1),
                        `${coach.confidenceTrend.overallDelta >= 0 ? '+' : ''}${coach.confidenceTrend.overallDelta.toFixed(1)}`,
                      )}
                    </p>
                    {coach.confidenceTrend.subjectTrends.length > 0 && (
                      <div className="divide-y divide-slate-200/80 rounded-md border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
                        {coach.confidenceTrend.subjectTrends.slice(0, 6).map((st) => (
                          <div
                            key={st.subject}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                          >
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {getSubjectLabel(st.subject, lang)}
                            </span>
                            <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                              {st.earlierAvg.toFixed(1)} → {st.recentAvg.toFixed(1)} (
                              {st.delta >= 0 ? `+${st.delta.toFixed(1)}` : st.delta.toFixed(1)})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {t.more.coach.recoveryTitle}
                  </h3>
                  {coach.recoveryPlan.streakAtRisk && (
                    <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                      {t.more.coach.recoveryStreakRisk}
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-2 text-xs text-slate-700 tabular-nums dark:text-slate-300">
                  {coach.recoveryPlan.weeklyTargetMinutes > 0 ? (
                    coach.recoveryPlan.weeklyShortfallMinutes > 0 ? (
                      <p className="leading-relaxed">
                        {t.more.coach.recoveryShortfallSummary(
                          formatHrMin(coach.recoveryPlan.weeklyShortfallMinutes, t.units),
                          coach.recoveryPlan.suggestedSessionCount,
                          coach.recoveryPlan.suggestedBlockMinutes,
                          coach.recoveryPlan.remainingDays,
                        )}
                      </p>
                    ) : (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        {t.more.coach.recoveryOnTrack}
                      </p>
                    )
                  ) : (
                    <p className="text-slate-600 dark:text-slate-400">
                      {t.more.coach.recoveryNoWeeklyGoal}
                    </p>
                  )}

                  {coach.recoveryPlan.prioritySubjects.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {coach.recoveryPlan.prioritySubjects.map((item) => (
                        <div
                          key={`${item.subject}-${item.reason}`}
                          className="rounded-md border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#111827]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {getSubjectLabel(item.subject, lang)} ·{' '}
                                <span className="font-mono text-teal-700 dark:text-teal-400">
                                  {formatHrMin(item.recommendedMinutes, t.units)}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {item.reason === 'overdue'
                                  ? t.more.coach.recoveryReasonOverdue(item.daysSince ?? 2)
                                  : item.reason === 'low_confidence'
                                    ? t.more.coach.recoveryReasonLowConf(
                                        (item.avgConfidence ?? 2.5).toFixed(1),
                                      )
                                    : t.more.coach.recoveryReasonUnderAim}
                              </p>
                            </div>
                            <div className="no-print flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onQuickLog(item.subject)}
                                className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                {t.common.logAction}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onStartCoachTimer(item.recommendedMinutes, item.subject);
                                  scrollToSection('timer');
                                }}
                                className="rounded bg-teal-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                              >
                                {t.more.coach.recoveryTimerBtn}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Local Q&A (English & Bengali) */}
        <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <MessageSquare
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {t.more.coach.qaTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.more.coach.qaSubtitle}
                </p>
              </div>
            </div>
            {qaMessages.length > 0 && (
              <button
                type="button"
                onClick={() => setQaMessages([])}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              >
                {t.more.coach.qaClearBtn}
              </button>
            )}
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.more.coach.qaSuggestedLabel}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {suggestedCoachQuestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitCoachQuestion(prompt)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-600/40 hover:bg-teal-50/70 hover:text-teal-800 transition-colors dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-400/40 dark:hover:bg-teal-950/40 dark:hover:text-teal-300"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleQaSubmit}
            className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              placeholder={t.more.coach.qaPlaceholder}
              aria-label={t.more.coach.qaTitle}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            />
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceToggle}
                aria-label={t.more.coach.voiceMicAria}
                aria-pressed={voiceState === 'listening'}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  voiceState === 'listening'
                    ? 'border-rose-600 bg-rose-50 text-rose-700 dark:border-rose-400 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {voiceState === 'listening' ? (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="submit"
                disabled={!qaInput.trim()}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {t.more.coach.qaAskBtn}
              </button>
            </div>
          </form>

          {voiceState === 'listening' && (
            <p className="mt-1.5 text-xs font-medium text-rose-700 dark:text-rose-300" role="status">
              {t.more.coach.voiceListening}
            </p>
          )}
          {voiceState === 'unsupported' && (
            <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-300" role="status">
              {t.more.coach.voiceUnsupported}
            </p>
          )}
          {voiceState === 'error' && (
            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400" role="status">
              {t.more.coach.voiceError}
            </p>
          )}

          {qaMessages.length > 0 && (
            <div className="mt-4 space-y-3">
              {qaMessages.map((msg) => {
                const startTimerLabel =
                  msg.response.replyLang === 'bn'
                    ? 'টাইমার শুরু'
                    : lang === 'hi'
                      ? t.more.coach.qaQuickStartTimer
                      : 'Start Timer';
                const logSessionLabel =
                  msg.response.replyLang === 'bn'
                    ? 'সেশন লগ'
                    : lang === 'hi'
                      ? t.more.coach.qaQuickLog
                      : 'Log Session';
                const subjectOutLang: Language =
                  msg.response.replyLang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en';

                return (
                  <div
                    key={msg.id}
                    className="min-w-0 break-words rounded-lg border border-slate-200 bg-slate-50/75 p-4 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {t.more.coach.qaYouLabel}:{' '}
                      <span className="font-normal text-slate-800 dark:text-slate-200">
                        {msg.question}
                      </span>
                    </p>
                    <div className="mt-2.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                          {msg.response.replyLang === 'bn' ? 'স্টাডি কোচ' : t.more.coach.qaCoachLabel}
                        </p>
                        {msg.response.timeframeLabel && (
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {msg.response.timeframeLabel}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900 tabular-nums dark:text-slate-50">
                        {msg.response.summary}
                      </p>

                      {msg.response.bullets.length > 0 && (
                        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 tabular-nums dark:text-slate-200">
                          {msg.response.bullets.map((bullet, idx) => {
                            const dotClass =
                              bullet.tone === 'warn'
                                ? 'bg-rose-500 dark:bg-rose-400'
                                : bullet.tone === 'good'
                                  ? 'bg-emerald-500 dark:bg-emerald-400'
                                  : bullet.tone === 'info'
                                    ? 'bg-teal-600 dark:bg-teal-400'
                                    : 'bg-slate-400 dark:bg-slate-500';
                            return (
                              <li key={`${msg.id}-b-${idx}`} className="flex items-start gap-2">
                                <span
                                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                                  aria-hidden="true"
                                />
                                <span>
                                  {bullet.label && (
                                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                                      {bullet.label}:{' '}
                                    </span>
                                  )}
                                  {bullet.text}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {msg.response.nextStep && (
                        <p className="mt-2.5 rounded-md border border-teal-700/20 bg-teal-50/70 px-2.5 py-1.5 text-xs font-medium text-teal-900 dark:border-teal-400/20 dark:bg-teal-950/30 dark:text-teal-200">
                          {msg.response.nextStep}
                        </p>
                      )}

                      {msg.response.suggestedSubject && (
                        <div className="no-print mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onStartCoachTimer(
                                msg.response.suggestedMinutes ?? 45,
                                msg.response.suggestedSubject!,
                              );
                              scrollToSection('timer');
                            }}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                          >
                            <Play className="h-3 w-3" aria-hidden="true" />
                            {startTimerLabel} (
                            {getSubjectLabel(msg.response.suggestedSubject, subjectOutLang)})
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickLog(msg.response.suggestedSubject!)}
                            className="inline-flex min-h-[30px] items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {logSessionLabel}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Exam Countdown & 4. In-App Scheduled Reminders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          id="more-exams"
          className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-start gap-2.5">
            <CalendarClock
              className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.more.exams.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.more.exams.subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleExamSubmit} noValidate className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="exam-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.more.exams.nameLabel}
              </label>
              <input
                id="exam-name"
                type="text"
                value={examName}
                onChange={(e) => {
                  setExamName(e.target.value);
                  setExamError('');
                }}
                placeholder={t.more.exams.namePlaceholder}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="exam-date"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.exams.dateLabel}
                </label>
                <input
                  id="exam-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => {
                    setExamDate(e.target.value);
                    setExamError('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950"
              >
                {t.more.exams.addBtn}
              </button>
            </div>
            {examError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {examError}
              </p>
            )}
          </form>

          {sortedExams.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">{t.more.exams.empty}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {sortedExams.map((exam) => {
                const parts = computeExamCountdownParts(exam.date, clockNowMs, todayYmd);
                const statusClass = parts.isPast
                  ? 'text-slate-400 dark:text-slate-500'
                  : parts.calendarDaysLeft <= 7
                    ? 'text-rose-700 dark:text-rose-400'
                    : parts.calendarDaysLeft <= 30
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-teal-700 dark:text-teal-400';
                return (
                  <li key={exam.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {exam.name}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatShortDate(exam.date, lang, true)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <LiveExamCountdownText
                        examDate={exam.date}
                        t={t}
                        mode="more"
                        className={`font-mono text-xs font-semibold tabular-nums ${statusClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        aria-label={t.common.delete}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          id="more-reminders"
          className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-start gap-2.5">
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.more.reminders.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.more.reminders.subtitle}
              </p>
            </div>
          </div>

          {/* Browser Notifications Controls */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/75 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {t.more.reminders.browserNotifTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.more.reminders.browserNotifSub}
                </p>
              </div>
              <span
                className={`shrink-0 text-[11px] font-semibold ${
                  notifPermission === 'granted'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : notifPermission === 'denied' || notifPermission === 'unsupported'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {notifPermission === 'granted'
                  ? t.more.reminders.browserNotifStatusGranted
                  : notifPermission === 'denied'
                    ? t.more.reminders.browserNotifStatusDenied
                    : notifPermission === 'unsupported'
                      ? t.more.reminders.browserNotifStatusUnsupported
                      : t.more.reminders.browserNotifStatusDefault}
              </span>
            </div>

            {notifPermission === 'unsupported' ? (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                {t.more.reminders.browserNotifUnsupportedMsg}
              </p>
            ) : notifPermission === 'denied' ? (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">
                {t.more.reminders.browserNotifDeniedMsg}
              </p>
            ) : browserNotificationsActive ? (
              <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
                {t.more.reminders.browserNotifEnabledMsg}
              </p>
            ) : null}

            {isEmbeddedIframe && (
              <p className="mt-2 rounded-md border border-slate-200 bg-white/80 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                {t.more.reminders.iframeNotice}
              </p>
            )}

            <div className="no-print mt-3 flex flex-wrap items-center gap-2">
              {notifPermission !== 'unsupported' && notifPermission !== 'denied' && (
                <button
                  type="button"
                  onClick={async () => {
                    await onToggleBrowserNotifications();
                    setNotifPermTick((prev) => prev + 1);
                  }}
                  className={`inline-flex min-h-[34px] items-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    browserNotificationsActive
                      ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      : 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950'
                  }`}
                >
                  {browserNotificationsActive
                    ? t.more.reminders.browserNotifDisableBtn
                    : t.more.reminders.browserNotifEnableBtn}
                </button>
              )}

              <button
                type="button"
                disabled={notifPermission === 'unsupported'}
                onClick={async () => {
                  await onSendTestNotification();
                  setNotifPermTick((prev) => prev + 1);
                }}
                className="inline-flex min-h-[34px] items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.more.reminders.browserNotifTestBtn}
              </button>
            </div>
          </div>

          <form onSubmit={handleReminderSubmit} noValidate className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="rem-subject"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.reminders.subjectLabel}
                </label>
                <select
                  id="rem-subject"
                  value={remSubject}
                  onChange={(e) => {
                    setRemSubject(e.target.value);
                    setRemSuccess('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                >
                  {activeSubjects.map((s) => (
                    <option key={s} value={s}>
                      {getSubjectLabel(s, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="rem-note"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.reminders.noteLabel}
                </label>
                <input
                  id="rem-note"
                  type="text"
                  value={remNote}
                  onChange={(e) => {
                    setRemNote(e.target.value);
                    setRemSuccess('');
                  }}
                  placeholder={t.more.reminders.notePlaceholder}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
            </div>

            {/* Quick 1-tap date & time presets */}
            <div className="no-print flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.more.reminders.quickPresetsLabel}:
              </span>
              {(
                [
                  ['today', t.more.reminders.presetToday],
                  ['tomorrow', t.more.reminders.presetTomorrow],
                  ['+15m', '+15m'],
                  ['+30m', '+30m'],
                  ['+1h', '+1h'],
                  ['18:00', '18:00'],
                  ['20:00', '20:00'],
                ] as const
              ).map(([presetKey, label]) => {
                const isActive =
                  (presetKey === 'today' && remDate === todayYmd) ||
                  (presetKey === 'tomorrow' && remDate === addDaysYmd(todayYmd, 1)) ||
                  ((presetKey === '18:00' || presetKey === '20:00') && remTime === presetKey);
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => applyReminderPreset(presetKey)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                      isActive
                        ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-4">
                <label
                  htmlFor="rem-date"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.reminders.dateLabel}
                </label>
                <input
                  id="rem-date"
                  type="date"
                  value={remDate}
                  onChange={(e) => {
                    setRemDate(e.target.value);
                    setRemError('');
                    setRemSuccess('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="rem-time"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.reminders.timeLabel}
                </label>
                <input
                  id="rem-time"
                  type="time"
                  value={remTime}
                  onChange={(e) => {
                    setRemTime(e.target.value);
                    setRemError('');
                    setRemSuccess('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="rem-repeat"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.more.reminders.repeatLabel}
                </label>
                <select
                  id="rem-repeat"
                  value={String(remRepeat)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (n === 0 || n === 15 || n === 30 || n === 60) {
                      setRemRepeat(n);
                    }
                    setRemSuccess('');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                >
                  <option value="15">{t.more.reminders.repeatOptions['15']}</option>
                  <option value="30">{t.more.reminders.repeatOptions['30']}</option>
                  <option value="60">{t.more.reminders.repeatOptions['60']}</option>
                  <option value="0">{t.more.reminders.repeatOptions['0']}</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="min-h-[40px] w-full rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950"
                >
                  {t.more.reminders.addBtn}
                </button>
              </div>
            </div>
            {remError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {remError}
              </p>
            )}
            {remSuccess && (
              <p
                role="status"
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300"
              >
                {remSuccess}
              </p>
            )}
          </form>

          {sortedReminders.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              {t.more.reminders.empty}
            </p>
          ) : (
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              {activeReminders.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t.more.reminders.activeScheduledHeading} ({activeReminders.length})
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeReminders.map(({ item: rem, status }) => {
                      const snoozed = isReminderSnoozed(rem, clockNowMs);
                      const repeatKey = String(rem.repeatMinutes ?? 15) as
                        | '0'
                        | '15'
                        | '30'
                        | '60';
                      const statusText = snoozed
                        ? t.more.reminders.snoozedBadge
                        : status === 'due'
                          ? t.more.reminders.statusMissedDue
                          : status === 'up_next_today'
                            ? t.more.reminders.statusUpNextToday
                            : t.more.reminders.statusUpcoming;
                      const statusClass = snoozed
                        ? 'font-semibold text-amber-700 dark:text-amber-400'
                        : status === 'due'
                          ? 'font-semibold text-rose-700 dark:text-rose-400'
                          : status === 'up_next_today'
                            ? 'font-semibold text-teal-700 dark:text-teal-400'
                            : 'text-slate-500 dark:text-slate-400';

                      return (
                        <li
                          key={rem.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                              {getSubjectLabel(rem.subject, lang)}
                              {rem.note ? ` · ${rem.note}` : ''}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                              {formatShortDate(rem.date, lang, true)} · {rem.time} ·{' '}
                              {t.more.reminders.repeatOptions[repeatKey]} ·{' '}
                              <span className={statusClass}>{statusText}</span>
                            </p>
                          </div>
                          <div className="no-print flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onQuickLog(rem.subject, rem.note || undefined)}
                              className="inline-flex min-h-[30px] items-center rounded bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
                            >
                              {t.more.reminders.logNowBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleReminderDone(rem.id)}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              {t.more.reminders.markDone}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteReminder(rem.id)}
                              aria-label={t.common.delete}
                              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {completedReminders.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t.more.reminders.completedHeading} ({completedReminders.length})
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {completedReminders.map((rem) => {
                      const repeatKey = String(rem.repeatMinutes ?? 15) as
                        | '0'
                        | '15'
                        | '30'
                        | '60';
                      return (
                        <li
                          key={rem.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-400 line-through dark:text-slate-500">
                              {getSubjectLabel(rem.subject, lang)}
                              {rem.note ? ` · ${rem.note}` : ''}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                              {formatShortDate(rem.date, lang, true)} · {rem.time} ·{' '}
                              {t.more.reminders.repeatOptions[repeatKey]} ·{' '}
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {t.more.reminders.statusDone}
                              </span>
                            </p>
                          </div>
                          <div className="no-print flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleReminderDone(rem.id)}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              {t.more.reminders.markUndone}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteReminder(rem.id)}
                              aria-label={t.common.delete}
                              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* 5. Stream & Subject Manager */}
      <section
        id="more-stream"
        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.streams.managerTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.streams.managerSub}</p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums dark:text-teal-400">
            {t.streams.activeCount(activeSubjects.length)}
          </span>
        </div>

        {/* Preset Streams */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {STREAM_LIST.map((profileId) => {
            const active = state.streamProfile === profileId;
            return (
              <button
                key={profileId}
                type="button"
                onClick={() => onSetStreamProfile(profileId)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  active
                    ? 'border-teal-700 bg-teal-50/75 dark:border-teal-400 dark:bg-teal-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                  {t.streams.profiles[profileId].name}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {t.streams.profiles[profileId].desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Unified Subject Toggle Pills (Built-in + Custom) */}
        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.streams.toggleSubjectsLabel}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEFAULT_SUBJECT_IDS.map((subj) => {
              const visible = isSubjectVisible(subj, state);
              return (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={visible}
                  onClick={() => onToggleHiddenSubject(subj)}
                  className={`min-h-[34px] rounded-full border px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    visible
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {getSubjectLabel(subj, lang)}
                </button>
              );
            })}

            {state.customSubjects.map((subj) => {
              const visible = isSubjectVisible(subj, state);
              return (
                <div
                  key={subj}
                  className={`inline-flex min-h-[34px] items-center overflow-hidden rounded-full border text-xs font-medium transition-colors ${
                    visible
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={visible}
                    onClick={() => onToggleHiddenSubject(subj)}
                    className="h-full py-1 pl-3.5 pr-1.5 whitespace-nowrap"
                  >
                    {subj}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomSubject(subj)}
                    aria-label={t.streams.removeCustomAria(subj)}
                    className={`mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                      visible
                        ? 'text-white/80 hover:bg-white/20 hover:text-white dark:text-slate-950/75 dark:hover:bg-slate-950/15 dark:hover:text-slate-950'
                        : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400'
                    }`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddCustomSubjectSubmit} noValidate className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={customSubInput}
              onChange={(e) => {
                setCustomSubInput(e.target.value);
                setCustomSubError('');
              }}
              placeholder={t.streams.addCustomPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 sm:max-w-xs"
            />
            <button
              type="submit"
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.streams.addCustomBtn}
            </button>
          </form>
          {customSubError && (
            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {customSubError}
            </p>
          )}
        </div>
      </section>

      {/* 6. Data Portability, Workload Guardrail & Danger Zone */}
      <section
        id="more-data"
        className="no-print scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6"
      >
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.more.data.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.more.data.subtitle}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.more.data.themeLabel}
            </span>
            <div className="mt-1.5 inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onSetTheme('light')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                {t.header.lightMode}
              </button>
              <button
                type="button"
                onClick={() => onSetTheme('dark')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                {t.header.darkMode}
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.more.data.languageLabel}
            </span>
            <div className="mt-1.5 inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  ['en', 'English'],
                  ['bn', 'বাংলা'],
                  ['hi', 'हिन्दी'],
                ] as Array<[Language, string]>
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onSetLanguage(code)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    lang === code
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Workload Guardrail Setting */}
        <form
          onSubmit={handleSaveCap}
          className="mt-5 flex flex-col gap-3 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {t.more.prefs.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.more.prefs.subtitle} ·{' '}
              <span className="font-mono">{t.more.prefs.dailyCapHint(capNumeric * 7)}</span>
            </p>
          </div>
          <div className="flex items-end gap-2 shrink-0">
            <div>
              <label
                htmlFor="soft-cap-hours"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400"
              >
                {t.more.prefs.dailyCapLabel}
              </label>
              <input
                id="soft-cap-hours"
                type="number"
                min="1"
                max="24"
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                className="mt-1 w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            </div>
            <button
              type="submit"
              className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {t.more.prefs.saveCapBtn}
            </button>
          </div>
        </form>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.more.data.exportJson}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {t.more.data.importJson}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {t.more.data.exportCsv}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            {t.more.data.printSummary}
          </button>

          <button
            type="button"
            onClick={() => {
              if (state.sessions.length === 0) {
                onLoadSample();
              } else {
                setConfirmSample(true);
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-teal-700/40 bg-teal-50/60 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 transition-colors dark:border-teal-400/40 dark:bg-teal-950/30 dark:text-teal-300"
          >
            {t.more.data.loadSample}
          </button>
        </div>

        {confirmSample && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-xs dark:border-slate-700 dark:bg-slate-900">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {t.more.data.confirmLoadSample}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onLoadSample();
                  setConfirmSample(false);
                }}
                className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors"
              >
                {t.common.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmSample(false)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        )}

        {importError && (
          <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {importError}
          </p>
        )}

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          {t.more.data.localOnlyNote}
        </p>

        {/* Separated Danger Zone with explicit confirmation & local undo recovery */}
        <div className="no-print mt-6 rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/70 dark:bg-rose-950/20 sm:p-5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                {t.more.data.dangerZoneTitle}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-rose-800/90 dark:text-rose-300/90">
                {t.more.data.dangerZoneSubtitle}
              </p>
            </div>
          </div>

          {resetBackup && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rose-200/80 pt-4 dark:border-rose-900/60">
              <p className="text-xs font-medium text-slate-700 tabular-nums dark:text-slate-200">
                {t.more.data.undoResetMeta(
                  resetBackup.state.sessions.length,
                  formatBackupTimestamp(resetBackup.savedAt, lang),
                )}
              </p>
              <button
                type="button"
                onClick={onUndoReset}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-teal-700 bg-white px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 transition-colors dark:border-teal-500/60 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-teal-950/40"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.more.data.undoResetBtn}
              </button>
            </div>
          )}

          <div className="mt-4 border-t border-rose-200/80 pt-4 dark:border-rose-900/60">
            {!resetPanelOpen ? (
              <button
                type="button"
                onClick={() => {
                  setResetAcknowledged(false);
                  setResetPanelOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.more.data.resetAll}
              </button>
            ) : (
              <div className="space-y-3 rounded-lg border border-rose-300/90 bg-white p-3.5 dark:border-rose-800/80 dark:bg-slate-900">
                <p className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                  {t.more.data.confirmResetAll}
                </p>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={resetAcknowledged}
                    onChange={(event) => setResetAcknowledged(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-rose-600 focus:ring-rose-500 dark:border-slate-600 dark:bg-slate-800"
                  />
                  <span className="leading-snug">{t.more.data.resetAckLabel}</span>
                </label>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={!resetAcknowledged}
                    onClick={() => {
                      onResetAll();
                      setResetPanelOpen(false);
                      setResetAcknowledged(false);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t.more.data.confirmResetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResetPanelOpen(false);
                      setResetAcknowledged(false);
                    }}
                    className="inline-flex min-h-[38px] items-center rounded-md border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function CoachRow({ label, body }: { label: string; body: string }) {
  return (
    <div className="py-3">
      <dt className="text-xs font-semibold text-teal-800 dark:text-teal-400">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{body}</dd>
    </div>
  );
}
