import { getDefaultHiddenForStream } from '../constants/subjects';
import type {
  ExamItem,
  Language,
  ReminderItem,
  StreamProfileId,
  StudyAppState,
  StudySession,
  SubjectAim,
  ThemeMode,
  TimerState,
  TopicAim,
} from '../types/study';
import { formatHours, getTodayYmd, isValidTimeHHMM, isValidYmd } from './dates';
import { clearNotifiedReminderKeys } from './notifications';
import { createEmptyState } from './sampleData';

export const STATE_STORAGE_KEY = 'studysprint_app_v3';
export const LEGACY_STATE_STORAGE_KEY = 'studysprint_state_v1';
export const THEME_STORAGE_KEY = 'studysprint_theme_v1';
export const TIMER_STORAGE_KEY = 'studysprint_timer_v1';
export const SAFETY_BACKUP_KEY = 'studysprint_last_reset_backup_v1';

export interface ResetBackupSnapshot {
  savedAt: number;
  state: StudyAppState;
}

export function createDefaultTimerState(): TimerState {
  return {
    mode: 'stopwatch',
    status: 'idle',
    startedAtMs: null,
    accumulatedMs: 0,
    breakStartedAtMs: null,
    breakAccumulatedMs: 0,
    customMinutes: '30',
    targetMs: 25 * 60 * 1000,
    subject: '',
    completedNotified: false,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateAndNormalizeState(
  raw: unknown,
  fallbackLanguage: Language = 'en',
  fallbackTheme: ThemeMode = 'light',
): StudyAppState | null {
  if (!isRecord(raw) || !Array.isArray(raw.sessions)) return null;

  const sessions: StudySession[] = [];
  for (const item of raw.sessions) {
    if (!isRecord(item)) return null;
    const date = typeof item.date === 'string' ? item.date.trim() : '';
    const subject = typeof item.subject === 'string' ? item.subject.trim() : '';
    const topic = typeof item.topic === 'string' ? item.topic.trim() : '';
    const minutes = typeof item.minutes === 'number' ? item.minutes : Number.NaN;
    const confidence = typeof item.confidence === 'number' ? item.confidence : Number.NaN;

    if (
      !isValidYmd(date) ||
      !subject ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440 ||
      !Number.isInteger(confidence) ||
      confidence < 1 ||
      confidence > 5
    ) {
      return null;
    }

    sessions.push({
      id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
      date,
      subject,
      topic,
      minutes,
      confidence: confidence as 1 | 2 | 3 | 4 | 5,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    });
  }

  const customSubjects = Array.isArray(raw.customSubjects)
    ? Array.from(
        new Set(
          raw.customSubjects
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => s.trim()),
        ),
      )
    : [];

  const streamProfile: StreamProfileId =
    raw.streamProfile === 'pcmb' ||
    raw.streamProfile === 'pcm' ||
    raw.streamProfile === 'commerce' ||
    raw.streamProfile === 'humanities' ||
    raw.streamProfile === 'custom'
      ? raw.streamProfile
      : 'pcmb';

  const hiddenSubjects = Array.isArray(raw.hiddenSubjects)
    ? Array.from(
        new Set(
          raw.hiddenSubjects
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => s.trim()),
        ),
      )
    : getDefaultHiddenForStream(streamProfile);

  const subjectAims: SubjectAim[] = Array.isArray(raw.subjectAims)
    ? raw.subjectAims
        .filter(isRecord)
        .map((a): SubjectAim => {
          const rawStart =
            typeof a.startDate === 'string' && isValidYmd(a.startDate) ? a.startDate : undefined;
          const rawEnd =
            typeof a.endDate === 'string' && isValidYmd(a.endDate) ? a.endDate : undefined;
          let startDate = rawStart;
          let endDate = rawEnd;
          if (!startDate && endDate) {
            startDate = endDate;
          } else if (startDate && endDate && endDate < startDate) {
            endDate = startDate;
          }
          return {
            id: typeof a.id === 'string' && a.id ? a.id : crypto.randomUUID(),
            subject: typeof a.subject === 'string' ? a.subject.trim() : '',
            targetMinutes: typeof a.targetMinutes === 'number' ? Math.round(a.targetMinutes) : 0,
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
            createdAt: typeof a.createdAt === 'number' ? a.createdAt : Date.now(),
          };
        })
        .filter((a) => a.subject.length > 0 && a.targetMinutes > 0)
    : [];

  const topicAims: TopicAim[] = Array.isArray(raw.topicAims)
    ? raw.topicAims
        .filter(isRecord)
        .map((a): TopicAim => {
          const rawStart =
            typeof a.startDate === 'string' && isValidYmd(a.startDate) ? a.startDate : undefined;
          const rawEnd =
            typeof a.endDate === 'string' && isValidYmd(a.endDate) ? a.endDate : undefined;
          let startDate = rawStart;
          let endDate = rawEnd;
          if (!startDate && endDate) {
            startDate = endDate;
            endDate = undefined;
          } else if (startDate && endDate) {
            if (endDate < startDate) {
              endDate = startDate;
            }
            if (endDate === startDate) {
              endDate = undefined;
            }
          }
          return {
            id: typeof a.id === 'string' && a.id ? a.id : crypto.randomUUID(),
            subject: typeof a.subject === 'string' ? a.subject.trim() : '',
            topic: typeof a.topic === 'string' ? a.topic.trim() : '',
            targetMinutes: typeof a.targetMinutes === 'number' ? Math.round(a.targetMinutes) : 0,
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
            preferredUnit: a.preferredUnit === 'hours' ? 'hours' : 'minutes',
            createdAt: typeof a.createdAt === 'number' ? a.createdAt : Date.now(),
          };
        })
        .filter((a) => a.subject.length > 0 && a.topic.length > 0 && a.targetMinutes > 0)
    : [];

  const exams: ExamItem[] = Array.isArray(raw.exams)
    ? raw.exams
        .filter(isRecord)
        .map((e) => ({
          id: typeof e.id === 'string' && e.id ? e.id : crypto.randomUUID(),
          name: typeof e.name === 'string' ? e.name.trim() : '',
          date: typeof e.date === 'string' ? e.date.trim() : '',
          createdAt: typeof e.createdAt === 'number' ? e.createdAt : Date.now(),
        }))
        .filter((e) => e.name.length > 0 && isValidYmd(e.date))
    : [];

  const reminders: ReminderItem[] = Array.isArray(raw.reminders)
    ? raw.reminders
        .filter(isRecord)
        .map((r) => {
          const repeatRaw = Number(r.repeatMinutes);
          const repeatMinutes: 0 | 15 | 30 | 60 =
            repeatRaw === 0 || repeatRaw === 15 || repeatRaw === 30 || repeatRaw === 60
              ? repeatRaw
              : 15;
          const snoozedUntilMs =
            typeof r.snoozedUntilMs === 'number' && Number.isFinite(r.snoozedUntilMs)
              ? r.snoozedUntilMs
              : undefined;
          return {
            id: typeof r.id === 'string' && r.id ? r.id : crypto.randomUUID(),
            subject: typeof r.subject === 'string' ? r.subject.trim() : '',
            note: typeof r.note === 'string' ? r.note.trim() : '',
            date: typeof r.date === 'string' ? r.date.trim() : '',
            time: typeof r.time === 'string' && isValidTimeHHMM(r.time) ? r.time : '18:00',
            done: Boolean(r.done),
            dismissed: Boolean(r.dismissed),
            repeatMinutes,
            snoozedUntilMs,
            createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
          };
        })
        .filter((r) => r.subject.length > 0 && isValidYmd(r.date))
    : [];

  const language: Language =
    raw.language === 'bn' || raw.language === 'hi' || raw.language === 'en'
      ? raw.language
      : fallbackLanguage;
  const theme: ThemeMode =
    raw.theme === 'dark' || raw.theme === 'light' ? raw.theme : fallbackTheme;
  const dailySoftCapHours =
    typeof raw.dailySoftCapHours === 'number' &&
    Number.isFinite(raw.dailySoftCapHours) &&
    raw.dailySoftCapHours >= 1 &&
    raw.dailySoftCapHours <= 24
      ? Math.round(raw.dailySoftCapHours)
      : 8;

  // Backward-compatible fallback if importing a v1 JSON export that stored plans[7].totalMinutes
  let legacyPlan7Minutes = 0;
  if (isRecord(raw.plans)) {
    const p7 = raw.plans['7'] ?? raw.plans[7];
    if (isRecord(p7) && typeof p7.totalMinutes === 'number' && p7.totalMinutes > 0) {
      legacyPlan7Minutes = Math.round(p7.totalMinutes);
    }
  }

  const weeklyGoalMinutes =
    typeof raw.weeklyGoalMinutes === 'number' &&
    Number.isFinite(raw.weeklyGoalMinutes) &&
    raw.weeklyGoalMinutes >= 0 &&
    raw.weeklyGoalMinutes <= 10080
      ? Math.round(raw.weeklyGoalMinutes)
      : legacyPlan7Minutes;

  return {
    version: 3,
    sessions,
    streamProfile,
    hiddenSubjects,
    customSubjects,
    onboardingDismissed: Boolean(raw.onboardingDismissed),
    dailySoftCapHours,
    weeklyGoalMinutes,
    subjectAims,
    topicAims,
    exams,
    reminders,
    language,
    theme,
    browserNotificationsEnabled: Boolean(raw.browserNotificationsEnabled),
    isSampleData: Boolean(raw.isSampleData),
    sampleBannerDismissed: Boolean(raw.sampleBannerDismissed),
  };
}

/**
 * Loads persisted state from studysprint_app_v3 (migrating studysprint_state_v1 if present).
 * Never auto-seeds fake sessions in a blank/Incognito browser so new users start clean with Quick Start.
 */
export function loadInitialState(): StudyAppState {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const theme: ThemeMode = savedTheme === 'dark' ? 'dark' : 'light';

    const v3Raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (v3Raw) {
      const parsed: unknown = JSON.parse(v3Raw);
      const normalized = validateAndNormalizeState(parsed, 'en', theme);
      if (normalized) return normalized;
    }

    const legacyRaw = localStorage.getItem(LEGACY_STATE_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy: unknown = JSON.parse(legacyRaw);
      const normalizedLegacy = validateAndNormalizeState(parsedLegacy, 'en', theme);
      if (normalizedLegacy) {
        localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(normalizedLegacy));
        return normalizedLegacy;
      }
    }

    const empty = createEmptyState('en', theme);
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(empty));
    return empty;
  } catch {
    return createEmptyState('en', 'light');
  }
}

export function persistState(state: StudyAppState): void {
  try {
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppStorageKeysOnly(): void {
  try {
    localStorage.removeItem(STATE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_STATE_STORAGE_KEY);
    localStorage.removeItem(TIMER_STORAGE_KEY);
    clearNotifiedReminderKeys();
  } catch {
    // Ignore storage removal errors gracefully
  }
}

export function hasAnyUserData(state: StudyAppState): boolean {
  return (
    state.sessions.length > 0 ||
    state.weeklyGoalMinutes > 0 ||
    state.customSubjects.length > 0 ||
    state.subjectAims.length > 0 ||
    state.topicAims.length > 0 ||
    state.exams.length > 0 ||
    state.reminders.length > 0
  );
}

export function saveResetBackup(state: StudyAppState): ResetBackupSnapshot | null {
  try {
    const cloned = validateAndNormalizeState(
      JSON.parse(JSON.stringify(state)),
      state.language,
      state.theme,
    );
    if (!cloned) return null;
    const snapshot: ResetBackupSnapshot = {
      savedAt: Date.now(),
      state: cloned,
    };
    localStorage.setItem(SAFETY_BACKUP_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function loadResetBackup(): ResetBackupSnapshot | null {
  try {
    const raw = localStorage.getItem(SAFETY_BACKUP_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || typeof parsed.savedAt !== 'number' || !Number.isFinite(parsed.savedAt)) {
      return null;
    }
    const normalized = validateAndNormalizeState(parsed.state);
    if (!normalized) return null;
    return {
      savedAt: parsed.savedAt,
      state: normalized,
    };
  } catch {
    return null;
  }
}

export function clearResetBackup(): void {
  try {
    localStorage.removeItem(SAFETY_BACKUP_KEY);
  } catch {
    // Ignore storage removal errors gracefully
  }
}

export function loadTimerState(): TimerState {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return createDefaultTimerState();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return createDefaultTimerState();
    const mode =
      parsed.mode === 'pomodoro' ||
      parsed.mode === 'deep' ||
      parsed.mode === 'custom' ||
      parsed.mode === 'stopwatch'
        ? parsed.mode
        : 'stopwatch';
    const status =
      parsed.status === 'running' || parsed.status === 'paused' || parsed.status === 'idle'
        ? parsed.status
        : 'idle';
    return {
      mode,
      status,
      startedAtMs: typeof parsed.startedAtMs === 'number' ? parsed.startedAtMs : null,
      accumulatedMs:
        typeof parsed.accumulatedMs === 'number' && parsed.accumulatedMs >= 0
          ? parsed.accumulatedMs
          : 0,
      breakStartedAtMs:
        typeof parsed.breakStartedAtMs === 'number' ? parsed.breakStartedAtMs : null,
      breakAccumulatedMs:
        typeof parsed.breakAccumulatedMs === 'number' && parsed.breakAccumulatedMs >= 0
          ? parsed.breakAccumulatedMs
          : 0,
      customMinutes: typeof parsed.customMinutes === 'string' ? parsed.customMinutes : '30',
      targetMs:
        typeof parsed.targetMs === 'number' && parsed.targetMs > 0
          ? parsed.targetMs
          : 25 * 60 * 1000,
      subject: typeof parsed.subject === 'string' ? parsed.subject : '',
      completedNotified: Boolean(parsed.completedNotified),
    };
  } catch {
    return createDefaultTimerState();
  }
}

export function persistTimerState(timer: TimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  } catch {
    // Ignore
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStateAsJson(state: StudyAppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `studysprint-backup-${getTodayYmd()}.json`);
}

function escapeCsvCell(value: string | number): string {
  let str = String(value);
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSessionsAsCsv(sessions: StudySession[]): void {
  const header = ['Date', 'Subject', 'Topic', 'Minutes', 'Hours', 'Confidence (1-5)'];
  const rows = sessions.map((s) => [
    escapeCsvCell(s.date),
    escapeCsvCell(s.subject),
    escapeCsvCell(s.topic),
    escapeCsvCell(s.minutes),
    escapeCsvCell(formatHours(s.minutes, 2)),
    escapeCsvCell(s.confidence),
  ]);
  const content = `\uFEFF${[header.join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `studysprint-history-${getTodayYmd()}.csv`);
}
