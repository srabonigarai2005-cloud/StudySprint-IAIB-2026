import { getActiveSubjects, isSubjectVisible } from '../constants/subjects';
import type {
  AimScope,
  DashboardRange,
  ExamItem,
  PlanMode,
  RankId,
  StudyAppState,
  StudySession,
  SubjectAim,
  TopicAim,
} from '../types/study';
import {
  addDaysYmd,
  diffDaysYmd,
  getReminderStatus,
  getRollingDays,
  getTodayYmd,
  isReminderSatisfiedBySession,
  isReminderSnoozed,
  isValidYmd,
} from './dates';

export interface SubjectMetric {
  subject: string;
  totalMinutes: number;
  sessionCount: number;
  avgConfidence: number;
}

export interface AimVsActualRow {
  subject: string;
  aimMinutes: number;
  actualMinutes: number;
  avgConfidence: number | null;
  sessionCount: number;
}

export interface InactivityAlert {
  subject: string;
  status: 'overdue' | 'never';
  daysSince?: number;
  lastDate?: string;
}

export interface SubjectRecencyItem {
  subject: string;
  lastDate: string | null;
  daysSince: number | null;
  status: 'today' | 'recent' | 'due' | 'never';
}

export type SmartAlertPayload =
  | {
      id: string;
      tone: 'warning';
      type: 'due_reminder';
      subject: string;
      reminderId: string;
      time: string;
      recommendedMinutes: number;
    }
  | {
      id: string;
      tone: 'warning' | 'coach';
      type: 'overdue_subject';
      subject: string;
      daysSince: number | null;
      lastDate: string | null;
      avgConfidence: number | null;
      sessionCount: number;
      recommendedMinutes: number;
    }
  | {
      id: string;
      tone: 'info';
      type: 'goal_remaining';
      remainingMinutes: number;
      isFinalDay: boolean;
      dailyPaceHours: string;
      subject?: string;
      recommendedMinutes?: number;
    }
  | {
      id: string;
      tone: 'praise';
      type: 'goal_met';
      actualMinutes: number;
      targetMinutes: number;
      subject?: string;
      recommendedMinutes?: number;
    }
  | {
      id: string;
      tone: 'warning';
      type: 'date_unstudied';
      subject: string;
      selectedDateYmd: string;
      avgConfidence: number | null;
      recommendedMinutes: number;
    }
  | {
      id: string;
      tone: 'warning' | 'coach';
      type: 'weakest_focus';
      subject: string;
      avgConfidence: number;
      loggedMinutes: number;
      recommendedMinutes: number;
    };

export interface SubjectConfidenceTrend {
  subject: string;
  earlierAvg: number;
  recentAvg: number;
  delta: number;
  direction: 'improving' | 'declining' | 'steady';
  sessionCount: number;
}

export interface ConfidenceTrendReport {
  hasEnoughData: boolean;
  overallEarlierAvg: number | null;
  overallRecentAvg: number | null;
  overallDelta: number | null;
  overallDirection: 'improving' | 'declining' | 'steady' | null;
  subjectTrends: SubjectConfidenceTrend[];
}

export interface StudyRecoveryPriority {
  subject: string;
  reason: 'overdue' | 'low_confidence' | 'under_aim';
  recommendedMinutes: number;
  daysSince?: number;
  avgConfidence?: number;
}

export interface StudyRecoveryPlan {
  weeklyTargetMinutes: number;
  weeklyCompletedMinutes: number;
  weeklyShortfallMinutes: number;
  remainingDays: number;
  streakDays: number;
  streakAtRisk: boolean;
  recommendedDailyRecoveryMinutes: number;
  suggestedSessionCount: number;
  suggestedBlockMinutes: number;
  prioritySubjects: StudyRecoveryPriority[];
}

export interface SmartAlertsSummary {
  goingWellSubjects: string[];
  weakest: SubjectMetric | null;
  inactiveSubjects: Array<{ subject: string; daysSince: number | null; lastDate: string | null }>;
}

export interface SmartAlertsReport {
  alerts: SmartAlertPayload[];
  recency: SubjectRecencyItem[];
  summary: SmartAlertsSummary;
}

export interface DashboardWindowResolution {
  range: DashboardRange;
  startYmd: string;
  endYmd: string;
  isSingleDay: boolean;
  windowDays: number;
}

export interface DashboardWindowSummary {
  resolution: DashboardWindowResolution;
  windowSessions: StudySession[];
  actualMinutes: number;
  targetMinutes: number;
  remainingMinutes: number;
  surplusMinutes: number;
  progressPct: number;
  remainingDaysInWindow: number;
  isFinalDay: boolean;
  dailyPaceHours: string;
}

export interface GamificationSummary {
  streakDays: number;
  streakAtRisk: boolean;
  xp: number;
  earnedXp: number;
  penaltyXp: number;
  missedReminderDays: number;
  rankId: RankId;
  nextRankId: RankId | null;
  remainingXp: number;
  rankProgressPct: number;
}

const RANK_TIERS: Array<{ id: RankId; minXp: number }> = [
  { id: 'beginner', minXp: 0 },
  { id: 'learner', minXp: 25 },
  { id: 'scholar', minXp: 75 },
  { id: 'sprinter', minXp: 150 },
  { id: 'master', minXp: 300 },
];

export function sortSessionsNewest(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

export function getSessionsInRollingWindow(
  sessions: StudySession[],
  daysCount: number,
  todayYmd: string = getTodayYmd(),
): StudySession[] {
  const startYmd = addDaysYmd(todayYmd, -(daysCount - 1));
  return sessions.filter((s) => s.date >= startYmd && s.date <= todayYmd);
}

export function getSessionsInDateRange(
  sessions: StudySession[],
  startYmd: string,
  endYmd: string,
): StudySession[] {
  return sessions.filter((s) => s.date >= startYmd && s.date <= endYmd);
}

export function resolveDashboardDateRange(
  range: DashboardRange,
  pickedDate: string,
  todayYmd: string = getTodayYmd(),
): DashboardWindowResolution {
  if (range === 'today') {
    return { range, startYmd: todayYmd, endYmd: todayYmd, isSingleDay: true, windowDays: 1 };
  }
  if (range === 'yesterday') {
    const y = addDaysYmd(todayYmd, -1);
    return { range, startYmd: y, endYmd: y, isSingleDay: true, windowDays: 1 };
  }
  if (range === 'date') {
    const d = isValidYmd(pickedDate) ? pickedDate : todayYmd;
    return { range, startYmd: d, endYmd: d, isSingleDay: true, windowDays: 1 };
  }
  const days = range === '30d' ? 30 : 7;
  return {
    range,
    startYmd: addDaysYmd(todayYmd, -(days - 1)),
    endYmd: todayYmd,
    isSingleDay: false,
    windowDays: days,
  };
}

export function getSessionsByAimScope(
  sessions: StudySession[],
  scope: AimScope,
  todayYmd: string = getTodayYmd(),
): StudySession[] {
  if (scope === '7d') return getSessionsInRollingWindow(sessions, 7, todayYmd);
  if (scope === '30d') return getSessionsInRollingWindow(sessions, 30, todayYmd);
  return sessions;
}

/**
 * Strict exact trimmed case-insensitive match for Topic Aims.
 * "Log" NEVER matches "Logarithm". If the aim has no comma, comma-separated
 * tokens inside session.topic are each trimmed and compared for exact equality.
 */
export function doesSessionMatchTopicAim(session: StudySession, aim: TopicAim): boolean {
  if (session.subject.trim().toLowerCase() !== aim.subject.trim().toLowerCase()) {
    return false;
  }
  const aimKey = aim.topic.trim().toLowerCase();
  const rawTopic = session.topic.trim().toLowerCase();
  if (!aimKey || !rawTopic) return false;
  if (rawTopic === aimKey) return true;
  if (!aimKey.includes(',') && rawTopic.includes(',')) {
    const parts = rawTopic.split(',').map((part) => part.trim());
    return parts.some((part) => part === aimKey);
  }
  return false;
}

/**
 * Computes actual studied minutes for a Subject Aim.
 * If the aim defines an optional startDate (and optional endDate), strictly matches
 * sessions within that inclusive date window; otherwise uses the active Aim tab scope.
 */
export function getSubjectAimActualMinutes(
  sessions: StudySession[],
  aim: SubjectAim,
  scope: AimScope,
  todayYmd: string = getTodayYmd(),
): number {
  const key = aim.subject.trim().toLowerCase();
  if (aim.startDate) {
    const endBound = aim.endDate && aim.endDate >= aim.startDate ? aim.endDate : aim.startDate;
    return sessions
      .filter(
        (s) =>
          s.subject.trim().toLowerCase() === key &&
          s.date >= aim.startDate! &&
          s.date <= endBound,
      )
      .reduce((sum, s) => sum + s.minutes, 0);
  }
  const scoped = getSessionsByAimScope(sessions, scope, todayYmd);
  return scoped
    .filter((s) => s.subject.trim().toLowerCase() === key)
    .reduce((sum, s) => sum + s.minutes, 0);
}

export function getTopicAimActualMinutes(
  sessions: StudySession[],
  aim: TopicAim,
  scope: AimScope,
  todayYmd: string = getTodayYmd(),
): number {
  if (aim.startDate) {
    const endBound = aim.endDate && aim.endDate >= aim.startDate ? aim.endDate : aim.startDate;
    return sessions
      .filter(
        (s) =>
          s.date >= aim.startDate! &&
          s.date <= endBound &&
          doesSessionMatchTopicAim(s, aim),
      )
      .reduce((sum, s) => sum + s.minutes, 0);
  }
  const scoped = getSessionsByAimScope(sessions, scope, todayYmd);
  return scoped
    .filter((s) => doesSessionMatchTopicAim(s, aim))
    .reduce((sum, s) => sum + s.minutes, 0);
}

export function computeSubjectMetrics(sessions: StudySession[]): SubjectMetric[] {
  const map = new Map<
    string,
    { subject: string; totalMinutes: number; sessionCount: number; confSum: number }
  >();
  for (const s of sessions) {
    const key = s.subject.trim().toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.totalMinutes += s.minutes;
      existing.sessionCount += 1;
      existing.confSum += s.confidence;
    } else {
      map.set(key, {
        subject: s.subject,
        totalMinutes: s.minutes,
        sessionCount: 1,
        confSum: s.confidence,
      });
    }
  }
  return Array.from(map.values()).map((entry) => ({
    subject: entry.subject,
    totalMinutes: entry.totalMinutes,
    sessionCount: entry.sessionCount,
    avgConfidence: entry.confSum / entry.sessionCount,
  }));
}

export function getWeakestSubject(metrics: SubjectMetric[]): SubjectMetric | null {
  if (metrics.length === 0) return null;
  return [...metrics].sort((a, b) => {
    const confDiff = a.avgConfidence - b.avgConfidence;
    if (Math.abs(confDiff) > 0.0001) return confDiff;
    if (a.totalMinutes !== b.totalMinutes) return a.totalMinutes - b.totalMinutes;
    return a.subject.localeCompare(b.subject);
  })[0];
}

export function getStrongestSubject(metrics: SubjectMetric[]): SubjectMetric | null {
  if (metrics.length === 0) return null;
  return [...metrics].sort((a, b) => {
    const confDiff = b.avgConfidence - a.avgConfidence;
    if (Math.abs(confDiff) > 0.0001) return confDiff;
    if (b.totalMinutes !== a.totalMinutes) return b.totalMinutes - a.totalMinutes;
    return a.subject.localeCompare(b.subject);
  })[0];
}

export function getEffectiveWeeklyGoalMinutes(
  state: Pick<StudyAppState, 'weeklyGoalMinutes'>,
): number {
  return state.weeklyGoalMinutes > 0 ? state.weeklyGoalMinutes : 0;
}

export function computeConfidenceTrend(
  sessions: StudySession[],
  todayYmd: string = getTodayYmd(),
): ConfidenceTrendReport {
  const valid = [...sessions]
    .filter((s) => s.date <= todayYmd && s.minutes > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);

  if (valid.length < 2) {
    return {
      hasEnoughData: false,
      overallEarlierAvg: null,
      overallRecentAvg: null,
      overallDelta: null,
      overallDirection: null,
      subjectTrends: [],
    };
  }

  const recentStart = addDaysYmd(todayYmd, -6);
  const recentBucket = valid.filter((s) => s.date >= recentStart);
  const priorBucket = valid.filter((s) => s.date < recentStart);

  const mid = Math.floor(valid.length / 2);
  const earlierList = priorBucket.length > 0 && recentBucket.length > 0 ? priorBucket : valid.slice(0, mid);
  const recentList = priorBucket.length > 0 && recentBucket.length > 0 ? recentBucket : valid.slice(mid);

  const avg = (list: StudySession[]) =>
    list.reduce((sum, s) => sum + s.confidence, 0) / Math.max(1, list.length);

  const overallEarlierAvg = Number(avg(earlierList).toFixed(2));
  const overallRecentAvg = Number(avg(recentList).toFixed(2));
  const overallDelta = Number((overallRecentAvg - overallEarlierAvg).toFixed(2));
  const overallDirection =
    overallDelta >= 0.35 ? 'improving' : overallDelta <= -0.35 ? 'declining' : 'steady';

  const bySub = new Map<string, { canonical: string; items: StudySession[] }>();
  for (const s of valid) {
    const k = s.subject.trim().toLowerCase();
    const entry = bySub.get(k);
    if (entry) {
      entry.items.push(s);
    } else {
      bySub.set(k, { canonical: s.subject, items: [s] });
    }
  }

  const subjectTrends: SubjectConfidenceTrend[] = [];
  for (const { canonical, items } of bySub.values()) {
    if (items.length < 2) continue;
    const subMid = Math.floor(items.length / 2);
    const eAvg = avg(items.slice(0, subMid));
    const rAvg = avg(items.slice(subMid));
    const delta = Number((rAvg - eAvg).toFixed(2));
    subjectTrends.push({
      subject: canonical,
      earlierAvg: Number(eAvg.toFixed(1)),
      recentAvg: Number(rAvg.toFixed(1)),
      delta,
      direction: delta >= 0.35 ? 'improving' : delta <= -0.35 ? 'declining' : 'steady',
      sessionCount: items.length,
    });
  }
  subjectTrends.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    hasEnoughData: true,
    overallEarlierAvg: Number(overallEarlierAvg.toFixed(1)),
    overallRecentAvg: Number(overallRecentAvg.toFixed(1)),
    overallDelta: Number(overallDelta.toFixed(1)),
    overallDirection,
    subjectTrends,
  };
}

/**
 * Resolves unique Aim vs. Actual comparison rows for the selected Dashboard view/date.
 * Guarantees ZERO double-counting:
 * - Single date (`Today` / `Yesterday` / `Pick Date`): compares ONLY that date's aims vs that date's actuals (never pulls undated General Aims).
 * - Multi-day (`Last 7 Days` / `Last 30 Days`): uses active Date-Specific Aims overlapping that window, OR General (undated) Aims when no Date-Specific Aim exists for that subject in the window — NEVER adds General + Date-Specific together!
 * - Also includes per-subject average confidence and session counts for the breakdown table.
 */
export function computeAimVsActualRowsForRange(
  state: StudyAppState,
  range: DashboardRange,
  pickedDate: string,
  todayYmd: string = getTodayYmd(),
): AimVsActualRow[] {
  const res = resolveDashboardDateRange(range, pickedDate, todayYmd);
  const canonicalByKey = new Map<string, string>();
  for (const subj of getActiveSubjects(state)) {
    canonicalByKey.set(subj.toLowerCase(), subj);
  }

  const actualMap = new Map<string, { minutes: number; confSum: number; count: number }>();
  for (const s of getSessionsInDateRange(state.sessions, res.startYmd, res.endYmd)) {
    if (!isSubjectVisible(s.subject, state)) continue;
    const key = s.subject.trim().toLowerCase();
    if (!canonicalByKey.has(key)) canonicalByKey.set(key, s.subject.trim());
    const prev = actualMap.get(key) ?? { minutes: 0, confSum: 0, count: 0 };
    actualMap.set(key, {
      minutes: prev.minutes + s.minutes,
      confSum: prev.confSum + s.confidence,
      count: prev.count + 1,
    });
  }

  const subjectAimMap = new Map<string, number>();

  if (res.isSingleDay) {
    const targetDay = res.startYmd;
    const exactDayMap = new Map<string, number>();
    const rangeDayMap = new Map<string, number>();

    for (const aim of state.subjectAims) {
      if (!isSubjectVisible(aim.subject, state) || !aim.startDate) continue;
      const effEnd = aim.endDate && aim.endDate >= aim.startDate ? aim.endDate : aim.startDate;
      if (targetDay < aim.startDate || targetDay > effEnd) continue;

      const key = aim.subject.trim().toLowerCase();
      if (!canonicalByKey.has(key)) canonicalByKey.set(key, aim.subject.trim());

      const spanDays = Math.max(1, diffDaysYmd(effEnd, aim.startDate) + 1);
      if (spanDays === 1) {
        exactDayMap.set(key, aim.targetMinutes);
      } else if (!rangeDayMap.has(key)) {
        rangeDayMap.set(key, Math.max(1, Math.round(aim.targetMinutes / spanDays)));
      }
    }

    const keys = new Set<string>([
      ...exactDayMap.keys(),
      ...rangeDayMap.keys(),
      ...actualMap.keys(),
    ]);
    for (const key of keys) {
      const aimMins = exactDayMap.get(key) ?? rangeDayMap.get(key) ?? 0;
      subjectAimMap.set(key, aimMins);
    }
  } else {
    const datedWindowMap = new Map<string, number>();
    const generalMap = new Map<string, number>();

    for (const aim of state.subjectAims) {
      if (!isSubjectVisible(aim.subject, state)) continue;
      const key = aim.subject.trim().toLowerCase();
      if (!canonicalByKey.has(key)) canonicalByKey.set(key, aim.subject.trim());

      if (!aim.startDate) {
        generalMap.set(key, aim.targetMinutes);
        continue;
      }

      const effEnd = aim.endDate && aim.endDate >= aim.startDate ? aim.endDate : aim.startDate;
      if (effEnd < res.startYmd || aim.startDate > res.endYmd) continue;

      const totalAimDays = Math.max(1, diffDaysYmd(effEnd, aim.startDate) + 1);
      const overlapStart = aim.startDate > res.startYmd ? aim.startDate : res.startYmd;
      const overlapEnd = effEnd < res.endYmd ? effEnd : res.endYmd;
      const overlapDays = Math.max(1, diffDaysYmd(overlapEnd, overlapStart) + 1);
      const activePortion =
        overlapDays >= totalAimDays
          ? aim.targetMinutes
          : Math.max(1, Math.round((aim.targetMinutes * overlapDays) / totalAimDays));

      datedWindowMap.set(key, (datedWindowMap.get(key) ?? 0) + activePortion);
    }

    const keys = new Set<string>([
      ...datedWindowMap.keys(),
      ...generalMap.keys(),
      ...actualMap.keys(),
    ]);

    for (const key of keys) {
      const resolvedAim = datedWindowMap.has(key)
        ? datedWindowMap.get(key)!
        : generalMap.has(key)
          ? generalMap.get(key)!
          : 0;
      subjectAimMap.set(key, resolvedAim);
    }
  }

  const allKeys = new Set<string>([...subjectAimMap.keys(), ...actualMap.keys()]);
  return Array.from(allKeys)
    .map((key) => {
      const act = actualMap.get(key);
      return {
        subject: canonicalByKey.get(key) ?? key,
        aimMinutes: subjectAimMap.get(key) ?? 0,
        actualMinutes: act ? act.minutes : 0,
        avgConfidence: act && act.count > 0 ? Number((act.confSum / act.count).toFixed(1)) : null,
        sessionCount: act ? act.count : 0,
      };
    })
    .filter((row) => row.aimMinutes > 0 || row.actualMinutes > 0)
    .sort((a, b) => Math.max(b.aimMinutes, b.actualMinutes) - Math.max(a.aimMinutes, a.actualMinutes));
}

export function computeAimVsActualRows(
  state: StudyAppState,
  windowMode: PlanMode,
  todayYmd: string = getTodayYmd(),
): AimVsActualRow[] {
  return computeAimVsActualRowsForRange(
    state,
    windowMode === 30 ? '30d' : '7d',
    todayYmd,
    todayYmd,
  );
}

/**
 * Returns full Subject Breakdown rows for the Dashboard table, including all
 * active/custom subjects even when 0 hours have been logged or aimed yet (e.g. "Sanskrit").
 */
export function computeSubjectBreakdownRowsForRange(
  state: StudyAppState,
  range: DashboardRange,
  pickedDate: string,
  todayYmd: string = getTodayYmd(),
): AimVsActualRow[] {
  const rows = computeAimVsActualRowsForRange(state, range, pickedDate, todayYmd);
  const presentKeys = new Set(rows.map((r) => r.subject.trim().toLowerCase()));
  const zeroActiveRows: AimVsActualRow[] = getActiveSubjects(state)
    .filter((subj) => !presentKeys.has(subj.trim().toLowerCase()))
    .map((subj) => ({
      subject: subj,
      aimMinutes: 0,
      actualMinutes: 0,
      avgConfidence: null,
      sessionCount: 0,
    }));
  return [...rows, ...zeroActiveRows];
}

/**
 * Computes full Dashboard summary metrics including accurate Remaining Daily Pace
 * divided by actual remaining days left in the selected window (`max(remainingDaysInWindow, 1)`).
 */
export function computeDashboardWindowSummary(
  state: StudyAppState,
  range: DashboardRange,
  pickedDate: string,
  todayYmd: string = getTodayYmd(),
): DashboardWindowSummary {
  const resolution = resolveDashboardDateRange(range, pickedDate, todayYmd);
  const windowSessions = getSessionsInDateRange(
    state.sessions,
    resolution.startYmd,
    resolution.endYmd,
  ).filter((s) => isSubjectVisible(s.subject, state));

  const actualMinutes = windowSessions.reduce((sum, s) => sum + s.minutes, 0);
  const aimRows = computeAimVsActualRowsForRange(state, range, pickedDate, todayYmd);
  const aimRowsSum = aimRows.reduce((sum, r) => sum + r.aimMinutes, 0);

  let targetMinutes = 0;
  const remainingDaysInWindow = 1;

  if (resolution.isSingleDay) {
    targetMinutes = aimRowsSum;
  } else if (resolution.windowDays === 7) {
    const weekly = getEffectiveWeeklyGoalMinutes(state);
    targetMinutes = weekly > 0 ? weekly : aimRowsSum;
  } else {
    targetMinutes = aimRowsSum > 0 ? aimRowsSum : getEffectiveWeeklyGoalMinutes(state) * 4;
  }

  const remainingMinutes = Math.max(0, targetMinutes - actualMinutes);
  const surplusMinutes = targetMinutes > 0 ? Math.max(0, actualMinutes - targetMinutes) : 0;
  const progressPct =
    targetMinutes > 0 ? Math.min(100, Math.round((actualMinutes / targetMinutes) * 100)) : 0;
  const isFinalDay = remainingDaysInWindow === 1;
  const dailyPaceHours =
    remainingMinutes > 0 ? (remainingMinutes / Math.max(remainingDaysInWindow, 1) / 60).toFixed(1) : '0.0';

  return {
    resolution,
    windowSessions,
    actualMinutes,
    targetMinutes,
    remainingMinutes,
    surplusMinutes,
    progressPct,
    remainingDaysInWindow,
    isFinalDay,
    dailyPaceHours,
  };
}

export function computeDailyActivitySeries(
  sessions: StudySession[],
  daysCount: PlanMode,
  todayYmd: string = getTodayYmd(),
): Array<{ date: string; minutes: number }> {
  const days = getRollingDays(daysCount, todayYmd);
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    byDate.set(s.date, (byDate.get(s.date) ?? 0) + s.minutes);
  }
  return days.map((date) => ({
    date,
    minutes: byDate.get(date) ?? 0,
  }));
}

/**
 * Scans ONLY the user's active stream subjects (+ custom subjects).
 */
export function computeSubjectInactivityAlerts(
  state: Pick<StudyAppState, 'sessions' | 'hiddenSubjects' | 'customSubjects'>,
  todayYmd: string = getTodayYmd(),
): { overdue: InactivityAlert[]; never: InactivityAlert[] } {
  const activeSubjects = getActiveSubjects(state);
  const latestBySubject = new Map<string, string>();

  for (const s of state.sessions) {
    if (s.date > todayYmd) continue;
    const key = s.subject.trim().toLowerCase();
    const prev = latestBySubject.get(key);
    if (!prev || s.date > prev) {
      latestBySubject.set(key, s.date);
    }
  }

  const overdue: InactivityAlert[] = [];
  const never: InactivityAlert[] = [];

  for (const subject of activeSubjects) {
    const lastDate = latestBySubject.get(subject.toLowerCase());
    if (!lastDate) {
      never.push({ subject, status: 'never' });
    } else {
      const gap = diffDaysYmd(todayYmd, lastDate);
      if (gap >= 2) {
        overdue.push({ subject, status: 'overdue', daysSince: gap, lastDate });
      }
    }
  }

  overdue.sort((a, b) => (b.daysSince ?? 0) - (a.daysSince ?? 0) || a.subject.localeCompare(b.subject));
  return { overdue, never };
}

/**
 * Computes crisp, high-signal Smart Alerts (capped cleanly at 3–4 items) plus Subject Recency Tracker:
 * 1. Due / Missed Scheduled Study Alert today (compares scheduled reminders vs today's Log)
 * 2. Subject Inactivity / Revision Alert (e.g., Biology not studied for 3 days)
 * 3. Weekly / Window Goal Alert (remaining pace OR goal reached celebration)
 * 4. Weakest Subject Alert (with + Log Study & Focus Timer actions)
 */
export function computeActionableSmartAlerts(
  state: StudyAppState,
  range: DashboardRange,
  pickedDate: string,
  todayYmd: string = getTodayYmd(),
  nowMs: number = Date.now(),
): SmartAlertsReport {
  const summary = computeDashboardWindowSummary(state, range, pickedDate, todayYmd);
  const resolution = summary.resolution;
  const aimRows = computeAimVsActualRowsForRange(state, range, pickedDate, todayYmd);
  const metrics = computeSubjectMetrics(summary.windowSessions);
  const activeSubjects = getActiveSubjects(state);
  const alerts: SmartAlertPayload[] = [];

  const allActiveMetrics = computeSubjectMetrics(
    state.sessions.filter((s) => s.minutes > 0 && s.date <= todayYmd && isSubjectVisible(s.subject, state)),
  );
  const allMetricByKey = new Map(allActiveMetrics.map((m) => [m.subject.trim().toLowerCase(), m]));

  const latestBySubject = new Map<string, string>();
  const sessionsOnSelectedDate = new Map<string, number>();
  for (const s of state.sessions) {
    if (s.minutes <= 0 || s.date > todayYmd) continue;
    const key = s.subject.trim().toLowerCase();
    const prev = latestBySubject.get(key);
    if (!prev || s.date > prev) {
      latestBySubject.set(key, s.date);
    }
    if (resolution.isSingleDay && s.date === resolution.startYmd) {
      sessionsOnSelectedDate.set(key, (sessionsOnSelectedDate.get(key) ?? 0) + s.minutes);
    }
  }

  const recency: SubjectRecencyItem[] = activeSubjects.map((subject) => {
    const lastDate = latestBySubject.get(subject.toLowerCase()) ?? null;
    if (!lastDate) {
      return { subject, lastDate: null, daysSince: null, status: 'never' };
    }
    const daysSince = Math.max(0, diffDaysYmd(todayYmd, lastDate));
    const status = daysSince === 0 ? 'today' : daysSince >= 2 ? 'due' : 'recent';
    return { subject, lastDate, daysSince, status };
  });

  const overdueRecency = recency
    .filter((r) => r.status === 'due' && r.daysSince !== null && r.lastDate !== null)
    .sort((a, b) => (b.daysSince ?? 0) - (a.daysSince ?? 0));

  // 1. High-Priority 3+ Day Inactivity / Missing-Log Revision Alerts (ALWAYS visible on Home in both daily and multi-day views)
  for (const item of overdueRecency) {
    if ((item.daysSince ?? 0) < 3) continue;
    const subMetric = allMetricByKey.get(item.subject.toLowerCase());
    alerts.push({
      id: `overdue-${item.subject}`,
      tone: 'warning',
      type: 'overdue_subject',
      subject: item.subject,
      daysSince: item.daysSince!,
      lastDate: item.lastDate!,
      avgConfidence: subMetric ? Number(subMetric.avgConfidence.toFixed(1)) : null,
      sessionCount: subMetric ? subMetric.sessionCount : 0,
      recommendedMinutes: subMetric && subMetric.avgConfidence <= 2.5 ? 45 : 30,
    });
  }

  // Active subjects whose study logs were deleted or never logged are never skipped
  const neverStudiedRecency = recency.filter((r) => r.status === 'never');
  for (const item of neverStudiedRecency) {
    alerts.push({
      id: `overdue-${item.subject}`,
      tone: 'warning',
      type: 'overdue_subject',
      subject: item.subject,
      daysSince: null,
      lastDate: null,
      avgConfidence: null,
      sessionCount: 0,
      recommendedMinutes: 45,
    });
  }

  // 2. Due / Missed Scheduled Study Alert (live timestamp check vs logged sessions & snooze state)
  for (const rem of state.reminders) {
    if (
      rem.done ||
      rem.dismissed ||
      isReminderSnoozed(rem, nowMs) ||
      !isSubjectVisible(rem.subject, state)
    ) {
      continue;
    }
    const status = getReminderStatus(rem, nowMs, todayYmd);
    if (status !== 'due') continue;
    if (!isReminderSatisfiedBySession(rem, state.sessions, todayYmd)) {
      alerts.push({
        id: `due-rem-${rem.id}`,
        tone: 'warning',
        type: 'due_reminder',
        subject: rem.subject,
        reminderId: rem.id,
        time: rem.time,
        recommendedMinutes: 45,
      });
      break;
    }
  }

  // 3. 2-Day Inactivity Alerts in multi-day views OR Specific Date Unstudied Subject Alerts in single-day views
  if (!resolution.isSingleDay) {
    for (const item of overdueRecency) {
      if ((item.daysSince ?? 0) !== 2) continue;
      const subMetric = allMetricByKey.get(item.subject.toLowerCase());
      alerts.push({
        id: `overdue-${item.subject}`,
        tone: 'coach',
        type: 'overdue_subject',
        subject: item.subject,
        daysSince: item.daysSince!,
        lastDate: item.lastDate!,
        avgConfidence: subMetric ? Number(subMetric.avgConfidence.toFixed(1)) : null,
        sessionCount: subMetric ? subMetric.sessionCount : 0,
        recommendedMinutes: subMetric && subMetric.avgConfidence <= 2.5 ? 45 : 30,
      });
    }
  } else {
    const selectedDateYmd = resolution.startYmd;
    const alreadyOverdueKeys = new Set(
      alerts
        .filter((a) => a.type === 'overdue_subject')
        .map((a) => a.subject.trim().toLowerCase()),
    );
    const unstudiedOnDate = activeSubjects.filter((subj) => {
      const key = subj.trim().toLowerCase();
      if (alreadyOverdueKeys.has(key)) return false;
      const loggedMins = sessionsOnSelectedDate.get(key) ?? 0;
      return loggedMins === 0;
    });

    for (const targetSubj of unstudiedOnDate) {
      const subMetric = allMetricByKey.get(targetSubj.trim().toLowerCase());
      alerts.push({
        id: `date-unstudied-${targetSubj}-${selectedDateYmd}`,
        tone: 'warning',
        type: 'date_unstudied',
        subject: targetSubj,
        selectedDateYmd,
        avgConfidence: subMetric ? Number(subMetric.avgConfidence.toFixed(1)) : null,
        recommendedMinutes: 45,
      });
    }
  }

  // 3. Weekly / Window Goal Progress OR Goal Reached prompt
  if (summary.targetMinutes > 0) {
    if (summary.remainingMinutes > 0) {
      alerts.push({
        id: 'goal-remaining',
        tone: 'info',
        type: 'goal_remaining',
        remainingMinutes: summary.remainingMinutes,
        isFinalDay: summary.isFinalDay,
        dailyPaceHours: summary.dailyPaceHours,
      });
    } else {
      alerts.push({
        id: 'goal-met',
        tone: 'praise',
        type: 'goal_met',
        actualMinutes: summary.actualMinutes,
        targetMinutes: summary.targetMinutes,
      });
    }
  }

  // 4. Weakest Subject revision prompt
  const strongest = getStrongestSubject(metrics);
  const weakest = getWeakestSubject(metrics);
  if (weakest && (weakest.avgConfidence <= 3.5 || metrics.length >= 2)) {
    alerts.push({
      id: `weakest-${weakest.subject}`,
      tone: weakest.avgConfidence <= 2.5 ? 'warning' : 'coach',
      type: 'weakest_focus',
      subject: weakest.subject,
      avgConfidence: Number(weakest.avgConfidence.toFixed(1)),
      loggedMinutes: weakest.totalMinutes,
      recommendedMinutes: weakest.avgConfidence <= 2.5 ? 60 : 45,
    });
  }

  const goingWellSet = new Set<string>();
  if (strongest && strongest.avgConfidence >= 4) {
    goingWellSet.add(strongest.subject);
  }
  for (const row of aimRows) {
    if (row.aimMinutes > 0 && row.actualMinutes >= row.aimMinutes) {
      goingWellSet.add(row.subject);
    }
  }

  return {
    alerts,
    recency,
    summary: {
      goingWellSubjects: Array.from(goingWellSet),
      weakest,
      inactiveSubjects: [
        ...overdueRecency.map((item) => ({
          subject: item.subject,
          daysSince: item.daysSince!,
          lastDate: item.lastDate!,
        })),
        ...neverStudiedRecency.map((item) => ({
          subject: item.subject,
          daysSince: null,
          lastDate: null,
        })),
      ],
    },
  };
}

export function computeStudyRecoveryPlan(
  state: StudyAppState,
  todayYmd: string = getTodayYmd(),
): StudyRecoveryPlan {
  const activeSessions = state.sessions.filter((s) => isSubjectVisible(s.subject, state));
  const weeklyTargetMinutes = getEffectiveWeeklyGoalMinutes(state);
  const weeklyCompletedMinutes = getSessionsInRollingWindow(activeSessions, 7, todayYmd).reduce(
    (sum, s) => sum + s.minutes,
    0,
  );
  const weeklyShortfallMinutes =
    weeklyTargetMinutes > 0 ? Math.max(0, weeklyTargetMinutes - weeklyCompletedMinutes) : 0;

  const remainingDays = 1;
  const streakDays = computeDayStreak(state.sessions, todayYmd);
  const studiedToday = activeSessions.some((s) => s.date === todayYmd && s.minutes > 0);
  const streakAtRisk = streakDays > 0 && !studiedToday;

  const recommendedDailyRecoveryMinutes =
    weeklyShortfallMinutes > 0
      ? Math.min(360, Math.max(30, Math.ceil(weeklyShortfallMinutes / remainingDays)))
      : streakAtRisk
        ? 30
        : 0;

  const suggestedBlockMinutes =
    recommendedDailyRecoveryMinutes >= 120 ? 60 : recommendedDailyRecoveryMinutes >= 60 ? 45 : 30;
  const suggestedSessionCount =
    recommendedDailyRecoveryMinutes > 0
      ? Math.max(1, Math.min(4, Math.ceil(recommendedDailyRecoveryMinutes / suggestedBlockMinutes)))
      : 0;

  const { overdue } = computeSubjectInactivityAlerts(state, todayYmd);
  const metrics = computeSubjectMetrics(
    getSessionsInRollingWindow(activeSessions, 14, todayYmd).length > 0
      ? getSessionsInRollingWindow(activeSessions, 14, todayYmd)
      : activeSessions,
  );

  const prioritySubjects: StudyRecoveryPriority[] = [];
  const seen = new Set<string>();

  for (const item of overdue) {
    const key = item.subject.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const m = metrics.find((x) => x.subject.toLowerCase() === key);
    prioritySubjects.push({
      subject: item.subject,
      reason: 'overdue',
      recommendedMinutes: m && m.avgConfidence <= 2.5 ? 45 : 30,
      daysSince: item.daysSince,
      avgConfidence: m ? Number(m.avgConfidence.toFixed(1)) : undefined,
    });
  }

  for (const m of [...metrics].sort((a, b) => a.avgConfidence - b.avgConfidence)) {
    const key = m.subject.toLowerCase();
    if (seen.has(key) || m.avgConfidence > 3.5) continue;
    seen.add(key);
    prioritySubjects.push({
      subject: m.subject,
      reason: 'low_confidence',
      recommendedMinutes: m.avgConfidence <= 2.5 ? 60 : 45,
      avgConfidence: Number(m.avgConfidence.toFixed(1)),
    });
  }

  if (prioritySubjects.length === 0) {
    const firstActive = getActiveSubjects(state)[0];
    if (firstActive && (weeklyShortfallMinutes > 0 || streakAtRisk)) {
      prioritySubjects.push({
        subject: firstActive,
        reason: 'under_aim',
        recommendedMinutes: 45,
      });
    }
  }

  return {
    weeklyTargetMinutes,
    weeklyCompletedMinutes,
    weeklyShortfallMinutes,
    remainingDays,
    streakDays,
    streakAtRisk,
    recommendedDailyRecoveryMinutes,
    suggestedSessionCount,
    suggestedBlockMinutes,
    prioritySubjects: prioritySubjects.slice(0, 4),
  };
}

export function computeDayStreak(sessions: StudySession[], todayYmd: string = getTodayYmd()): number {
  const activeDates = new Set<string>();
  for (const s of sessions) {
    if (s.minutes > 0 && s.date <= todayYmd) {
      activeDates.add(s.date);
    }
  }
  if (activeDates.size === 0) return 0;

  const cursor = activeDates.has(todayYmd) ? todayYmd : addDaysYmd(todayYmd, -1);
  if (!activeDates.has(cursor)) return 0;

  let streak = 0;
  let day = cursor;
  while (activeDates.has(day)) {
    streak += 1;
    day = addDaysYmd(day, -1);
  }
  return streak;
}

/**
 * Transparent StudySprint XP & Streak rule:
 * - +5 XP per logged study session/subject each day (date <= todayYmd)
 * - -5 XP deducted per past full day (date < todayYmd) where a scheduled daily reminder
 *   was missed (not marked done and no logged session for that subject on that date)
 * - Total XP always clamped >= 0
 */
export function computeGamification(
  state: StudyAppState,
  todayYmd: string = getTodayYmd(),
): GamificationSummary {
  const streakDays = computeDayStreak(state.sessions, todayYmd);
  const studiedToday = state.sessions.some((s) => s.date === todayYmd && s.minutes > 0);
  const streakAtRisk = streakDays > 0 && !studiedToday;

  const validSessions = state.sessions.filter((s) => s.minutes > 0 && s.date <= todayYmd);
  const earnedXp = validSessions.length * 5;

  const missedDaysSet = new Set<string>();
  for (const rem of state.reminders) {
    if (rem.done || rem.date >= todayYmd) continue;
    const hasLogOnDay = validSessions.some(
      (s) =>
        s.date === rem.date &&
        s.subject.trim().toLowerCase() === rem.subject.trim().toLowerCase(),
    );
    if (!hasLogOnDay) {
      missedDaysSet.add(`${rem.date}::${rem.subject.trim().toLowerCase()}`);
    }
  }
  const missedReminderDays = missedDaysSet.size;
  const penaltyXp = missedReminderDays * 5;
  const xp = Math.max(0, earnedXp - penaltyXp);

  let tierIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (xp >= RANK_TIERS[i].minXp) tierIdx = i;
  }

  const currentTier = RANK_TIERS[tierIdx];
  const nextTier = RANK_TIERS[tierIdx + 1] ?? null;
  const remainingXp = nextTier ? Math.max(0, nextTier.minXp - xp) : 0;
  const rankProgressPct = nextTier
    ? Math.min(100, Math.round(((xp - currentTier.minXp) / (nextTier.minXp - currentTier.minXp)) * 100))
    : 100;

  return {
    streakDays,
    streakAtRisk,
    xp,
    earnedXp,
    penaltyXp,
    missedReminderDays,
    rankId: currentTier.id,
    nextRankId: nextTier ? nextTier.id : null,
    remainingXp,
    rankProgressPct,
  };
}

export interface CoachNextStep {
  subject: string;
  topic?: string;
  recommendedMinutes: number;
  reason:
    | { type: 'overdue'; daysSince: number }
    | { type: 'weakest'; avgConfidence: number }
    | { type: 'topic'; remainingMinutes: number; pct: number }
    | { type: 'exam'; examName: string; daysLeft: number }
    | { type: 'steady' };
}

export interface CoachAnalysis {
  hasData: boolean;
  todayMinutes: number;
  yesterdayMinutes: number;
  sevenDayAvgMinutes: number;
  activeDayAvgMinutes: number;
  rolling7ActiveDays: number;
  prevSixDayAvgMinutes: number;
  rolling7Minutes: number;
  rolling30Minutes: number;
  allTimeMinutes: number;
  sessionCount: number;
  activeDaysCount: number;
  overallAvgConfidence: number | null;
  subjectAimsTotal: number;
  subjectAimsCompleted: number;
  weeklyTargetMinutes: number;
  weakest: SubjectMetric | null;
  strongest: SubjectMetric | null;
  subjectRankings: SubjectMetric[];
  subjectShareBreakdown: Array<{
    subject: string;
    totalMinutes: number;
    sharePct: number;
    avgConfidence: number;
    sessionCount: number;
  }>;
  confidenceTrend: ConfidenceTrendReport;
  recoveryPlan: StudyRecoveryPlan;
  overdue: InactivityAlert[];
  neverCount: number;
  neverSubjects: string[];
  recommendedTodayMinutes: number;
  recommendationReason:
    | { type: 'remaining'; remainingMinutes: number }
    | { type: 'exam'; examName: string; daysLeft: number }
    | { type: 'steady' };
  spotlightTopic: {
    topic: string;
    subject: string;
    remainingMinutes: number;
    pct: number;
  } | null;
  nextStep: CoachNextStep | null;
}

export function computeLocalCoachAnalysis(
  state: StudyAppState,
  todayYmd: string = getTodayYmd(),
): CoachAnalysis {
  const activeSessions = state.sessions.filter((s) => isSubjectVisible(s.subject, state));
  const hasData = activeSessions.length > 0;
  const rolling7 = getSessionsInRollingWindow(activeSessions, 7, todayYmd);
  const rolling30 = getSessionsInRollingWindow(activeSessions, 30, todayYmd);
  const yesterdayYmd = addDaysYmd(todayYmd, -1);

  const todayMinutes = activeSessions
    .filter((s) => s.date === todayYmd)
    .reduce((sum, s) => sum + s.minutes, 0);

  const yesterdayMinutes = activeSessions
    .filter((s) => s.date === yesterdayYmd)
    .reduce((sum, s) => sum + s.minutes, 0);

  const rolling7Minutes = rolling7.reduce((sum, s) => sum + s.minutes, 0);
  const rolling30Minutes = rolling30.reduce((sum, s) => sum + s.minutes, 0);
  const allTimeMinutes = activeSessions.reduce((sum, s) => sum + s.minutes, 0);
  const activeDaysCount = new Set(activeSessions.filter((s) => s.minutes > 0).map((s) => s.date)).size;
  const rolling7ActiveDays = new Set(rolling7.filter((s) => s.minutes > 0).map((s) => s.date)).size;
  const sevenDayAvgMinutes = Math.round(rolling7Minutes / 7);
  const activeDayAvgMinutes =
    rolling7ActiveDays > 0 ? Math.round(rolling7Minutes / rolling7ActiveDays) : 0;

  const overallAvgConfidence =
    activeSessions.length > 0
      ? Number(
          (
            activeSessions.reduce((sum, s) => sum + s.confidence, 0) / activeSessions.length
          ).toFixed(1),
        )
      : null;

  const visibleAims = state.subjectAims.filter((a) => isSubjectVisible(a.subject, state));
  const subjectAimsTotal = visibleAims.length;
  const subjectAimsCompleted = visibleAims.filter(
    (aim) => getSubjectAimActualMinutes(state.sessions, aim, '7d', todayYmd) >= aim.targetMinutes,
  ).length;

  const prevStart = addDaysYmd(todayYmd, -6);
  const prevEnd = yesterdayYmd;
  const prevSixTotal = activeSessions
    .filter((s) => s.date >= prevStart && s.date <= prevEnd)
    .reduce((sum, s) => sum + s.minutes, 0);
  const prevSixDayAvgMinutes = Math.round(prevSixTotal / 6);

  const metricsSource = rolling7.length > 0 ? rolling7 : activeSessions;
  const metrics = computeSubjectMetrics(metricsSource);
  const weakest = getWeakestSubject(metrics);
  const strongest = getStrongestSubject(metrics);
  const subjectRankings = [...metrics].sort((a, b) => a.avgConfidence - b.avgConfidence);

  const { overdue, never } = computeSubjectInactivityAlerts(state, todayYmd);

  const weeklyTarget = getEffectiveWeeklyGoalMinutes(state);
  const weeklyActual = rolling7Minutes;
  const remainingWeekly = Math.max(0, weeklyTarget - weeklyActual);
  const confidenceTrend = computeConfidenceTrend(activeSessions, todayYmd);
  const recoveryPlan = computeStudyRecoveryPlan(state, todayYmd);
  const metricsSum = Math.max(
    1,
    metrics.reduce((sum, m) => sum + m.totalMinutes, 0),
  );
  const studiedShareKeys = new Set(metrics.map((m) => m.subject.trim().toLowerCase()));
  const studiedShareRows = [...metrics]
    .sort((a, b) => b.totalMinutes - a.totalMinutes)
    .map((m) => ({
      subject: m.subject,
      totalMinutes: m.totalMinutes,
      sharePct: Math.round((m.totalMinutes / metricsSum) * 100),
      avgConfidence: Number(m.avgConfidence.toFixed(1)),
      sessionCount: m.sessionCount,
    }));
  const unstudiedShareRows = getActiveSubjects(state)
    .filter((subj) => !studiedShareKeys.has(subj.trim().toLowerCase()))
    .map((subj) => ({
      subject: subj,
      totalMinutes: 0,
      sharePct: 0,
      avgConfidence: 0,
      sessionCount: 0,
    }));
  const subjectShareBreakdown = [...studiedShareRows, ...unstudiedShareRows];

  const upcomingExam: (ExamItem & { daysLeft: number }) | null =
    state.exams
      .map((exam) => ({ ...exam, daysLeft: diffDaysYmd(exam.date, todayYmd) }))
      .filter((exam) => exam.daysLeft >= 0 && exam.daysLeft <= 14)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0] ?? null;

  let recommendedTodayMinutes = 90;
  let recommendationReason: CoachAnalysis['recommendationReason'] = { type: 'steady' };

  if (remainingWeekly > 0) {
    const balancedShare = Math.ceil(remainingWeekly / 3);
    recommendedTodayMinutes = Math.min(360, Math.max(45, balancedShare));
    recommendationReason = { type: 'remaining', remainingMinutes: remainingWeekly };
  } else if (upcomingExam) {
    recommendedTodayMinutes = upcomingExam.daysLeft <= 3 ? 180 : 120;
    recommendationReason = {
      type: 'exam',
      examName: upcomingExam.name,
      daysLeft: upcomingExam.daysLeft,
    };
  } else {
    recommendedTodayMinutes = Math.max(45, Math.min(180, sevenDayAvgMinutes || 60));
  }

  const incompleteTopics = state.topicAims
    .filter((aim) => isSubjectVisible(aim.subject, state))
    .map((aim) => {
      const actual = getTopicAimActualMinutes(state.sessions, aim, 'all', todayYmd);
      const remainingMinutes = Math.max(0, aim.targetMinutes - actual);
      const pct = Math.min(100, Math.round((actual / aim.targetMinutes) * 100));
      return { topic: aim.topic, subject: aim.subject, remainingMinutes, pct };
    })
    .filter((item) => item.remainingMinutes > 0)
    .sort((a, b) => b.pct - a.pct || a.remainingMinutes - b.remainingMinutes);

  const spotlightTopic = incompleteTopics[0] ?? null;

  let nextStep: CoachNextStep | null = null;
  if (hasData) {
    const topOverdue = overdue[0];
    if (upcomingExam && upcomingExam.daysLeft <= 3) {
      const matchedSubject =
        getActiveSubjects(state).find((s) =>
          upcomingExam.name.toLowerCase().includes(s.toLowerCase()),
        ) ??
        weakest?.subject ??
        'Mathematics';
      nextStep = {
        subject: matchedSubject,
        recommendedMinutes: 60,
        reason: { type: 'exam', examName: upcomingExam.name, daysLeft: upcomingExam.daysLeft },
      };
    } else if (weakest && weakest.avgConfidence <= 2.5) {
      nextStep = {
        subject: weakest.subject,
        recommendedMinutes: 60,
        reason: { type: 'weakest', avgConfidence: weakest.avgConfidence },
      };
    } else if (topOverdue) {
      nextStep = {
        subject: topOverdue.subject,
        recommendedMinutes: 45,
        reason: { type: 'overdue', daysSince: topOverdue.daysSince ?? 2 },
      };
    } else if (spotlightTopic) {
      nextStep = {
        subject: spotlightTopic.subject,
        topic: spotlightTopic.topic,
        recommendedMinutes: Math.max(25, Math.min(60, spotlightTopic.remainingMinutes)),
        reason: {
          type: 'topic',
          remainingMinutes: spotlightTopic.remainingMinutes,
          pct: spotlightTopic.pct,
        },
      };
    } else if (weakest) {
      nextStep = {
        subject: weakest.subject,
        recommendedMinutes: 45,
        reason: { type: 'weakest', avgConfidence: weakest.avgConfidence },
      };
    } else if (strongest) {
      nextStep = {
        subject: strongest.subject,
        recommendedMinutes: 45,
        reason: { type: 'steady' },
      };
    }
  }

  return {
    hasData,
    todayMinutes,
    yesterdayMinutes,
    sevenDayAvgMinutes,
    activeDayAvgMinutes,
    rolling7ActiveDays,
    prevSixDayAvgMinutes,
    rolling7Minutes,
    rolling30Minutes,
    allTimeMinutes,
    sessionCount: activeSessions.length,
    activeDaysCount,
    overallAvgConfidence,
    subjectAimsTotal,
    subjectAimsCompleted,
    weeklyTargetMinutes: weeklyTarget,
    weakest,
    strongest,
    subjectRankings,
    subjectShareBreakdown,
    confidenceTrend,
    recoveryPlan,
    overdue,
    neverCount: never.length,
    neverSubjects: never.map((n) => n.subject),
    recommendedTodayMinutes,
    recommendationReason,
    spotlightTopic,
    nextStep,
  };
}
