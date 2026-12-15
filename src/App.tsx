import {
  Bell,
  Home,
  Info,
  MoreHorizontal,
  Moon,
  PenSquare,
  Plus,
  Search,
  Sun,
  Target,
  Timer,
  Undo2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AimTab } from './components/AimTab';
import { DashboardTab } from './components/DashboardTab';
import { LogTab } from './components/LogTab';
import { MoreTab } from './components/MoreTab';
import { SearchTab } from './components/SearchTab';
import { getDefaultHiddenForStream, getSubjectLabel } from './constants/subjects';
import { TRANSLATIONS } from './i18n/translations';
import type {
  DashboardRange,
  Language,
  LogPrefill,
  ReminderRepeatMinutes,
  StreamProfileId,
  StudyAppState,
  StudySession,
  TabId,
  ThemeMode,
  TimerState,
  ToastKind,
  ToastMessage,
} from './types/study';
import { computeGamification } from './utils/analytics';
import {
  formatTimerClock,
  getReminderStatus,
  getTodayYmd,
  isReminderSatisfiedBySession,
  isReminderSnoozed,
  isValidYmd,
} from './utils/dates';
import {
  clearNotifiedReminderKeyForReminder,
  getBrowserNotificationPermission,
  getReminderLastNotifiedMs,
  markReminderNotifiedNow,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
  shouldRepeatReminderNotification,
} from './utils/notifications';
import {
  createEmptyState,
  createSampleState,
} from './utils/sampleData';
import {
  STATE_STORAGE_KEY,
  clearResetBackup,
  createDefaultTimerState,
  exportSessionsAsCsv,
  exportStateAsJson,
  hasAnyUserData,
  loadInitialState,
  loadResetBackup,
  loadTimerState,
  persistState,
  persistTimerState,
  resetAppStorageKeysOnly,
  saveResetBackup,
  validateAndNormalizeState,
  type ResetBackupSnapshot,
} from './utils/storage';

const TAB_ITEMS: Array<{ id: TabId; icon: typeof Home }> = [
  { id: 'dashboard', icon: Home },
  { id: 'aim', icon: Target },
  { id: 'log', icon: PenSquare },
  { id: 'search', icon: Search },
  { id: 'more', icon: MoreHorizontal },
];

const LANG_OPTIONS: Array<{ code: Language; short: string }> = [
  { code: 'en', short: 'EN' },
  { code: 'bn', short: 'বাংলা' },
  { code: 'hi', short: 'हिन्दी' },
];

function playCompletionTone() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // Ignore autoplay restrictions cleanly
  }
}

export default function App() {
  const [state, setState] = useState<StudyAppState>(() => loadInitialState());
  const [timer, setTimer] = useState<TimerState>(() => loadTimerState());
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [todayYmd, setTodayYmd] = useState<string>(() => getTodayYmd());
  const [clockNowMs, setClockNowMs] = useState<number>(() => Date.now());
  const [dashboardRange, setDashboardRange] = useState<DashboardRange>('7d');
  const [dashboardPickedDate, setDashboardPickedDate] = useState<string>(() => getTodayYmd());
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [logPrefill, setLogPrefill] = useState<LogPrefill | null>(null);
  const [reminderPrefill, setReminderPrefill] = useState<{
    subject: string;
    note?: string;
    date?: string;
    token: number;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [resetBackup, setResetBackup] = useState<ResetBackupSnapshot | null>(() => loadResetBackup());
  const [undoBannerDismissed, setUndoBannerDismissed] = useState(false);
  const [deletedSessionBackup, setDeletedSessionBackup] = useState<{
    session: StudySession;
    expiresAt: number;
  } | null>(null);
  const [deleteUndoSecondsLeft, setDeleteUndoSecondsLeft] = useState(0);
  const [moreSectionTarget, setMoreSectionTarget] = useState<
    'timer' | 'coach' | 'exams' | 'reminders' | null
  >(null);
  const [xpRuleOpen, setXpRuleOpen] = useState(false);

  const lang = state.language;
  const theme = state.theme;
  const t = TRANSLATIONS[lang];

  const pushToast = useCallback((text: string, kind: ToastKind = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  // Sync theme attribute on <html> and language attribute
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = lang;
  }, [theme, lang]);

  // Persist app state automatically to localStorage
  useEffect(() => {
    persistState(state);
  }, [state]);

  // Persist timer state automatically to localStorage
  useEffect(() => {
    persistTimerState(timer);
  }, [timer]);

  // Persistent reminder auto-check engine: runs on mount/DOMContentLoaded, visibilitychange, focus, online, storage, and every 30s
  const notifCheckLockRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const syncClock = () => {
      const current = getTodayYmd();
      setTodayYmd((prev) => (prev === current ? prev : current));
      setClockNowMs(Date.now());
    };
    syncClock();
    const id = window.setInterval(syncClock, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STATE_STORAGE_KEY) {
        setState(loadInitialState());
        syncClock();
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', syncClock);
    }
    window.addEventListener('focus', syncClock);
    window.addEventListener('online', syncClock);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('DOMContentLoaded', syncClock);
      window.removeEventListener('focus', syncClock);
      window.removeEventListener('online', syncClock);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Timestamp-accurate timer & live break ticker
  const isBreakActive = timer.status === 'paused' && timer.breakStartedAtMs !== null;
  useEffect(() => {
    if (timer.status !== 'running' && !isBreakActive) return;
    setClockNowMs(Date.now());
    const id = window.setInterval(() => {
      setClockNowMs(Date.now());
    }, 250);
    const onVisChange = () => setClockNowMs(Date.now());
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [timer.status, isBreakActive]);

  const timerElapsedMs =
    timer.status === 'running' && timer.startedAtMs !== null
      ? timer.accumulatedMs + Math.max(0, clockNowMs - timer.startedAtMs)
      : timer.accumulatedMs;

  // Auto-finish countdown accurately even after returning from a background tab
  useEffect(() => {
    if (
      timer.status === 'running' &&
      timer.mode !== 'stopwatch' &&
      timerElapsedMs >= timer.targetMs &&
      !timer.completedNotified
    ) {
      setTimer((prev) => ({
        ...prev,
        status: 'paused',
        startedAtMs: null,
        accumulatedMs: prev.targetMs,
        breakStartedAtMs: null,
        completedNotified: true,
      }));
      playCompletionTone();
      pushToast(t.toasts.timerDone, 'info');
      if (state.browserNotificationsEnabled && getBrowserNotificationPermission() === 'granted') {
        void sendBrowserNotification({
          title: t.brand,
          body: t.toasts.timerDone,
          tag: 'studysprint-timer-done',
        });
      }
    }
  }, [
    timer.status,
    timer.mode,
    timer.targetMs,
    timer.completedNotified,
    timerElapsedMs,
    pushToast,
    t.toasts.timerDone,
    state.browserNotificationsEnabled,
    t.brand,
  ]);

  const gamification = useMemo(
    () => computeGamification(state, todayYmd),
    [state, todayYmd],
  );

  // Strict local date+time comparison; clears automatically once logged or snoozed
  const dueReminders = useMemo(() => {
    return state.reminders.filter(
      (rem) =>
        !rem.done &&
        !rem.dismissed &&
        !isReminderSnoozed(rem, clockNowMs) &&
        getReminderStatus(rem, clockNowMs, todayYmd) === 'due' &&
        !isReminderSatisfiedBySession(rem, state.sessions, todayYmd),
    );
  }, [state.reminders, state.sessions, clockNowMs, todayYmd]);

  // Repeat browser notifications on configured interval until the user logs a session or marks Done
  useEffect(() => {
    if (!state.browserNotificationsEnabled) return;
    if (getBrowserNotificationPermission() !== 'granted') return;
    if (dueReminders.length === 0) return;
    let cancelled = false;
    void (async () => {
      const now = Date.now();
      for (const rem of dueReminders) {
        if (cancelled) break;
        const key = `${rem.id}:${rem.date}:${rem.time}`;
        if (notifCheckLockRef.current.has(key)) continue;
        const lastSentMs = getReminderLastNotifiedMs(key);
        if (!shouldRepeatReminderNotification(rem.repeatMinutes, lastSentMs, now)) continue;
        notifCheckLockRef.current.add(key);
        try {
          const subjectLabel = getSubjectLabel(rem.subject, lang);
          const body = `${t.reminderBanner.overdueMessage(subjectLabel, rem.time)}${rem.note ? ` · ${rem.note}` : ''}`;
          const res = await sendBrowserNotification({
            title: `${t.brand} · ${t.reminderBanner.duePrefix}`,
            body,
            tag: `studysprint-rem-${rem.id}`,
          });
          if (res.sent) {
            markReminderNotifiedNow(key, Date.now());
          }
        } finally {
          notifCheckLockRef.current.delete(key);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    dueReminders,
    clockNowMs,
    lang,
    state.browserNotificationsEnabled,
    t.brand,
    t.reminderBanner,
  ]);

  // Scroll to requested More subsection when navigated from Dashboard shortcuts
  useEffect(() => {
    if (activeTab !== 'more' || !moreSectionTarget) return;
    const targetId = `more-${moreSectionTarget}`;
    const timerId = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setMoreSectionTarget(null);
    }, 60);
    return () => window.clearTimeout(timerId);
  }, [activeTab, moreSectionTarget]);

  // 30-second countdown & auto-expiry for Undo Delete
  useEffect(() => {
    if (!deletedSessionBackup) {
      setDeleteUndoSecondsLeft(0);
      return;
    }
    const tick = () => {
      const remMs = deletedSessionBackup.expiresAt - Date.now();
      if (remMs <= 0) {
        setDeletedSessionBackup(null);
        setDeleteUndoSecondsLeft(0);
      } else {
        setDeleteUndoSecondsLeft(Math.ceil(remMs / 1000));
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [deletedSessionBackup]);

  const handleSetTheme = (nextTheme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme: nextTheme }));
  };

  const handleToggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleSetLanguage = (nextLang: Language) => {
    setState((prev) => ({ ...prev, language: nextLang }));
  };

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickLog = (subject: string, topic?: string, dateYmd?: string) => {
    setEditingSession(null);
    setLogPrefill({
      subject,
      topic,
      date: dateYmd && isValidYmd(dateYmd) ? dateYmd : undefined,
      token: Date.now(),
    });
    handleNavigate('log');
  };

  const handleSetReminderFromAim = (payload: {
    subject: string;
    topic?: string;
    startDate?: string;
  }) => {
    const targetDate =
      payload.startDate && isValidYmd(payload.startDate) && payload.startDate >= todayYmd
        ? payload.startDate
        : todayYmd;
    setReminderPrefill({
      subject: payload.subject,
      note: payload.topic ?? '',
      date: targetDate,
      token: Date.now(),
    });
    setMoreSectionTarget('reminders');
    setActiveTab('more');
  };

  const handleSaveSession = (payload: {
    id?: string;
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
  }) => {
    const now = Date.now();
    if (payload.id) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                date: payload.date,
                subject: payload.subject,
                topic: payload.topic,
                minutes: payload.minutes,
                confidence: payload.confidence,
                updatedAt: now,
              }
            : item,
        ),
      }));
      setEditingSession(null);
      pushToast(t.toasts.sessionUpdated, 'success');
    } else {
      const created: StudySession = {
        id: crypto.randomUUID(),
        date: payload.date,
        subject: payload.subject,
        topic: payload.topic,
        minutes: payload.minutes,
        confidence: payload.confidence,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        isSampleData: false,
        sessions: [created, ...prev.sessions],
      }));
      pushToast(
        t.toasts.sessionAdded(getSubjectLabel(payload.subject, lang), payload.minutes),
        'success',
      );
    }
  };

  const handleDeleteSession = (id: string) => {
    const target = state.sessions.find((item) => item.id === id);
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((item) => item.id !== id),
    }));
    if (editingSession?.id === id) {
      setEditingSession(null);
    }
    if (target) {
      setDeletedSessionBackup({
        session: target,
        expiresAt: Date.now() + 30_000,
      });
      setDeleteUndoSecondsLeft(30);
    }
    pushToast(t.toasts.sessionDeleted, 'info');
  };

  const handleUndoDeleteSession = () => {
    if (!deletedSessionBackup) return;
    if (Date.now() > deletedSessionBackup.expiresAt) {
      setDeletedSessionBackup(null);
      setDeleteUndoSecondsLeft(0);
      return;
    }
    const restored = deletedSessionBackup.session;
    setState((prev) => {
      if (prev.sessions.some((s) => s.id === restored.id)) return prev;
      return {
        ...prev,
        isSampleData: false,
        sessions: [restored, ...prev.sessions],
      };
    });
    setDeletedSessionBackup(null);
    setDeleteUndoSecondsLeft(0);
    pushToast(
      t.toasts.sessionRestored(getSubjectLabel(restored.subject, lang), restored.minutes),
      'success',
    );
  };

  const handleStartEditFromAnywhere = (session: StudySession) => {
    setEditingSession(session);
    setActiveTab('log');
  };

  const handleSaveWeeklyGoal = (minutes: number) => {
    const clamped = Math.max(0, Math.min(10080, Math.round(minutes)));
    setState((prev) => ({
      ...prev,
      weeklyGoalMinutes: clamped,
    }));
    if (clamped > 0) {
      pushToast(t.toasts.weeklyGoalSaved(Number((clamped / 60).toFixed(1))), 'success');
    } else {
      pushToast(t.toasts.weeklyGoalCleared, 'info');
    }
  };

  const handleAddCustomSubject = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    setState((prev) => {
      const exists = prev.customSubjects.some((s) => s.trim().toLowerCase() === key);
      return {
        ...prev,
        customSubjects: exists ? prev.customSubjects : [...prev.customSubjects, cleaned],
        hiddenSubjects: prev.hiddenSubjects.filter((h) => h.trim().toLowerCase() !== key),
      };
    });
    pushToast(t.toasts.customSubjectAdded(cleaned), 'success');
  };

  const handleRemoveCustomSubject = (name: string) => {
    const key = name.trim().toLowerCase();
    setState((prev) => ({
      ...prev,
      customSubjects: prev.customSubjects.filter((s) => s.trim().toLowerCase() !== key),
      hiddenSubjects: prev.hiddenSubjects.filter((h) => h.trim().toLowerCase() !== key),
    }));
    pushToast(t.toasts.customSubjectRemoved(name), 'info');
  };

  const handleApplyStream = (stream: StreamProfileId) => {
    setState((prev) => ({
      ...prev,
      streamProfile: stream,
      hiddenSubjects: getDefaultHiddenForStream(stream),
      onboardingDismissed: true,
    }));
    pushToast(t.toasts.streamUpdated(t.streams.profiles[stream].name), 'success');
  };

  const handleDismissOnboarding = () => {
    setState((prev) => ({ ...prev, onboardingDismissed: true }));
  };

  const handleToggleHiddenSubject = (subject: string) => {
    setState((prev) => {
      const key = subject.trim().toLowerCase();
      const exists = prev.hiddenSubjects.some((h) => h.trim().toLowerCase() === key);
      const nextHidden = exists
        ? prev.hiddenSubjects.filter((h) => h.trim().toLowerCase() !== key)
        : [...prev.hiddenSubjects, subject];
      return {
        ...prev,
        streamProfile: 'custom',
        hiddenSubjects: nextHidden,
        onboardingDismissed: true,
      };
    });
  };

  const handleSetDailySoftCapHours = (hours: number) => {
    const clamped = Math.max(1, Math.min(24, Math.round(hours)));
    setState((prev) => ({ ...prev, dailySoftCapHours: clamped }));
    pushToast(t.toasts.prefsSaved, 'success');
  };

  const handleSaveUnifiedAim = (aim: {
    editingKind?: 'subject' | 'topic';
    editingId?: string;
    subject: string;
    topic?: string;
    targetMinutes: number;
    startDate?: string;
    endDate?: string;
  }) => {
    const cleanedTopic = aim.topic?.trim() ?? '';
    const isTopic = cleanedTopic.length > 0;
    const preferredUnit: 'minutes' | 'hours' = aim.targetMinutes % 60 === 0 ? 'hours' : 'minutes';

    if (isTopic) {
      if (aim.editingId && aim.editingKind === 'topic') {
        setState((prev) => ({
          ...prev,
          topicAims: prev.topicAims.map((item) =>
            item.id === aim.editingId
              ? {
                  ...item,
                  subject: aim.subject,
                  topic: cleanedTopic,
                  targetMinutes: aim.targetMinutes,
                  startDate: aim.startDate,
                  endDate: aim.endDate,
                  preferredUnit,
                }
              : item,
          ),
        }));
        pushToast(t.toasts.topicAimUpdated, 'success');
      } else {
        setState((prev) => ({
          ...prev,
          subjectAims:
            aim.editingId && aim.editingKind === 'subject'
              ? prev.subjectAims.filter((a) => a.id !== aim.editingId)
              : prev.subjectAims,
          topicAims: [
            ...prev.topicAims,
            {
              id: crypto.randomUUID(),
              subject: aim.subject,
              topic: cleanedTopic,
              targetMinutes: aim.targetMinutes,
              ...(aim.startDate ? { startDate: aim.startDate } : {}),
              ...(aim.endDate ? { endDate: aim.endDate } : {}),
              preferredUnit,
              createdAt: Date.now(),
            },
          ],
        }));
        pushToast(aim.editingId ? t.toasts.topicAimUpdated : t.toasts.topicAimSaved, 'success');
      }
      return;
    }

    if (aim.editingId && aim.editingKind === 'subject') {
      setState((prev) => ({
        ...prev,
        subjectAims: prev.subjectAims.map((item) =>
          item.id === aim.editingId
            ? {
                ...item,
                subject: aim.subject,
                targetMinutes: aim.targetMinutes,
                startDate: aim.startDate,
                endDate: aim.endDate,
              }
            : item,
        ),
      }));
      pushToast(t.toasts.subjectAimUpdated, 'success');
    } else {
      setState((prev) => ({
        ...prev,
        topicAims:
          aim.editingId && aim.editingKind === 'topic'
            ? prev.topicAims.filter((a) => a.id !== aim.editingId)
            : prev.topicAims,
        subjectAims: [
          ...prev.subjectAims,
          {
            id: crypto.randomUUID(),
            subject: aim.subject,
            targetMinutes: aim.targetMinutes,
            ...(aim.startDate ? { startDate: aim.startDate } : {}),
            ...(aim.endDate ? { endDate: aim.endDate } : {}),
            createdAt: Date.now(),
          },
        ],
      }));
      pushToast(aim.editingId ? t.toasts.subjectAimUpdated : t.toasts.subjectAimSaved, 'success');
    }
  };

  const handleDeleteSubjectAim = (id: string) => {
    setState((prev) => ({
      ...prev,
      subjectAims: prev.subjectAims.filter((a) => a.id !== id),
    }));
    pushToast(t.toasts.subjectAimDeleted, 'info');
  };

  const handleDeleteTopicAim = (id: string) => {
    setState((prev) => ({
      ...prev,
      topicAims: prev.topicAims.filter((a) => a.id !== id),
    }));
    pushToast(t.toasts.topicAimDeleted, 'info');
  };

  const handleSendTimerToLog = (
    minutes: number,
    subject: string,
    roundedUpFromSubMinute: boolean,
  ) => {
    setEditingSession(null);
    setLogPrefill({
      subject: subject || undefined,
      minutes: String(minutes),
      token: Date.now(),
    });
    handleNavigate('log');
    pushToast(
      roundedUpFromSubMinute ? t.toasts.timerSentRoundedMin : t.toasts.timerSent(minutes),
      'info',
    );
  };

  const handleStartCoachTimer = (minutes: number, subject: string) => {
    const clamped = Math.max(1, Math.min(360, Math.round(minutes)));
    setTimer({
      mode: clamped === 25 ? 'pomodoro' : clamped === 45 ? 'deep' : 'custom',
      status: 'running',
      startedAtMs: Date.now(),
      accumulatedMs: 0,
      breakStartedAtMs: null,
      breakAccumulatedMs: 0,
      customMinutes: String(clamped),
      targetMs: clamped * 60 * 1000,
      subject,
      completedNotified: false,
    });
  };

  const handleStartFocusTimer = (minutes: number, subject: string) => {
    handleStartCoachTimer(minutes, subject);
    setMoreSectionTarget('timer');
    setActiveTab('more');
  };

  const handleAddExam = (name: string, date: string) => {
    setState((prev) => ({
      ...prev,
      exams: [...prev.exams, { id: crypto.randomUUID(), name, date, createdAt: Date.now() }],
    }));
    pushToast(t.toasts.examAdded, 'success');
  };

  const handleDeleteExam = (id: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== id),
    }));
    pushToast(t.toasts.examDeleted, 'info');
  };

  const handleAddReminder = (payload: {
    subject: string;
    note: string;
    date: string;
    time: string;
    repeatMinutes: ReminderRepeatMinutes;
  }) => {
    setState((prev) => ({
      ...prev,
      reminders: [
        ...prev.reminders,
        {
          id: crypto.randomUUID(),
          subject: payload.subject,
          note: payload.note,
          date: payload.date,
          time: payload.time,
          repeatMinutes: payload.repeatMinutes,
          done: false,
          dismissed: false,
          createdAt: Date.now(),
        },
      ],
    }));
    pushToast(t.toasts.reminderAdded, 'success');
  };

  const handleToggleReminderDone = (id: string) => {
    clearNotifiedReminderKeyForReminder(id);
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, done: !r.done, snoozedUntilMs: undefined } : r,
      ),
    }));
    pushToast(t.toasts.reminderUpdated, 'info');
  };

  const handleSnoozeReminder = (id: string, minutes: number = 15) => {
    clearNotifiedReminderKeyForReminder(id);
    const until = Date.now() + minutes * 60_000;
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, snoozedUntilMs: until, dismissed: false } : r,
      ),
    }));
    pushToast(t.toasts.reminderSnoozed, 'info');
  };

  const handleDismissReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, dismissed: true } : r)),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    clearNotifiedReminderKeyForReminder(id);
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
    pushToast(t.toasts.reminderDeleted, 'info');
  };

  const handleToggleBrowserNotifications = async () => {
    const perm = getBrowserNotificationPermission();
    if (state.browserNotificationsEnabled && perm === 'granted') {
      setState((prev) => ({ ...prev, browserNotificationsEnabled: false }));
      pushToast(t.toasts.browserNotificationsOff, 'info');
      return;
    }

    const res = await requestBrowserNotificationPermission();
    if (res.ok) {
      setState((prev) => ({ ...prev, browserNotificationsEnabled: true }));
      pushToast(t.toasts.browserNotificationsOn, 'success');
    } else {
      setState((prev) => ({ ...prev, browserNotificationsEnabled: false }));
      pushToast(t.toasts.testNotificationBlocked, 'info');
    }
  };

  const handleSendTestNotification = async () => {
    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      const req = await requestBrowserNotificationPermission();
      perm = req.permission;
    }
    if (perm !== 'granted') {
      pushToast(t.toasts.testNotificationBlocked, 'info');
      return;
    }
    const res = await sendBrowserNotification({
      title: t.brand,
      body: t.more.reminders.browserNotifEnabledMsg,
      tag: 'studysprint-test',
    });
    if (res.sent) {
      setState((prev) => ({ ...prev, browserNotificationsEnabled: true }));
      pushToast(t.toasts.testNotificationSent, 'success');
    } else {
      pushToast(t.toasts.testNotificationBlocked, 'info');
    }
  };

  const handleExportJson = () => {
    exportStateAsJson(state);
    pushToast(t.toasts.jsonExported, 'success');
  };

  const handleImportJson = (text: string) => {
    try {
      const parsed: unknown = JSON.parse(text);
      const normalized = validateAndNormalizeState(parsed, lang, theme);
      if (!normalized) {
        pushToast(t.toasts.jsonImportFailed, 'error');
        return;
      }
      setState(normalized);
      setEditingSession(null);
      pushToast(t.toasts.jsonImported(normalized.sessions.length), 'success');
    } catch {
      pushToast(t.toasts.jsonImportFailed, 'error');
    }
  };

  const handleExportCsv = () => {
    exportSessionsAsCsv(state.sessions);
    pushToast(t.toasts.csvExported, 'success');
  };

  const handleLoadSample = () => {
    setState(createSampleState(lang, theme));
    setEditingSession(null);
    pushToast(t.toasts.sampleLoaded, 'success');
  };

  const handleResetAll = () => {
    if (hasAnyUserData(state)) {
      const snapshot = saveResetBackup(state);
      if (snapshot) {
        setResetBackup(snapshot);
        setUndoBannerDismissed(false);
      }
    }
    resetAppStorageKeysOnly();
    setTimer(createDefaultTimerState());
    setState(createEmptyState(lang, theme));
    setEditingSession(null);
    pushToast(t.toasts.dataReset, 'info');
  };

  const handleUndoReset = () => {
    if (!resetBackup) return;
    setState({
      ...resetBackup.state,
      language: lang,
      theme,
    });
    clearResetBackup();
    setResetBackup(null);
    setUndoBannerDismissed(false);
    setEditingSession(null);
    pushToast(t.toasts.resetRestored, 'success');
  };

  const consumePrefill = useCallback(() => setLogPrefill(null), []);
  const consumeReminderPrefill = useCallback(() => setReminderPrefill(null), []);

  const runningTimerDisplaySeconds =
    timer.mode !== 'stopwatch'
      ? Math.ceil(Math.max(0, timer.targetMs - timerElapsedMs) / 1000)
      : Math.floor(timerElapsedMs / 1000);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-[#090e1a] dark:text-slate-100">
      {/* Desktop Sticky Single-Row 3-Zone Top Bar */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0d1424]/95 lg:sticky lg:top-0 lg:z-30">
        <div className="mx-auto flex h-12 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-16 lg:gap-6">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-50"
          >
            {t.brand}
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-6"
          >
            {TAB_ITEMS.map(({ id }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-5 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.nav.desktop[id]}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-teal-700 dark:bg-teal-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                handleNavigate('log');
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 lg:min-h-[38px] lg:px-4 lg:py-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.quickLogCta}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1200px] px-4 pb-24 pt-4 sm:px-6 lg:pb-12 lg:pt-6">
        {/* Compact Workspace Gamification & Quick Preference Strip */}
        <div className="no-print mb-5 border-b border-slate-200 pb-3 text-xs dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 dark:text-slate-300 tabular-nums">
              <span>
                {t.header.streakLabel}{' '}
                <strong className="font-mono font-semibold text-slate-900 dark:text-slate-50">
                  {gamification.streakDays}{' '}
                  {gamification.streakDays === 1 ? t.units.day : t.units.days}
                </strong>
                {gamification.streakAtRisk && (
                  <span className="ml-1.5 font-medium text-amber-700 dark:text-amber-300">
                    ({t.header.streakAtRisk})
                  </span>
                )}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <strong className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {gamification.xp.toLocaleString()} {t.units.xp}
                </strong>
                <button
                  type="button"
                  onClick={() => setXpRuleOpen((prev) => !prev)}
                  aria-label={t.header.xpRuleToggleAria}
                  aria-expanded={xpRuleOpen}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span>
                {t.header.rankLabel}{' '}
                <strong className="font-semibold text-slate-900 dark:text-slate-50">
                  {t.ranks[gamification.rankId]}
                </strong>
              </span>
              <span className="hidden text-slate-400 dark:text-slate-500 md:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden text-slate-500 dark:text-slate-400 md:inline">
                {gamification.nextRankId
                  ? t.header.nextRankHint(
                      gamification.remainingXp,
                      t.ranks[gamification.nextRankId],
                    )
                  : t.header.maxRankHint}
              </span>
              {timer.status === 'running' && activeTab !== 'more' && (
                <>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => handleNavigate('more')}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatTimerClock(runningTimerDisplaySeconds)}
                  </button>
                </>
              )}
            </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex rounded-md bg-slate-200/75 p-0.5 dark:bg-slate-800"
              role="group"
              aria-label={t.more.data.languageLabel}
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSetLanguage(opt.code)}
                  aria-pressed={lang === opt.code}
                  className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    lang === opt.code
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={t.header.switchThemeAria}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.header.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.header.darkMode}</span>
                </>
              )}
            </button>
          </div>
          </div>
          {xpRuleOpen && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              {t.header.xpRuleHint}
            </p>
          )}
        </div>

        {/* Dismissible Recovery Banner After Reset */}
        {resetBackup && !undoBannerDismissed && !hasAnyUserData(state) && (
          <div
            role="status"
            className="no-print mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs text-teal-950 dark:border-teal-800/70 dark:bg-teal-950/35 dark:text-teal-100"
          >
            <span className="min-w-0 tabular-nums">
              {t.more.data.undoBannerText(resetBackup.state.sessions.length)}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleUndoReset}
                className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:underline dark:text-teal-300"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.more.data.undoResetBtn}
              </button>
              <button
                type="button"
                onClick={() => setUndoBannerDismissed(true)}
                aria-label={t.more.data.dismissBanner}
                className="text-teal-700/70 hover:text-teal-950 dark:text-teal-300/70 dark:hover:text-teal-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Dismissible Sample Data Helper Line */}
        {state.isSampleData && !state.sampleBannerDismissed && (
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300">
            <span>{t.sampleBanner.text}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleResetAll}
                className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                {t.sampleBanner.resetAction}
              </button>
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, sampleBannerDismissed: true }))}
                aria-label={t.sampleBanner.dismiss}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Overdue In-App Reminder Banner (auto-clears when matching session logged) */}
        {dueReminders.length > 0 && (
          <div className="no-print mb-5 space-y-2">
            {dueReminders.map((rem) => {
              const subjectLabel = getSubjectLabel(rem.subject, lang);
              return (
                <div
                  key={rem.id}
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-amber-300 bg-amber-50/95 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/45 dark:text-amber-100"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Bell className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                    <span className="font-medium">
                      {t.reminderBanner.overdueMessage(subjectLabel, rem.time)}
                      {rem.note ? ` · ${rem.note}` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickLog(rem.subject, rem.note || undefined, todayYmd)}
                      className="rounded-md bg-amber-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-900 transition-colors dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
                    >
                      {t.reminderBanner.logNow}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSnoozeReminder(rem.id, 15)}
                      className="rounded-md border border-amber-400/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-white transition-colors dark:border-amber-600 dark:bg-slate-900/70 dark:text-amber-200 dark:hover:bg-slate-900"
                    >
                      {t.reminderBanner.snooze15}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleReminderDone(rem.id)}
                      className="rounded-md border border-amber-400/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-white transition-colors dark:border-amber-600 dark:bg-slate-900/70 dark:text-amber-200 dark:hover:bg-slate-900"
                    >
                      {t.reminderBanner.markDone}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDismissReminder(rem.id)}
                      aria-label={t.reminderBanner.dismiss}
                      className="p-1 text-amber-800/80 hover:text-amber-950 dark:text-amber-200/80 dark:hover:text-amber-50"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Active Tab Workspace */}
        {activeTab === 'dashboard' && (
          <DashboardTab
            state={state}
            todayYmd={todayYmd}
            clockNowMs={clockNowMs}
            gamification={gamification}
            theme={theme}
            lang={lang}
            t={t}
            range={dashboardRange}
            pickedDate={dashboardPickedDate}
            onChangeRange={setDashboardRange}
            onChangePickedDate={setDashboardPickedDate}
            onNavigate={handleNavigate}
            onOpenMoreSection={(sec) => {
              setMoreSectionTarget(sec);
              setActiveTab('more');
            }}
            onQuickLogSubject={(subj, dateYmd) => handleQuickLog(subj, undefined, dateYmd)}
            onStartFocusTimer={handleStartFocusTimer}
            onAddExam={handleAddExam}
            onSaveWeeklyGoal={handleSaveWeeklyGoal}
            onApplyStream={handleApplyStream}
            onDismissOnboarding={handleDismissOnboarding}
            onLoadSample={handleLoadSample}
          />
        )}

        {activeTab === 'aim' && (
          <AimTab
            state={state}
            todayYmd={todayYmd}
            lang={lang}
            t={t}
            onSaveUnifiedAim={handleSaveUnifiedAim}
            onDeleteSubjectAim={handleDeleteSubjectAim}
            onDeleteTopicAim={handleDeleteTopicAim}
            onQuickLog={handleQuickLog}
            onSaveWeeklyGoal={handleSaveWeeklyGoal}
            onSetReminderFromAim={handleSetReminderFromAim}
            onSetStreamProfile={handleApplyStream}
            onToggleHiddenSubject={handleToggleHiddenSubject}
            onAddCustomSubject={handleAddCustomSubject}
            onRemoveCustomSubject={handleRemoveCustomSubject}
          />
        )}

        {activeTab === 'log' && (
          <LogTab
            sessions={state.sessions}
            customSubjects={state.customSubjects}
            hiddenSubjects={state.hiddenSubjects}
            todayYmd={todayYmd}
            lang={lang}
            t={t}
            editingSession={editingSession}
            prefill={logPrefill}
            onCancelEdit={() => setEditingSession(null)}
            onStartEdit={(session) => setEditingSession(session)}
            onSaveSession={handleSaveSession}
            onDeleteSession={handleDeleteSession}
            onConsumePrefill={consumePrefill}
          />
        )}

        {activeTab === 'search' && (
          <SearchTab
            sessions={state.sessions}
            customSubjects={state.customSubjects}
            hiddenSubjects={state.hiddenSubjects}
            todayYmd={todayYmd}
            lang={lang}
            t={t}
            onEditSession={handleStartEditFromAnywhere}
            onDeleteSession={handleDeleteSession}
            onJumpToLog={() => handleNavigate('log')}
          />
        )}

        {activeTab === 'more' && (
          <MoreTab
            state={state}
            todayYmd={todayYmd}
            clockNowMs={clockNowMs}
            timer={timer}
            elapsedMs={timerElapsedMs}
            lang={lang}
            theme={theme}
            t={t}
            reminderPrefill={reminderPrefill}
            onConsumeReminderPrefill={consumeReminderPrefill}
            onUpdateTimer={setTimer}
            onSendTimerToLog={handleSendTimerToLog}
            onStartCoachTimer={handleStartCoachTimer}
            onQuickLog={handleQuickLog}
            onAddExam={handleAddExam}
            onDeleteExam={handleDeleteExam}
            onAddReminder={handleAddReminder}
            onToggleReminderDone={handleToggleReminderDone}
            onDeleteReminder={handleDeleteReminder}
            onToggleBrowserNotifications={handleToggleBrowserNotifications}
            onSendTestNotification={handleSendTestNotification}
            onSetStreamProfile={handleApplyStream}
            onToggleHiddenSubject={handleToggleHiddenSubject}
            onAddCustomSubject={handleAddCustomSubject}
            onRemoveCustomSubject={handleRemoveCustomSubject}
            onSetDailySoftCapHours={handleSetDailySoftCapHours}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onExportCsv={handleExportCsv}
            resetBackup={resetBackup}
            onLoadSample={handleLoadSample}
            onResetAll={handleResetAll}
            onUndoReset={handleUndoReset}
            onSetTheme={handleSetTheme}
            onSetLanguage={handleSetLanguage}
          />
        )}
      </main>

      {/* Mobile Fixed 5-Tab Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid h-[58px] grid-cols-5 border-t border-slate-200 bg-white/98 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm dark:border-slate-800 dark:bg-[#0d1424]/98 lg:hidden"
      >
        {TAB_ITEMS.map(({ id, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10.5px] leading-none font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
              <span className="whitespace-nowrap">{t.nav.mobile[id]}</span>
            </button>
          );
        })}
      </nav>

      {/* Non-Intrusive Toast Stack + 30s Undo Delete Bar */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print pointer-events-none fixed bottom-[70px] left-4 right-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:max-w-md lg:bottom-5"
      >
        {deletedSessionBackup && deleteUndoSecondsLeft > 0 && (
          <div
            role="status"
            className="toast-enter pointer-events-auto flex w-full items-center justify-between gap-3 rounded-lg border border-teal-500/50 bg-slate-900 px-3.5 py-2.5 text-xs text-slate-50 shadow-lg dark:border-teal-400/50 dark:bg-slate-800"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">
                {t.log.undoDeleteBanner(
                  getSubjectLabel(deletedSessionBackup.session.subject, lang),
                  deletedSessionBackup.session.minutes,
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                {t.log.undoDeleteCountdown(deleteUndoSecondsLeft)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleUndoDeleteSession}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-500 transition-colors"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t.log.undoDeleteBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeletedSessionBackup(null);
                  setDeleteUndoSecondsLeft(0);
                }}
                aria-label={t.common.close}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-enter pointer-events-auto flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-md ${
              toast.kind === 'error'
                ? 'border-rose-300 bg-rose-950 text-rose-50 dark:border-rose-800'
                : 'border-slate-700 bg-slate-900 text-slate-50 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
              aria-label={t.common.close}
              className="shrink-0 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
