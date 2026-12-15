export type Language = 'en' | 'bn' | 'hi';
export type ThemeMode = 'light' | 'dark';
export type TabId = 'dashboard' | 'aim' | 'log' | 'search' | 'more';
export type PlanMode = 7 | 30;
export type AimScope = 'all' | '7d' | '30d';
export type DashboardRange = 'today' | 'yesterday' | 'date' | '7d' | '30d';
export type StreamProfileId = 'pcmb' | 'pcm' | 'commerce' | 'humanities' | 'custom';
export type SearchPreset = '7d' | '30d' | '1y' | '5y' | 'all' | 'custom';
export type TimerMode = 'stopwatch' | 'pomodoro' | 'deep' | 'custom';
export type RankId = 'beginner' | 'learner' | 'scholar' | 'sprinter' | 'master';
export type ToastKind = 'success' | 'info' | 'error';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD local calendar date
  subject: string; // canonical default subject name or custom subject
  topic: string; // optional trimmed string
  minutes: number; // integer 1..1440
  confidence: 1 | 2 | 3 | 4 | 5;
  createdAt: number;
  updatedAt: number;
}

export interface SubjectAim {
  id: string;
  subject: string;
  targetMinutes: number;
  startDate?: string; // optional YYYY-MM-DD (single date when endDate omitted or equal)
  endDate?: string; // optional YYYY-MM-DD inclusive range end
  createdAt: number;
}

export interface TopicAim {
  id: string;
  subject: string;
  topic: string;
  targetMinutes: number;
  startDate?: string; // optional YYYY-MM-DD (single date when endDate omitted or equal)
  endDate?: string; // optional YYYY-MM-DD inclusive range end
  preferredUnit?: 'minutes' | 'hours';
  createdAt: number;
}

export interface ExamItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export type ReminderRepeatMinutes = 0 | 15 | 30 | 60;

export interface ReminderItem {
  id: string;
  subject: string;
  note: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  done: boolean;
  dismissed: boolean;
  repeatMinutes?: ReminderRepeatMinutes; // 0 = Once; default 15
  snoozedUntilMs?: number; // epoch ms when Snooze 15m expires
  createdAt: number;
}

export interface TimerState {
  mode: TimerMode;
  status: 'idle' | 'running' | 'paused';
  startedAtMs: number | null;
  accumulatedMs: number;
  breakStartedAtMs: number | null;
  breakAccumulatedMs: number;
  customMinutes: string;
  targetMs: number;
  subject: string;
  completedNotified: boolean;
}

export interface StudyAppState {
  version: 3;
  sessions: StudySession[];
  streamProfile: StreamProfileId;
  hiddenSubjects: string[]; // built-in subject IDs hidden by stream/user toggles
  customSubjects: string[];
  onboardingDismissed: boolean;
  dailySoftCapHours: number; // gentle warning threshold (default 8 hrs/day, 56 hrs/week)
  weeklyGoalMinutes: number; // user-defined 7-day weekly study goal in minutes (0 = unset)
  subjectAims: SubjectAim[];
  topicAims: TopicAim[];
  exams: ExamItem[];
  reminders: ReminderItem[];
  language: Language;
  theme: ThemeMode;
  browserNotificationsEnabled: boolean;
  isSampleData: boolean;
  sampleBannerDismissed: boolean;
}

export interface ToastMessage {
  id: string;
  kind: ToastKind;
  text: string;
}

export interface LogPrefill {
  subject?: string;
  minutes?: string;
  topic?: string;
  date?: string;
  token: number;
}
