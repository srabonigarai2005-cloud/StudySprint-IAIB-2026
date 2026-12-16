import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { useState } from 'react';
import { getSubjectLabel, isSubjectVisible } from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  DashboardRange,
  Language,
  StreamProfileId,
  StudyAppState,
  TabId,
  ThemeMode,
} from '../types/study';
import {
  computeActionableSmartAlerts,
  computeAimVsActualRowsForRange,
  computeDailyActivitySeries,
  computeDashboardWindowSummary,
  computeSubjectBreakdownRowsForRange,
  computeSubjectMetrics,
  getEffectiveWeeklyGoalMinutes,
  getStrongestSubject,
  getWeakestSubject,
  type GamificationSummary,
  type SmartAlertPayload,
} from '../utils/analytics';
import {
  addDaysYmd,
  computeExamCountdownParts,
  formatDateRange,
  formatHours,
  formatHrMin,
  formatShortDate,
} from '../utils/dates';
import { LiveExamCountdownText } from './LiveExamCountdownText';
import {
  AimActualChart,
  DailyActivityChart,
  SubjectConfidenceChart,
  SubjectStudyTimeChart,
} from './StudyCharts';

interface DashboardTabProps {
  state: StudyAppState;
  todayYmd: string;
  clockNowMs: number;
  gamification: GamificationSummary;
  theme: ThemeMode;
  lang: Language;
  t: TranslationDictionary;
  range: DashboardRange;
  pickedDate: string;
  onChangeRange: (range: DashboardRange) => void;
  onChangePickedDate: (date: string) => void;
  onNavigate: (tab: TabId) => void;
  onOpenMoreSection?: (section: 'timer' | 'coach' | 'exams' | 'reminders') => void;
  onQuickLogSubject: (subject: string, dateYmd?: string) => void;
  onStartFocusTimer: (minutes: number, subject: string) => void;
  onAddExam: (name: string, date: string) => void;
  onSaveWeeklyGoal: (minutes: number) => void;
  onApplyStream: (stream: StreamProfileId) => void;
  onDismissOnboarding: () => void;
  onLoadSample: () => void;
}

const STREAM_OPTIONS: StreamProfileId[] = ['pcmb', 'pcm', 'commerce', 'humanities', 'custom'];

export function DashboardTab({
  state,
  todayYmd,
  clockNowMs,
  gamification,
  theme,
  lang,
  t,
  range,
  pickedDate,
  onChangeRange,
  onChangePickedDate,
  onNavigate,
  onOpenMoreSection,
  onQuickLogSubject,
  onStartFocusTimer,
  onAddExam,
  onSaveWeeklyGoal,
  onApplyStream,
  onDismissOnboarding,
  onLoadSample,
}: DashboardTabProps) {
  const [aimChartType, setAimChartType] = useState<'bar' | 'rings'>('bar');
  const [aimMetricMode, setAimMetricMode] = useState<'compare' | 'actual'>('compare');
  const [draftStream, setDraftStream] = useState<StreamProfileId>(state.streamProfile);
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);
  const [goalHoursInput, setGoalHoursInput] = useState('');
  const [goalError, setGoalError] = useState('');
  const [examFormOpen, setExamFormOpen] = useState(false);
  const [quickExamName, setQuickExamName] = useState('');
  const [quickExamDate, setQuickExamDate] = useState(() => addDaysYmd(todayYmd, 14));
  const [quickExamError, setQuickExamError] = useState('');

  const effectiveWeeklyGoalMinutes = getEffectiveWeeklyGoalMinutes(state);
  const isBlankDashboard =
    state.sessions.length === 0 &&
    effectiveWeeklyGoalMinutes === 0 &&
    state.subjectAims.length === 0 &&
    state.topicAims.length === 0 &&
    state.exams.length === 0;

  const summary = computeDashboardWindowSummary(state, range, pickedDate, todayYmd);
  const { resolution, windowSessions, actualMinutes, targetMinutes, remainingMinutes, surplusMinutes, progressPct } =
    summary;

  const aimRows = computeAimVsActualRowsForRange(state, range, pickedDate, todayYmd);
  const breakdownRows = computeSubjectBreakdownRowsForRange(state, range, pickedDate, todayYmd);
  const smartReport = computeActionableSmartAlerts(state, range, pickedDate, todayYmd, clockNowMs);

  const todaySessions = state.sessions.filter(
    (s) => s.date === todayYmd && isSubjectVisible(s.subject, state),
  );
  const todayActualMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0);
  const todayAimMinutes = computeAimVsActualRowsForRange(state, 'today', todayYmd, todayYmd).reduce(
    (sum, r) => sum + r.aimMinutes,
    0,
  );

  const windowMetrics = computeSubjectMetrics(windowSessions);
  const todayMetrics = computeSubjectMetrics(todaySessions);
  const weakest = getWeakestSubject(windowMetrics);
  const strongestWindow = getStrongestSubject(windowMetrics);
  const strongestToday = getStrongestSubject(todayMetrics);

  const avgConfidence =
    windowSessions.length > 0
      ? (
          windowSessions.reduce((sum, s) => sum + s.confidence, 0) / windowSessions.length
        ).toFixed(1)
      : null;

  const dailyWindowMode: 7 | 30 = range === '30d' ? 30 : 7;
  const visibleSessions = state.sessions.filter((s) => isSubjectVisible(s.subject, state));
  const dailySeries = computeDailyActivitySeries(visibleSessions, dailyWindowMode, todayYmd);
  const hasAnyDailyActivity = dailySeries.some((d) => d.minutes > 0);

  const upcomingExams = state.exams
    .map((exam) => ({
      ...exam,
      countdown: computeExamCountdownParts(exam.date, clockNowMs, todayYmd),
    }))
    .filter((exam) => !exam.countdown.isPast)
    .sort((a, b) => a.countdown.calendarDaysLeft - b.countdown.calendarDaysLeft);

  const rangeTitle =
    range === 'today'
      ? t.dashboard.titleToday
      : range === 'yesterday'
        ? t.dashboard.titleYesterday
        : range === 'date'
          ? t.dashboard.titlePickedDate(formatShortDate(resolution.startYmd, lang, true))
          : range === '30d'
            ? t.dashboard.title30d
            : t.dashboard.title7d;

  const rangeSubtitleDate = resolution.isSingleDay
    ? formatShortDate(resolution.startYmd, lang, true)
    : formatDateRange(resolution.startYmd, resolution.endYmd, lang);

  // SVG Circular Progress Ring geometry
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressPct / 100);

  const windowStrongestTag =
    range === 'today'
      ? t.dashboard.rangeToday
      : range === 'yesterday'
        ? t.dashboard.rangeYesterday
        : range === 'date'
          ? formatShortDate(resolution.startYmd, lang, true)
          : range === '30d'
            ? t.dashboard.kpi.strongestWindow30d
            : t.dashboard.kpi.strongestWindow7d;

  function handleQuickAddExam(e: React.FormEvent) {
    e.preventDefault();
    const clean = quickExamName.trim();
    if (!clean) {
      setQuickExamError(t.more.exams.errorName);
      return;
    }
    if (!quickExamDate) {
      setQuickExamError(t.more.exams.errorDate);
      return;
    }
    onAddExam(clean, quickExamDate);
    setQuickExamName('');
    setQuickExamError('');
    setExamFormOpen(false);
  }

  function openWeeklyGoalEditor() {
    setGoalHoursInput(
      effectiveWeeklyGoalMinutes > 0
        ? String(Number((effectiveWeeklyGoalMinutes / 60).toFixed(2)))
        : '',
    );
    setGoalError('');
    setGoalEditorOpen(true);
  }

  function handleSubmitWeeklyGoal(e: React.FormEvent) {
    e.preventDefault();
    const raw = goalHoursInput.trim();
    const parsed = Number(raw);
    if (!raw || !Number.isFinite(parsed) || parsed <= 0 || parsed > 168) {
      setGoalError(t.dashboard.weeklyGoal.errorInvalid);
      return;
    }
    const mins = Math.max(1, Math.round(parsed * 60));
    onSaveWeeklyGoal(mins);
    setGoalEditorOpen(false);
    setGoalError('');
  }

  const parsedGoalHours = Number(goalHoursInput.trim());
  const validGoalPreviewMins =
    goalHoursInput.trim() !== '' &&
    Number.isFinite(parsedGoalHours) &&
    parsedGoalHours > 0 &&
    parsedGoalHours <= 168
      ? Math.round(parsedGoalHours * 60)
      : null;

  return (
    <div className="tab-enter space-y-6">
      {/* Quick Start Card for first-time / empty browser state */}
      {isBlankDashboard && (
        <section className="rounded-xl border border-teal-600/30 bg-teal-50/70 p-4 dark:border-teal-400/30 dark:bg-teal-950/30 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {t.dashboard.quickStart.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {t.dashboard.quickStart.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('log')}
                className="min-h-[36px] rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                {t.dashboard.quickStart.logFirstBtn}
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.dashboard.quickStart.loadDemoBtn}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Dismissible First-Run Stream Selector Card */}
      {!state.onboardingDismissed && (
        <section className="rounded-xl border border-teal-600/30 bg-teal-50/55 p-4 dark:border-teal-400/30 dark:bg-teal-950/25 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {t.streams.onboardingTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {t.streams.onboardingSub}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {STREAM_OPTIONS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDraftStream(id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    draftStream === id
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {t.streams.profiles[id].name}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onApplyStream(draftStream)}
                className="min-h-[36px] rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap dark:bg-teal-500 dark:text-slate-950"
              >
                {t.streams.applyBtn}
              </button>
              <button
                type="button"
                onClick={onDismissOnboarding}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {t.streams.skipBtn}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Page Title, Quick Tools & Unified Window / Date Switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[28px] text-balance">
            {rangeTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
              {rangeSubtitleDate}
            </span>
            <span className="mx-1.5 text-slate-400 dark:text-slate-600" aria-hidden="true">·</span>
            <span>{resolution.isSingleDay ? t.dashboard.singleDayNote : t.dashboard.rollingNote}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => (onOpenMoreSection ? onOpenMoreSection('timer') : onNavigate('more'))}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
            >
              <Timer className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              {t.dashboard.quickFocusTimer}
            </button>
            <button
              type="button"
              onClick={() => (onOpenMoreSection ? onOpenMoreSection('coach') : onNavigate('more'))}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              {t.dashboard.quickAiCoach}
            </button>
          </div>

          <DateWindowSelector
            range={range}
            pickedDate={pickedDate}
            todayYmd={todayYmd}
            t={t}
            onChangeRange={onChangeRange}
            onChangePickedDate={onChangePickedDate}
            idPrefix="home-top"
          />
        </div>
      </div>

      {/* Dominant Focal Anchor: Progress Ring + Target/Actual Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="relative h-36 w-36 shrink-0">
            <svg
              viewBox="0 0 136 136"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${progressPct}% ${t.dashboard.completeSuffix}`}
            >
              <circle
                cx="68"
                cy="68"
                r={ringRadius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="68"
                cy="68"
                r={ringRadius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="stroke-teal-700 transition-[stroke-dashoffset] duration-500 ease-out dark:stroke-teal-400"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
                {targetMinutes > 0 ? `${progressPct}%` : '—'}
              </span>
              <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.completeSuffix}
              </span>
            </div>
          </div>

          <div className="w-full min-w-0 flex-1 space-y-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.dashboard.actualLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('log')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    {t.dashboard.logStudyBtn}
                  </button>
                </div>
                <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50 sm:text-2xl">
                  {formatHours(actualMinutes, 1)} {t.units.hrs}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {actualMinutes.toLocaleString()} {t.units.mins}
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {range === '7d' ? t.dashboard.weeklyGoal.label : t.dashboard.targetLabel}
                  </p>
                  {(range === '7d' || effectiveWeeklyGoalMinutes === 0) && !goalEditorOpen && (
                    <button
                      type="button"
                      onClick={openWeeklyGoalEditor}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      {effectiveWeeklyGoalMinutes > 0
                        ? t.dashboard.weeklyGoal.editBtn
                        : t.dashboard.weeklyGoal.createBtn}
                    </button>
                  )}
                </div>
                {targetMinutes > 0 ? (
                  <>
                    <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50 sm:text-2xl">
                      {formatHours(targetMinutes, 1)} {t.units.hrs}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {targetMinutes.toLocaleString()} {t.units.mins}
                    </p>
                  </>
                ) : (
                  <div className="mt-1">
                    <p className="text-base font-semibold text-slate-500 dark:text-slate-400">
                      {t.dashboard.noTargetSet}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button
                        type="button"
                        onClick={openWeeklyGoalEditor}
                        className="inline-flex items-center gap-1 rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                      >
                        <Target className="h-3 w-3" aria-hidden="true" />
                        {t.dashboard.weeklyGoal.createBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('aim')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                      >
                        {t.dashboard.setAimLink}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {surplusMinutes > 0 ? t.dashboard.exceededLabel : t.dashboard.remainingLabel}
                </p>
                <p
                  className={`mt-1 font-mono text-xl font-semibold tabular-nums sm:text-2xl ${
                    targetMinutes === 0
                      ? 'text-slate-400 dark:text-slate-500'
                      : remainingMinutes === 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {targetMinutes === 0
                    ? '—'
                    : surplusMinutes > 0
                      ? `+${formatHours(surplusMinutes, 1)} ${t.units.hrs}`
                      : `${formatHours(remainingMinutes, 1)} ${t.units.hrs}`}
                </p>
                <p className="truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {targetMinutes === 0
                    ? ''
                    : surplusMinutes > 0
                      ? `${surplusMinutes.toLocaleString()} ${t.units.mins}`
                      : remainingMinutes === 0
                        ? t.dashboard.kpi.targetReached
                        : summary.isFinalDay
                          ? t.dashboard.kpi.dueTodayPace(formatHours(remainingMinutes, 1))
                          : t.dashboard.kpi.paceDaysLeft(
                              summary.dailyPaceHours,
                              summary.remainingDaysInWindow,
                            )}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.dashboard.todayProgressLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50 sm:text-2xl">
                  {formatHours(todayActualMinutes, 1)} {t.units.hrs}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {todayAimMinutes > 0
                    ? `/ ${formatHours(todayAimMinutes, 1)} ${t.units.hrs} (${todayActualMinutes} ${t.units.mins})`
                    : `${todayActualMinutes} ${t.units.mins}`}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-teal-700 transition-transform duration-500 ease-out dark:bg-teal-400"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
              {targetMinutes > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-slate-600 dark:text-slate-300">
                    <strong className="font-mono font-semibold text-slate-900 dark:text-slate-50">
                      {formatHours(actualMinutes, 1)}h
                    </strong>{' '}
                    / {formatHours(targetMinutes, 1)}h ({progressPct}%)
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      remainingMinutes === 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {surplusMinutes > 0
                      ? t.dashboard.charts.hoursAheadShort(formatHours(surplusMinutes, 1))
                      : remainingMinutes === 0
                        ? t.dashboard.kpi.targetReached
                        : t.dashboard.charts.hoursLeftShort(formatHours(remainingMinutes, 1))}
                  </span>
                </div>
              )}
            </div>

            {goalEditorOpen && (
              <form
                onSubmit={handleSubmitWeeklyGoal}
                noValidate
                className="rounded-lg border border-teal-700/25 bg-slate-50/90 p-3.5 dark:border-teal-400/25 dark:bg-slate-900/70"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor="home-weekly-goal-hours"
                    className="text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {effectiveWeeklyGoalMinutes > 0
                      ? t.dashboard.weeklyGoal.editTitle
                      : t.dashboard.weeklyGoal.createTitle}
                  </label>
                  {validGoalPreviewMins !== null && (
                    <span className="font-mono text-[11px] font-medium text-teal-700 tabular-nums dark:text-teal-400">
                      {t.dashboard.weeklyGoal.preview(
                        validGoalPreviewMins,
                        (validGoalPreviewMins / 7 / 60).toFixed(1),
                      )}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    id="home-weekly-goal-hours"
                    type="number"
                    inputMode="decimal"
                    min="0.5"
                    max="168"
                    step="0.5"
                    value={goalHoursInput}
                    onChange={(e) => {
                      setGoalHoursInput(e.target.value);
                      setGoalError('');
                    }}
                    placeholder={t.dashboard.weeklyGoal.placeholder}
                    className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:focus:border-teal-400"
                  />
                  {[15, 25, 30, 40, 45].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => {
                        setGoalHoursInput(String(hrs));
                        setGoalError('');
                      }}
                      className={`rounded-md border px-2 py-1 text-xs font-medium tabular-nums transition-colors ${
                        goalHoursInput.trim() === String(hrs)
                          ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {hrs}h
                    </button>
                  ))}
                  <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    <button
                      type="submit"
                      className="min-h-[34px] rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                    >
                      {t.dashboard.weeklyGoal.saveBtn}
                    </button>
                    {effectiveWeeklyGoalMinutes > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveWeeklyGoal(0);
                          setGoalEditorOpen(false);
                          setGoalError('');
                        }}
                        className="min-h-[34px] rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      >
                        {t.common.clear}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setGoalEditorOpen(false);
                        setGoalError('');
                      }}
                      className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {t.common.cancel}
                    </button>
                  </div>
                </div>

                {validGoalPreviewMins !== null &&
                  validGoalPreviewMins / 7 / 60 > state.dailySoftCapHours && (
                    <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {t.dashboard.weeklyGoal.softCapHint(
                        (validGoalPreviewMins / 7 / 60).toFixed(1),
                        state.dailySoftCapHours,
                      )}
                    </p>
                  )}

                {goalError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {goalError}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Exam Countdown directly on Home */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-start gap-2">
            <CalendarClock
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.dashboard.examCountdown.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.examCountdown.subtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setExamFormOpen((prev) => {
                  const next = !prev;
                  if (next) setQuickExamDate(addDaysYmd(todayYmd, 14));
                  return next;
                });
                setQuickExamError('');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.dashboard.examCountdown.addExamBtn}
            </button>
            {upcomingExams.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onOpenMoreSection ? onOpenMoreSection('exams') : onNavigate('more')
                }
                className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100"
              >
                {t.dashboard.examCountdown.manageBtn}
              </button>
            )}
          </div>
        </div>

        {examFormOpen && (
          <form
            onSubmit={handleQuickAddExam}
            noValidate
            className="mb-3.5 flex flex-col gap-2.5 rounded-lg border border-teal-700/25 bg-slate-50/90 p-3.5 dark:border-teal-400/25 dark:bg-slate-900/70 sm:flex-row sm:items-end"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor="home-exam-name"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.more.exams.nameLabel}
              </label>
              <input
                id="home-exam-name"
                type="text"
                value={quickExamName}
                onChange={(e) => {
                  setQuickExamName(e.target.value);
                  setQuickExamError('');
                }}
                placeholder={t.more.exams.namePlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            </div>
            <div>
              <label
                htmlFor="home-exam-date"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.more.exams.dateLabel}
              </label>
              <input
                id="home-exam-date"
                type="date"
                min={todayYmd}
                value={quickExamDate}
                onChange={(e) => {
                  setQuickExamDate(e.target.value);
                  setQuickExamError('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="min-h-[34px] rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950"
              >
                {t.more.exams.addBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setExamFormOpen(false);
                  setQuickExamError('');
                }}
                className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                {t.common.cancel}
              </button>
            </div>
            {quickExamError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400 sm:basis-full">
                {quickExamError}
              </p>
            )}
          </form>
        )}

        {upcomingExams.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.examCountdown.emptyHint}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingExams.slice(0, 6).map((exam) => {
              const { calendarDaysLeft, isToday } = exam.countdown;
              const isUrgent = calendarDaysLeft <= 7;
              const isSoon = !isUrgent && calendarDaysLeft <= 30;
              const cardClasses = isUrgent
                ? 'border-rose-300 bg-rose-50/75 dark:border-rose-800/70 dark:bg-rose-950/30'
                : isSoon
                  ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/25'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50';
              const countdownTextClass = isUrgent
                ? 'text-rose-700 dark:text-rose-300'
                : isSoon
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-teal-700 dark:text-teal-400';

              return (
                <div
                  key={exam.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 ${cardClasses}`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {exam.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {formatShortDate(exam.date, lang, true)}
                      {(isToday || isUrgent || isSoon) && (
                        <>
                          <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
                          <span className={`font-semibold ${countdownTextClass}`}>
                            {isToday
                              ? t.dashboard.examCountdown.todayUrgent
                              : isUrgent
                                ? t.dashboard.examCountdown.urgentBadge
                                : t.dashboard.examCountdown.soonBadge}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <LiveExamCountdownText
                    examDate={exam.date}
                    t={t}
                    mode="dashboard"
                    className={`shrink-0 font-mono text-xs font-bold tabular-nums ${countdownTextClass}`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Actionable Smart Alerts & Coach */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.alerts.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.alerts.subtitle}
            </p>
          </div>
          {targetMinutes === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('aim')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {t.dashboard.setAimLink}
            </button>
          )}
        </div>

        {/* 3-Column Smart Alerts Summary Strip */}
        {(windowMetrics.length > 0 || smartReport.summary.inactiveSubjects.length > 0) && (
          <div className="mb-3 grid grid-cols-1 gap-2 rounded-lg border border-slate-200/80 bg-slate-50/75 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50 sm:grid-cols-3">
            <div className="min-w-0">
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                {t.dashboard.alerts.summaryGoingWell}
              </p>
              <p className="mt-0.5 truncate text-slate-700 dark:text-slate-200">
                {smartReport.summary.goingWellSubjects.length > 0
                  ? smartReport.summary.goingWellSubjects
                      .map((s) => getSubjectLabel(s, lang))
                      .join(', ')
                  : t.dashboard.alerts.summaryNone}
              </p>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-rose-700 dark:text-rose-400">
                {t.dashboard.alerts.summaryWeakest}
              </p>
              <p className="mt-0.5 truncate text-slate-700 tabular-nums dark:text-slate-200">
                {smartReport.summary.weakest
                  ? `${getSubjectLabel(smartReport.summary.weakest.subject, lang)} (${smartReport.summary.weakest.avgConfidence.toFixed(1)}/5)`
                  : t.dashboard.alerts.summaryNone}
              </p>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-amber-700 dark:text-amber-400">
                {t.dashboard.alerts.summaryInactive}
              </p>
              {smartReport.summary.inactiveSubjects.length > 0 ? (
                <div className="mt-1 space-y-1">
                  {smartReport.summary.inactiveSubjects.slice(0, 3).map((item) => {
                    const isUrgentGap = item.daysSince === null || item.daysSince >= 3;
                    const gapBadge =
                      item.daysSince !== null ? `${item.daysSince}d` : t.dashboard.alerts.neverShort;
                    return (
                      <div
                        key={`sum-inact-${item.subject}`}
                        className="flex items-center justify-between gap-2 text-xs tabular-nums"
                      >
                        <span className="min-w-0 truncate text-slate-800 dark:text-slate-200">
                          {getSubjectLabel(item.subject, lang)}{' '}
                          <span
                            className={`font-mono font-semibold ${
                              isUrgentGap
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            ({gapBadge})
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onQuickLogSubject(
                                item.subject,
                                resolution.isSingleDay ? resolution.startYmd : undefined,
                              )
                            }
                            className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
                          >
                            {t.dashboard.alerts.actionLogBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartFocusTimer(isUrgentGap ? 45 : 30, item.subject)}
                            aria-label={`${t.dashboard.alerts.actionTimerBtn}: ${getSubjectLabel(item.subject, lang)}`}
                            className="inline-flex items-center gap-0.5 font-semibold text-slate-600 hover:text-teal-700 hover:underline dark:text-slate-300 dark:hover:text-teal-400"
                          >
                            <Timer className="h-3 w-3" aria-hidden="true" />
                            <span>{t.dashboard.alerts.actionTimerBtn}</span>
                          </button>
                        </span>
                      </div>
                    );
                  })}
                  {smartReport.summary.inactiveSubjects.length > 3 && (
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      +{smartReport.summary.inactiveSubjects.length - 3} (
                      {smartReport.summary.inactiveSubjects
                        .slice(3)
                        .map((i) => getSubjectLabel(i.subject, lang))
                        .join(', ')}
                      )
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-0.5 text-slate-700 dark:text-slate-200">
                  {t.dashboard.alerts.summaryNone}
                </p>
              )}
            </div>
          </div>
        )}

        {smartReport.alerts.length === 0 ? (
          <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
            {targetMinutes === 0 ? t.dashboard.alerts.noTargetAlert : t.dashboard.alerts.noActiveAlerts}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {smartReport.alerts.map((alert) => (
              <SmartAlertRow
                key={alert.id}
                alert={alert}
                range={range}
                lang={lang}
                t={t}
                onQuickLog={() =>
                  alert.subject
                    ? onQuickLogSubject(alert.subject, resolution.isSingleDay ? resolution.startYmd : undefined)
                    : onNavigate('log')
                }
                onStartTimer={() =>
                  onStartFocusTimer(
                    alert.recommendedMinutes ?? 45,
                    alert.subject ?? '',
                  )
                }
                onEditGoal={openWeeklyGoalEditor}
              />
            ))}
          </div>
        )}

        {/* Subject Recency Tracker (stream-filtered, sorted urgent-first) */}
        {smartReport.recency.length > 0 && (
          <div className="mt-4 border-t border-slate-200 pt-3.5 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {t.dashboard.alerts.recencyTitle}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {[...smartReport.recency]
                .sort((a, b) => {
                  const rank = (item: typeof a) => {
                    if (item.status === 'due' && (item.daysSince ?? 0) >= 3) return 0;
                    if (item.status === 'never') return 1;
                    if (item.status === 'due') return 2;
                    if (item.status === 'recent') return 3;
                    return 4;
                  };
                  const diff = rank(a) - rank(b);
                  if (diff !== 0) return diff;
                  if ((a.daysSince ?? -1) !== (b.daysSince ?? -1)) {
                    return (b.daysSince ?? -1) - (a.daysSince ?? -1);
                  }
                  return a.subject.localeCompare(b.subject);
                })
                .map((item) => {
                const isDueUrgent = item.status === 'due' && (item.daysSince ?? 0) >= 3;
                const isNever = item.status === 'never';
                const isUrgent = isDueUrgent || isNever;
                const isPlanSoon = item.status === 'due' && !isDueUrgent;
                const statusText =
                  item.status === 'today'
                    ? t.dashboard.alerts.recencyToday
                    : item.status === 'recent'
                      ? item.daysSince === 1
                        ? t.dashboard.alerts.recencyYesterday
                        : t.dashboard.alerts.recencyDaysAgo(item.daysSince ?? 1)
                      : item.status === 'due'
                        ? isDueUrgent
                          ? `${item.daysSince}d · ${t.dashboard.alerts.recencyUrgent}`
                          : t.dashboard.alerts.recencyDue
                        : t.dashboard.alerts.recencyNever;
                const statusColor =
                  item.status === 'today'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : isUrgent
                      ? 'text-rose-700 font-semibold dark:text-rose-400'
                      : isPlanSoon
                        ? 'text-amber-700 font-semibold dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400';
                const cardStyle = isUrgent
                  ? 'border-rose-300/90 bg-rose-50/75 dark:border-rose-500/40 dark:bg-rose-950/25'
                  : isPlanSoon
                    ? 'border-amber-300/80 bg-amber-50/65 dark:border-amber-500/35 dark:bg-amber-950/20'
                    : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50';

                return (
                  <div
                    key={item.subject}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${cardStyle}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {getSubjectLabel(item.subject, lang)}
                      </p>
                      <p className={`truncate text-[11px] font-medium tabular-nums ${statusColor}`}>
                        {statusText}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {(isUrgent || isPlanSoon) && (
                        <button
                          type="button"
                          onClick={() => onStartFocusTimer(isUrgent ? 45 : 30, item.subject)}
                          aria-label={`${t.dashboard.alerts.actionTimerBtn}: ${getSubjectLabel(item.subject, lang)}`}
                          title={t.dashboard.alerts.actionTimerBtn}
                          className="inline-flex min-h-[28px] items-center justify-center rounded border border-slate-300/80 bg-white/90 px-1.5 text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-teal-400"
                        >
                          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickLogSubject(item.subject)}
                        className="min-h-[28px] font-semibold text-teal-700 hover:underline whitespace-nowrap dark:text-teal-400"
                      >
                        {t.dashboard.alerts.actionLogBtn}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 5-Metric KPI Strip */}
      <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
        <div className="p-4 sm:border-b sm:border-r sm:border-slate-200 dark:sm:border-slate-800 lg:border-b-0 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {resolution.isSingleDay
              ? t.dashboard.kpi.totalStudiedDay(rangeTitle)
              : range === '30d'
                ? t.dashboard.kpi.totalStudied30d
                : t.dashboard.kpi.totalStudied7d}
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {formatHours(actualMinutes, 1)} {t.units.hrs}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {actualMinutes.toLocaleString()} {t.units.mins} · {windowSessions.length}{' '}
            {windowSessions.length === 1 ? t.units.session : t.units.sessions}
          </p>
        </div>

        <div className="p-4 sm:border-b sm:border-slate-200 dark:sm:border-slate-800 lg:border-b-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.kpi.weakestSubject}
          </p>
          <p className="mt-1.5 truncate text-lg font-semibold text-rose-700 dark:text-rose-400">
            {weakest ? getSubjectLabel(weakest.subject, lang) : t.common.noneYet}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {weakest
              ? `${weakest.avgConfidence.toFixed(1)}/5 · ${formatHours(weakest.totalMinutes, 1)} ${t.units.hrs}`
              : t.dashboard.kpi.weakestHint}
          </p>
        </div>

        <div className="p-4 sm:border-b sm:border-r sm:border-slate-200 dark:sm:border-slate-800 lg:border-b-0 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.kpi.strongestSubject}
          </p>
          <p className="mt-1.5 truncate text-lg font-semibold text-emerald-700 dark:text-emerald-400">
            {strongestWindow ? getSubjectLabel(strongestWindow.subject, lang) : t.common.noneYet}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {strongestWindow ? `${windowStrongestTag} ${strongestWindow.avgConfidence.toFixed(1)}/5 · ` : ''}
            {t.dashboard.kpi.strongestToday}:{' '}
            {strongestToday ? getSubjectLabel(strongestToday.subject, lang) : '—'}
          </p>
        </div>

        <div className="p-4 sm:border-b sm:border-slate-200 dark:sm:border-slate-800 lg:border-b-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.kpi.remainingTarget}
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {targetMinutes > 0 ? `${formatHours(remainingMinutes, 1)} ${t.units.hrs}` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {targetMinutes === 0
              ? t.dashboard.noTargetSet
              : remainingMinutes === 0
                ? t.dashboard.kpi.targetReached
                : summary.isFinalDay
                  ? t.dashboard.kpi.dueTodayPace(formatHours(remainingMinutes, 1))
                  : t.dashboard.kpi.paceDaysLeft(
                      summary.dailyPaceHours,
                      summary.remainingDaysInWindow,
                    )}
          </p>
        </div>

        <div className="p-4 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.kpi.avgConfidence}
          </p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {avgConfidence ? `${avgConfidence} / 5` : '—'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {t.dashboard.kpi.streakXpSub(gamification.streakDays, gamification.xp)}
          </p>
          {gamification.streakAtRisk && (
            <p className="mt-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              {t.header.streakAtRisk}
            </p>
          )}
        </div>
      </section>

      {/* Responsive Interactive Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {aimMetricMode === 'actual'
                  ? t.dashboard.charts.actualStudyTab
                  : t.dashboard.charts.aimVsActualTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.charts.aimVsActualSub}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setAimMetricMode('compare')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    aimMetricMode === 'compare'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.dashboard.charts.compareAimTab}
                </button>
                <button
                  type="button"
                  onClick={() => setAimMetricMode('actual')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    aimMetricMode === 'actual'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.dashboard.charts.actualStudyTab}
                </button>
              </div>

              <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setAimChartType('bar')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    aimChartType === 'bar'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.dashboard.charts.barMode}
                </button>
                <button
                  type="button"
                  onClick={() => setAimChartType('rings')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    aimChartType === 'rings'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {t.dashboard.charts.progressRingsMode}
                </button>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <DateWindowSelector
              range={range}
              pickedDate={pickedDate}
              todayYmd={todayYmd}
              t={t}
              onChangeRange={onChangeRange}
              onChangePickedDate={onChangePickedDate}
              idPrefix="aim-card"
              compact
            />
          </div>

          {aimRows.length > 0 || breakdownRows.length > 0 ? (
            <div className="space-y-4">
              {aimRows.length > 0 ? (
                <>
                  <AimActualChart
                    rows={aimRows}
                    chartType={aimChartType}
                    showActualOnly={aimMetricMode === 'actual'}
                    theme={theme}
                    lang={lang}
                    t={t}
                  />

                  {!aimRows.some((r) => r.aimMinutes > 0) && targetMinutes > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/75 px-3 py-2 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-900/50">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {range === '7d' ? t.dashboard.weeklyGoal.label : t.dashboard.targetLabel}:{' '}
                        <strong className="font-mono text-slate-900 dark:text-slate-50">
                          {formatHours(actualMinutes, 1)} / {formatHours(targetMinutes, 1)} {t.units.hrs}
                        </strong>{' '}
                        ({progressPct}%)
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          remainingMinutes === 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {surplusMinutes > 0
                          ? t.dashboard.charts.surplusNote(formatHrMin(surplusMinutes, t.units))
                          : remainingMinutes === 0
                            ? t.dashboard.kpi.targetReached
                            : t.dashboard.charts.remainingNote(formatHrMin(remainingMinutes, t.units))}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <EmptyChartState
                  t={t}
                  onLog={() => onNavigate('log')}
                  onLoadSample={onLoadSample}
                />
              )}

              {/* Subject Breakdown directly below Aim vs. Actual (zero horizontal scroll on mobile, mini progress + confidence indicators) */}
              {breakdownRows.length > 0 && (
                <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t.dashboard.charts.breakdownTitle}
                  </p>

                  {/* Mobile-scannable stacked breakdown */}
                  <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800/70">
                    {breakdownRows.map((row) => {
                      const hasAim = row.aimMinutes > 0;
                      const pct = hasAim
                        ? Math.min(100, Math.round((row.actualMinutes / row.aimMinutes) * 100))
                        : 0;
                      const diffMins = row.actualMinutes - row.aimMinutes;
                      const confLevel =
                        row.avgConfidence !== null
                          ? (Math.max(1, Math.min(5, Math.round(row.avgConfidence))) as 1 | 2 | 3 | 4 | 5)
                          : null;
                      const confClass =
                        row.avgConfidence === null
                          ? 'text-slate-400 dark:text-slate-500'
                          : row.avgConfidence < 2.75
                            ? 'text-rose-700 dark:text-rose-400'
                            : row.avgConfidence < 3.75
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400';

                      return (
                        <div key={`bd-m-${row.subject}`} className="space-y-1.5 py-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {getSubjectLabel(row.subject, lang)}
                            </span>
                            <span className={`shrink-0 font-mono font-semibold tabular-nums ${confClass}`}>
                              {row.avgConfidence !== null && confLevel !== null
                                ? `${row.avgConfidence.toFixed(1)}/5 · ${t.log.confidenceLevels[confLevel]}`
                                : '—'}
                            </span>
                          </div>
                          {hasAim && (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className={`h-full w-full origin-left rounded-full ${
                                  diffMins >= 0
                                    ? 'bg-emerald-600 dark:bg-emerald-400'
                                    : 'bg-teal-700 dark:bg-teal-400'
                                }`}
                                style={{ transform: `scaleX(${pct / 100})` }}
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                            <span className="text-slate-600 dark:text-slate-300">
                              {hasAim
                                ? `${formatHours(row.actualMinutes, 1)}h / ${formatHours(row.aimMinutes, 1)}h (${pct}%)`
                                : `${formatHours(row.actualMinutes, 1)}h`}
                            </span>
                            <span
                              className={
                                !hasAim
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : diffMins === 0
                                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                    : diffMins > 0
                                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                      : 'font-semibold text-amber-700 dark:text-amber-400'
                              }
                            >
                              {!hasAim
                                ? '—'
                                : diffMins === 0
                                  ? t.dashboard.charts.targetMetShort
                                  : diffMins > 0
                                    ? t.dashboard.charts.hoursAheadShort(formatHours(diffMins, 1))
                                    : t.dashboard.charts.hoursLeftShort(formatHours(Math.abs(diffMins), 1))}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop aligned breakdown table */}
                  <div className="hidden sm:block">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="py-1.5 pr-2">{t.dashboard.charts.colSubject}</th>
                          <th className="px-2 py-1.5">{t.dashboard.charts.colProgress}</th>
                          <th className="px-2 py-1.5 text-right">{t.dashboard.charts.colRemaining}</th>
                          <th className="py-1.5 pl-2 text-right">{t.dashboard.charts.colConf}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {breakdownRows.map((row) => {
                          const diffMins = row.actualMinutes - row.aimMinutes;
                          const hasAim = row.aimMinutes > 0;
                          const pct = hasAim
                            ? Math.min(100, Math.round((row.actualMinutes / row.aimMinutes) * 100))
                            : 0;
                          const confLevel =
                            row.avgConfidence !== null
                              ? (Math.max(1, Math.min(5, Math.round(row.avgConfidence))) as 1 | 2 | 3 | 4 | 5)
                              : null;
                          const confClass =
                            row.avgConfidence === null
                              ? 'text-slate-400 dark:text-slate-500'
                              : row.avgConfidence < 2.75
                                ? 'text-rose-700 dark:text-rose-400'
                                : row.avgConfidence < 3.75
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400';

                          return (
                            <tr key={`bd-${row.subject}`}>
                              <td className="py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">
                                {getSubjectLabel(row.subject, lang)}
                              </td>
                              <td className="px-2 py-2 font-mono tabular-nums">
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {hasAim
                                      ? `${formatHours(row.actualMinutes, 1)}h / ${formatHours(row.aimMinutes, 1)}h`
                                      : `${formatHours(row.actualMinutes, 1)}h`}
                                  </span>
                                  {hasAim && (
                                    <span className="text-slate-500 dark:text-slate-400">
                                      {pct}%
                                    </span>
                                  )}
                                </div>
                                {hasAim && (
                                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div
                                      className={`h-full w-full origin-left rounded-full ${
                                        diffMins >= 0
                                          ? 'bg-emerald-600 dark:bg-emerald-400'
                                          : 'bg-teal-700 dark:bg-teal-400'
                                      }`}
                                      style={{ transform: `scaleX(${pct / 100})` }}
                                    />
                                  </div>
                                )}
                              </td>
                              <td
                                className={`px-2 py-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                  !hasAim
                                    ? 'text-slate-400 dark:text-slate-500'
                                    : diffMins >= 0
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {!hasAim
                                  ? '—'
                                  : diffMins === 0
                                    ? t.dashboard.charts.targetMetShort
                                    : diffMins > 0
                                      ? t.dashboard.charts.hoursAheadShort(formatHours(diffMins, 1))
                                      : t.dashboard.charts.hoursLeftShort(formatHours(Math.abs(diffMins), 1))}
                              </td>
                              <td className={`py-2 pl-2 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${confClass}`}>
                                {row.avgConfidence !== null && confLevel !== null
                                  ? `${row.avgConfidence.toFixed(1)}/5 · ${t.log.confidenceLevels[confLevel]}`
                                  : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyChartState
              t={t}
              onLog={() => onNavigate('log')}
              onLoadSample={onLoadSample}
            />
          )}
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {dailyWindowMode === 30 ? t.dashboard.charts.dailyTitle30d : t.dashboard.charts.dailyTitle7d}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.charts.dailySub}
            </p>
          </div>
          {hasAnyDailyActivity ? (
            <DailyActivityChart
              series={dailySeries}
              windowMode={dailyWindowMode}
              todayYmd={todayYmd}
              theme={theme}
              lang={lang}
              t={t}
            />
          ) : (
            <EmptyChartState
              t={t}
              onLog={() => onNavigate('log')}
              onLoadSample={onLoadSample}
            />
          )}
        </section>
      </div>

      {/* Subject-Wise Study Time & Average Confidence Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.dashboard.charts.subjectTimeTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.charts.subjectTimeSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="inline-flex min-h-[30px] shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:border-teal-600 hover:bg-white transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-800/80 dark:text-teal-400 dark:hover:border-teal-400"
            >
              {t.dashboard.logStudyBtn}
            </button>
          </div>
          {windowMetrics.length > 0 ? (
            <SubjectStudyTimeChart metrics={windowMetrics} theme={theme} lang={lang} t={t} />
          ) : (
            <EmptyChartState
              t={t}
              onLog={() => onNavigate('log')}
              onLoadSample={onLoadSample}
            />
          )}
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.charts.confidenceTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.dashboard.charts.confidenceSub}
            </p>
          </div>
          {windowMetrics.length > 0 ? (
            <div className="space-y-4">
              <SubjectConfidenceChart metrics={windowMetrics} theme={theme} lang={lang} t={t} />

              <div className="border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.dashboard.charts.confidenceListTitle}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[...windowMetrics]
                    .sort((a, b) => {
                      if (a.avgConfidence !== b.avgConfidence) {
                        return a.avgConfidence - b.avgConfidence;
                      }
                      if (a.totalMinutes !== b.totalMinutes) {
                        return a.totalMinutes - b.totalMinutes;
                      }
                      return a.subject.localeCompare(b.subject);
                    })
                    .map((m) => {
                      const level = Math.max(
                        1,
                        Math.min(5, Math.round(m.avgConfidence)),
                      ) as 1 | 2 | 3 | 4 | 5;
                      const scoreClass =
                        m.avgConfidence < 2.75
                          ? 'text-rose-700 dark:text-rose-400'
                          : m.avgConfidence < 3.75
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400';

                      const barColor =
                        m.avgConfidence < 2.75
                          ? 'bg-rose-600 dark:bg-rose-400'
                          : m.avgConfidence < 3.75
                            ? 'bg-amber-600 dark:bg-amber-400'
                            : 'bg-emerald-600 dark:bg-emerald-400';

                      return (
                        <div
                          key={`conf-row-${m.subject}`}
                          className="space-y-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                                {getSubjectLabel(m.subject, lang)}
                              </p>
                              <p className="truncate text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                {formatHrMin(m.totalMinutes, t.units)} ·{' '}
                                {t.dashboard.charts.sessionCountTip(m.sessionCount)}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className={`font-mono font-semibold tabular-nums ${scoreClass}`}>
                                {m.avgConfidence.toFixed(1)} / 5
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {t.log.confidenceLevels[level]}
                              </p>
                            </div>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                            <div
                              className={`h-full w-full origin-left rounded-full ${barColor}`}
                              style={{ transform: `scaleX(${Math.max(0.08, Math.min(1, m.avgConfidence / 5))})` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          ) : (
            <EmptyChartState
              t={t}
              onLog={() => onNavigate('log')}
              onLoadSample={onLoadSample}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function DateWindowSelector({
  range,
  pickedDate,
  todayYmd,
  t,
  onChangeRange,
  onChangePickedDate,
  idPrefix,
  compact = false,
}: {
  range: DashboardRange;
  pickedDate: string;
  todayYmd: string;
  t: TranslationDictionary;
  onChangeRange: (range: DashboardRange) => void;
  onChangePickedDate: (date: string) => void;
  idPrefix: string;
  compact?: boolean;
}) {
  const options: Array<[DashboardRange, string]> = [
    ['today', t.dashboard.rangeToday],
    ['yesterday', t.dashboard.rangeYesterday],
    ['date', t.dashboard.rangePickDate],
    ['7d', t.dashboard.range7d],
    ['30d', t.dashboard.range30d],
  ];

  const activeSingleDay =
    range === 'yesterday'
      ? addDaysYmd(todayYmd, -1)
      : range === 'date'
        ? pickedDate
        : todayYmd;

  function stepDay(delta: number) {
    const next = addDaysYmd(activeSingleDay, delta);
    const clamped = next > todayYmd ? todayYmd : next;
    onChangePickedDate(clamped);
    onChangeRange('date');
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className={`inline-flex flex-wrap gap-1 rounded-lg bg-slate-200/75 p-1 dark:bg-slate-800/80 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
        role="tablist"
        aria-label="Dashboard date window"
      >
        {options.map(([val, label]) => (
          <button
            key={val}
            type="button"
            role="tab"
            aria-selected={range === val}
            onClick={() => onChangeRange(val)}
            className={`rounded-md font-semibold transition-colors whitespace-nowrap ${
              compact ? 'min-h-[28px] px-2 py-1 text-[11px]' : 'min-h-[32px] px-2.5 py-1 text-xs'
            } ${
              range === val
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {range === 'date' && (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepDay(-1)}
            aria-label={t.dashboard.prevDayAria}
            className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <input
            id={`${idPrefix}-pick-date`}
            type="date"
            max={todayYmd}
            aria-label={t.dashboard.pickDateLabel}
            value={pickedDate}
            onChange={(e) => {
              if (e.target.value) onChangePickedDate(e.target.value);
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
          />
          <button
            type="button"
            onClick={() => stepDay(1)}
            disabled={activeSingleDay >= todayYmd}
            aria-label={t.dashboard.nextDayAria}
            className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function SmartAlertRow({
  alert,
  range,
  lang,
  t,
  onQuickLog,
  onStartTimer,
  onEditGoal,
}: {
  alert: SmartAlertPayload;
  range: DashboardRange;
  lang: Language;
  t: TranslationDictionary;
  onQuickLog: () => void;
  onStartTimer: () => void;
  onEditGoal: () => void;
}) {
  let tag = '';
  let message = '';
  let tagClass = 'text-teal-700 dark:text-teal-400';
  let IconComp = Info;
  let iconClass = 'text-teal-600 dark:text-teal-400';

  if (alert.type === 'due_reminder') {
    tag = t.dashboard.alerts.tagReminder;
    tagClass = 'text-amber-700 dark:text-amber-400';
    IconComp = Bell;
    iconClass = 'text-amber-600 dark:text-amber-400';
    message = t.dashboard.alerts.dueReminderAlert(getSubjectLabel(alert.subject, lang), alert.time);
  } else if (alert.type === 'date_unstudied') {
    tag = t.dashboard.alerts.tagUnstudied;
    tagClass = 'text-amber-700 dark:text-amber-400';
    IconComp = AlertTriangle;
    iconClass = 'text-amber-600 dark:text-amber-400';
    message = t.dashboard.alerts.dateUnstudiedAlertMsg(
      getSubjectLabel(alert.subject, lang),
      formatShortDate(alert.selectedDateYmd, lang, true),
    );
  } else if (alert.type === 'overdue_subject') {
    const isUrgent = alert.daysSince === null || alert.daysSince >= 3;
    tag =
      alert.daysSince === null
        ? `${t.dashboard.alerts.tagUnstudied} · ${t.dashboard.alerts.neverShort}`
        : `${t.dashboard.alerts.tagOverdue} · ${alert.daysSince}d`;
    tagClass = isUrgent ? 'text-rose-700 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400';
    IconComp = AlertTriangle;
    iconClass = isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400';
    message = t.dashboard.alerts.overdueAlertMsg(
      getSubjectLabel(alert.subject, lang),
      alert.daysSince,
      alert.lastDate ? formatShortDate(alert.lastDate, lang, true) : null,
      alert.avgConfidence !== null ? alert.avgConfidence.toFixed(1) : null,
    );
  } else if (alert.type === 'goal_remaining') {
    tag = t.dashboard.alerts.tagGoal;
    tagClass = 'text-amber-700 dark:text-amber-400';
    IconComp = Clock;
    iconClass = 'text-amber-600 dark:text-amber-400';
    message =
      range === 'today' || range === 'yesterday' || range === 'date'
        ? t.dashboard.alerts.shortfallDay(
            formatHours(alert.remainingMinutes, 1),
            alert.remainingMinutes,
          )
        : range === '30d'
          ? t.dashboard.alerts.shortfallMonth(
              formatHours(alert.remainingMinutes, 1),
              alert.remainingMinutes,
            )
          : t.dashboard.alerts.shortfallWeek(
              formatHours(alert.remainingMinutes, 1),
              alert.remainingMinutes,
            );
  } else if (alert.type === 'goal_met') {
    tag = t.dashboard.alerts.tagOnTrack;
    tagClass = 'text-emerald-700 dark:text-emerald-400';
    IconComp = CheckCircle2;
    iconClass = 'text-emerald-600 dark:text-emerald-400';
    message =
      range === 'today' || range === 'yesterday' || range === 'date'
        ? t.dashboard.alerts.praiseDay(
            formatHours(alert.actualMinutes, 1),
            formatHours(alert.targetMinutes, 1),
          )
        : range === '30d'
          ? t.dashboard.alerts.praiseMonth(
              formatHours(alert.actualMinutes, 1),
              formatHours(alert.targetMinutes, 1),
            )
          : t.dashboard.alerts.goalReachedPrompt(
              formatHours(alert.actualMinutes, 1),
              formatHours(alert.targetMinutes, 1),
            );
  } else if (alert.type === 'weakest_focus') {
    tag = t.dashboard.alerts.tagWeakest;
    tagClass = alert.tone === 'warning' ? 'text-rose-700 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400';
    IconComp = alert.tone === 'warning' ? AlertTriangle : Sparkles;
    iconClass = alert.tone === 'warning' ? 'text-rose-600 dark:text-rose-400' : 'text-teal-600 dark:text-teal-400';
    message = t.dashboard.alerts.weakestFocusMsg(
      getSubjectLabel(alert.subject, lang),
      alert.avgConfidence.toFixed(1),
      formatHrMin(alert.loggedMinutes, t.units),
    );
  }

  const isUrgentOverdue =
    alert.type === 'overdue_subject' && (alert.daysSince === null || alert.daysSince >= 3);

  return (
    <div
      className={`flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
        isUrgentOverdue ? '-mx-2 rounded-lg bg-rose-50/60 px-2 dark:bg-rose-950/20' : ''
      }`}
    >
      <div className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200">
        <IconComp className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
        <p className="leading-snug">
          <span className={`font-semibold ${tagClass}`}>{tag}</span>
          <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
          <span>{message}</span>
        </p>
      </div>

      <div className="flex flex-wrap shrink-0 items-center gap-2 self-start sm:self-auto">
        {alert.subject && (
          <>
            <button
              type="button"
              onClick={onQuickLog}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-teal-700/30 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100/80 transition-colors whitespace-nowrap dark:border-teal-400/30 dark:bg-teal-950/40 dark:text-teal-300"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {t.dashboard.alerts.actionLogBtn.replace(/^\+\s*/, '')}
            </button>
            <button
              type="button"
              onClick={onStartTimer}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
            >
              <Timer className="h-3 w-3" aria-hidden="true" />
              {t.dashboard.alerts.actionTimerBtn}
            </button>
          </>
        )}
        {alert.type === 'goal_met' && (
          <button
            type="button"
            onClick={onEditGoal}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            {t.dashboard.alerts.actionEditGoalBtn}
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyChartState({
  t,
  onLog,
  onLoadSample,
}: {
  t: TranslationDictionary;
  onLog: () => void;
  onLoadSample: () => void;
}) {
  return (
    <div className="flex h-[220px] flex-col items-center justify-center rounded-lg bg-slate-50 px-4 text-center dark:bg-slate-900/60">
      <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
        {t.dashboard.charts.emptyChart}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onLog}
          className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          {t.dashboard.charts.logFirstCta}
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {t.dashboard.charts.loadSampleCta}
        </button>
      </div>
    </div>
  );
}
