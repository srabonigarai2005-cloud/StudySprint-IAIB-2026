import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Layers,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SUBJECT_IDS,
  getActiveSubjects,
  getSubjectLabel,
  isSubjectVisible,
} from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type {
  AimScope,
  Language,
  StreamProfileId,
  StudyAppState,
  SubjectAim,
  TopicAim,
} from '../types/study';
import {
  getEffectiveWeeklyGoalMinutes,
  getSubjectAimActualMinutes,
  getTopicAimActualMinutes,
} from '../utils/analytics';
import {
  diffDaysYmd,
  formatDateRange,
  formatHours,
  formatHrMin,
  formatShortDate,
  isValidYmd,
} from '../utils/dates';

interface SaveUnifiedAimPayload {
  editingKind?: 'subject' | 'topic';
  editingId?: string;
  subject: string;
  topic?: string;
  targetMinutes: number;
  startDate?: string;
  endDate?: string;
}

interface AimTabProps {
  state: StudyAppState;
  todayYmd: string;
  lang: Language;
  t: TranslationDictionary;
  onSaveUnifiedAim: (aim: SaveUnifiedAimPayload) => void;
  onDeleteSubjectAim: (id: string) => void;
  onDeleteTopicAim: (id: string) => void;
  onQuickLog: (subject: string, topic?: string) => void;
  onSaveWeeklyGoal: (minutes: number) => void;
  onSetReminderFromAim: (payload: {
    subject: string;
    topic?: string;
    startDate?: string;
  }) => void;
  onSetStreamProfile: (profile: StreamProfileId) => void;
  onToggleHiddenSubject: (subject: string) => void;
  onAddCustomSubject: (name: string) => void;
  onRemoveCustomSubject: (name: string) => void;
}

const STREAM_LIST: StreamProfileId[] = ['pcmb', 'pcm', 'commerce', 'humanities', 'custom'];

type DurationParseResult =
  | { ok: true; totalMinutes: number }
  | { ok: false; reason: 'empty_or_zero' | 'invalid_number' };

type AimGroupKey = 'today' | 'upcoming' | 'general' | 'past';
type AimKindFilter = 'all' | 'subject' | 'topic';

type UnifiedAimItem =
  | { kind: 'subject'; aim: SubjectAim }
  | { kind: 'topic'; aim: TopicAim };

function parseHoursAndMinutes(rawHours: string, rawMinutes: string): DurationParseResult {
  const hStr = rawHours.trim();
  const mStr = rawMinutes.trim();
  if (!hStr && !mStr) return { ok: false, reason: 'empty_or_zero' };

  if ((hStr && !/^\d+$/.test(hStr)) || (mStr && !/^\d+$/.test(mStr))) {
    return { ok: false, reason: 'invalid_number' };
  }
  const hrs = hStr ? Number(hStr) : 0;
  const mins = mStr ? Number(mStr) : 0;
  const totalMinutes = hrs * 60 + mins;
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0 || totalMinutes > 120000) {
    return { ok: false, reason: 'empty_or_zero' };
  }
  return { ok: true, totalMinutes };
}

function classifyAimGroup(
  aim: { startDate?: string; endDate?: string },
  todayYmd: string,
): AimGroupKey {
  if (!aim.startDate) return 'general';
  const effEnd = aim.endDate && aim.endDate >= aim.startDate ? aim.endDate : aim.startDate;
  if (effEnd < todayYmd) return 'past';
  if (aim.startDate > todayYmd) return 'upcoming';
  return 'today';
}

export function AimTab({
  state,
  todayYmd,
  lang,
  t,
  onSaveUnifiedAim,
  onDeleteSubjectAim,
  onDeleteTopicAim,
  onQuickLog,
  onSaveWeeklyGoal,
  onSetReminderFromAim,
  onSetStreamProfile,
  onToggleHiddenSubject,
  onAddCustomSubject,
  onRemoveCustomSubject,
}: AimTabProps) {
  const formRef = useRef<HTMLDivElement | null>(null);
  const [scope, setScope] = useState<AimScope>('all');
  const [kindFilter, setKindFilter] = useState<AimKindFilter>('all');
  const [customSubInput, setCustomSubInput] = useState('');
  const [customSubError, setCustomSubError] = useState('');

  const effectiveWeeklyMinutes = getEffectiveWeeklyGoalMinutes(state);
  const [weeklyHoursInput, setWeeklyHoursInput] = useState(() =>
    effectiveWeeklyMinutes > 0 ? String(Number((effectiveWeeklyMinutes / 60).toFixed(2))) : '',
  );
  const [weeklyError, setWeeklyError] = useState('');

  useEffect(() => {
    setWeeklyHoursInput(
      effectiveWeeklyMinutes > 0 ? String(Number((effectiveWeeklyMinutes / 60).toFixed(2))) : '',
    );
    setWeeklyError('');
  }, [effectiveWeeklyMinutes]);

  // Unified Aim Form (Subject required + optional Topic + Hours/Minutes + optional From/To dates)
  const [editingTarget, setEditingTarget] = useState<{
    kind: 'subject' | 'topic';
    id: string;
  } | null>(null);
  const [aimSubject, setAimSubject] = useState('');
  const [aimTopic, setAimTopic] = useState('');
  const [aimHours, setAimHours] = useState('');
  const [aimMins, setAimMins] = useState('');
  const [aimFromDate, setAimFromDate] = useState('');
  const [aimToDate, setAimToDate] = useState('');
  const [aimError, setAimError] = useState('');
  const [aimPaceDraft, setAimPaceDraft] = useState<{
    dailyHrs: string;
    targetGroup: AimGroupKey;
    payload: SaveUnifiedAimPayload;
  } | null>(null);

  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<AimGroupKey, boolean>>({
    today: true,
    upcoming: true,
    general: false,
    past: false,
  });

  const activeSubjects = getActiveSubjects(state);
  const activeSubjectDropdownList = getActiveSubjects(
    state,
    aimSubject ? [aimSubject] : [],
  );

  function handleAddCustomSubjectSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = customSubInput.trim();
    if (!cleaned) {
      setCustomSubError(t.streams.errorCustomEmpty);
      return;
    }
    const existing = [
      ...DEFAULT_SUBJECT_IDS.map((s) => s.toLowerCase()),
      ...DEFAULT_SUBJECT_IDS.map((s) => getSubjectLabel(s, lang).toLowerCase()),
      ...state.customSubjects.map((s) => s.trim().toLowerCase()),
    ];
    if (existing.includes(cleaned.toLowerCase())) {
      setCustomSubError(t.streams.errorCustomDuplicate);
      return;
    }
    onAddCustomSubject(cleaned);
    setCustomSubInput('');
    setCustomSubError('');
  }

  const loggedTopicSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const subjectMatches: string[] = [];
    const others: string[] = [];
    for (const s of state.sessions) {
      const cleaned = s.topic.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      if (aimSubject && s.subject.trim().toLowerCase() === aimSubject.trim().toLowerCase()) {
        subjectMatches.push(cleaned);
      } else {
        others.push(cleaned);
      }
    }
    return [...subjectMatches, ...others].slice(0, 12);
  }, [state.sessions, aimSubject]);

  const allUnifiedAims = useMemo<UnifiedAimItem[]>(() => {
    const subItems: UnifiedAimItem[] = state.subjectAims.map((aim) => ({
      kind: 'subject',
      aim,
    }));
    const topicItems: UnifiedAimItem[] = state.topicAims.map((aim) => ({
      kind: 'topic',
      aim,
    }));
    return [...subItems, ...topicItems];
  }, [state.subjectAims, state.topicAims]);

  const filteredUnifiedAims = useMemo(() => {
    if (kindFilter === 'all') return allUnifiedAims;
    return allUnifiedAims.filter((item) => item.kind === kindFilter);
  }, [allUnifiedAims, kindFilter]);

  const groupedAims = useMemo(() => {
    const buckets: Record<AimGroupKey, UnifiedAimItem[]> = {
      today: [],
      upcoming: [],
      general: [],
      past: [],
    };
    for (const item of filteredUnifiedAims) {
      buckets[classifyAimGroup(item.aim, todayYmd)].push(item);
    }

    const compareItems = (a: UnifiedAimItem, b: UnifiedAimItem) => {
      const dateCmp = (a.aim.startDate ?? '').localeCompare(b.aim.startDate ?? '');
      if (dateCmp !== 0) return dateCmp;
      const subCmp = a.aim.subject.localeCompare(b.aim.subject);
      if (subCmp !== 0) return subCmp;
      if (a.kind !== b.kind) return a.kind === 'subject' ? -1 : 1;
      const topicA = a.kind === 'topic' ? a.aim.topic : '';
      const topicB = b.kind === 'topic' ? b.aim.topic : '';
      return topicA.localeCompare(topicB);
    };

    buckets.today.sort(compareItems);
    buckets.upcoming.sort(compareItems);
    buckets.general.sort(compareItems);
    buckets.past.sort((a, b) => {
      const endA = a.aim.endDate ?? a.aim.startDate ?? '';
      const endB = b.aim.endDate ?? b.aim.startDate ?? '';
      const dateCmp = endB.localeCompare(endA);
      if (dateCmp !== 0) return dateCmp;
      return compareItems(a, b);
    });
    return buckets;
  }, [filteredUnifiedAims, todayYmd]);

  const durationPreview = parseHoursAndMinutes(aimHours, aimMins);

  function resetAimForm() {
    setEditingTarget(null);
    setAimSubject('');
    setAimTopic('');
    setAimHours('');
    setAimMins('');
    setAimFromDate('');
    setAimToDate('');
    setAimError('');
    setAimPaceDraft(null);
  }

  function handleUnifiedAimSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!aimSubject) {
      setAimError(t.aim.errors.subjectRequired);
      return;
    }

    const parsed = parseHoursAndMinutes(aimHours, aimMins);
    if (!parsed.ok) {
      setAimError(
        parsed.reason === 'invalid_number'
          ? t.aim.errors.targetWholeNonNeg
          : t.aim.errors.targetPositive,
      );
      return;
    }

    let startDate: string | undefined = aimFromDate.trim() || undefined;
    let endDate: string | undefined = aimToDate.trim() || undefined;

    if ((startDate && !isValidYmd(startDate)) || (endDate && !isValidYmd(endDate))) {
      setAimError(t.aim.errors.dateOrderInvalid);
      return;
    }
    if (!startDate && endDate) {
      startDate = endDate;
      endDate = undefined;
    } else if (startDate && endDate) {
      if (endDate < startDate) {
        setAimError(t.aim.errors.dateOrderInvalid);
        return;
      }
      if (endDate === startDate) {
        endDate = undefined;
      }
    }

    const cleanedTopic = aimTopic.trim();
    const subjectKey = aimSubject.trim().toLowerCase();

    if (cleanedTopic) {
      const topicKey = cleanedTopic.toLowerCase();
      const duplicate = state.topicAims.some((a) => {
        if (editingTarget?.kind === 'topic' && a.id === editingTarget.id) return false;
        return (
          a.subject.trim().toLowerCase() === subjectKey &&
          a.topic.trim().toLowerCase() === topicKey &&
          (a.startDate ?? '') === (startDate ?? '') &&
          (a.endDate ?? '') === (endDate ?? '')
        );
      });
      if (duplicate) {
        setAimError(t.aim.errors.topicAimDuplicate);
        return;
      }
    } else {
      const duplicate = state.subjectAims.some((a) => {
        if (editingTarget?.kind === 'subject' && a.id === editingTarget.id) return false;
        return (
          a.subject.trim().toLowerCase() === subjectKey &&
          (a.startDate ?? '') === (startDate ?? '') &&
          (a.endDate ?? '') === (endDate ?? '')
        );
      });
      if (duplicate) {
        setAimError(t.aim.errors.subjectAimDuplicate);
        return;
      }
    }

    const payload: SaveUnifiedAimPayload = {
      editingKind: editingTarget?.kind,
      editingId: editingTarget?.id,
      subject: aimSubject,
      topic: cleanedTopic || undefined,
      targetMinutes: parsed.totalMinutes,
      startDate,
      endDate,
    };

    const targetGroup = classifyAimGroup({ startDate, endDate }, todayYmd);
    const spanDays =
      startDate && endDate ? Math.max(1, diffDaysYmd(endDate, startDate) + 1) : 1;
    const impliedDailyHrs = parsed.totalMinutes / 60 / spanDays;

    if (impliedDailyHrs > state.dailySoftCapHours) {
      setAimPaceDraft({
        dailyHrs: impliedDailyHrs.toFixed(1),
        targetGroup,
        payload,
      });
      return;
    }

    onSaveUnifiedAim(payload);
    setOpenGroups((prev) => ({ ...prev, [targetGroup]: true }));
    if (cleanedTopic && kindFilter === 'subject') setKindFilter('all');
    if (!cleanedTopic && kindFilter === 'topic') setKindFilter('all');
    resetAimForm();
  }

  function startEditAim(item: UnifiedAimItem) {
    if (item.kind === 'subject') {
      setEditingTarget({ kind: 'subject', id: item.aim.id });
      setAimSubject(item.aim.subject);
      setAimTopic('');
      setAimHours(String(Math.floor(item.aim.targetMinutes / 60)));
      setAimMins(String(item.aim.targetMinutes % 60));
      setAimFromDate(item.aim.startDate ?? '');
      setAimToDate(item.aim.endDate ?? '');
    } else {
      setEditingTarget({ kind: 'topic', id: item.aim.id });
      setAimSubject(item.aim.subject);
      setAimTopic(item.aim.topic);
      setAimHours(String(Math.floor(item.aim.targetMinutes / 60)));
      setAimMins(String(item.aim.targetMinutes % 60));
      setAimFromDate(item.aim.startDate ?? '');
      setAimToDate(item.aim.endDate ?? '');
    }
    setAimError('');
    setAimPaceDraft(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const scopeNote =
    scope === 'all'
      ? t.aim.scopeNoteAll
      : scope === '7d'
        ? t.aim.scopeNote7d
        : t.aim.scopeNote30d;

  const groupMeta: Array<{ key: AimGroupKey; label: string; list: UnifiedAimItem[] }> = [
    { key: 'today', label: t.aim.groupToday, list: groupedAims.today },
    { key: 'upcoming', label: t.aim.groupUpcoming, list: groupedAims.upcoming },
    { key: 'general', label: t.aim.groupGeneral, list: groupedAims.general },
    { key: 'past', label: t.aim.groupPast, list: groupedAims.past },
  ];

  function handleWeeklyGoalSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(weeklyHoursInput);
    if (!Number.isFinite(num) || num <= 0 || num > 168) {
      setWeeklyError(t.dashboard.weeklyGoal.errorInvalid);
      return;
    }
    setWeeklyError('');
    onSaveWeeklyGoal(Math.round(num * 60));
  }

  const parsedWeeklyHours = Number(weeklyHoursInput);
  const weeklyHoursValid =
    Number.isFinite(parsedWeeklyHours) && parsedWeeklyHours > 0 && parsedWeeklyHours <= 168;
  const weeklyDailyAvg = weeklyHoursValid ? parsedWeeklyHours / 7 : 0;

  return (
    <div className="tab-enter space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[28px]">
            {t.aim.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.aim.subtitle}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{scopeNote}</p>
        </div>

        <div className="inline-flex shrink-0 self-start rounded-lg bg-slate-200/75 p-1 dark:bg-slate-800/80 sm:self-auto">
          {(
            [
              ['all', t.aim.scopeAll],
              ['7d', t.aim.scope7d],
              ['30d', t.aim.scope30d],
            ] as Array<[AimScope, string]>
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setScope(val)}
              className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                scope === val
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 7-Day Weekly Study Goal */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Target className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.aim.weeklyGoalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.aim.weeklyGoalSub}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums dark:text-teal-400">
            {effectiveWeeklyMinutes > 0
              ? `${formatHrMin(effectiveWeeklyMinutes, t.units)} (${formatHours(effectiveWeeklyMinutes, 1)} ${t.units.hrs})`
              : t.aim.weeklyGoalUnset}
          </span>
        </div>

        <form onSubmit={handleWeeklyGoalSubmit} noValidate className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[15, 25, 30, 40, 45].map((hrs) => {
              const isPresetActive = effectiveWeeklyMinutes === hrs * 60;
              return (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => {
                    setWeeklyError('');
                    onSaveWeeklyGoal(hrs * 60);
                  }}
                  className={`min-h-[34px] rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors ${
                    isPresetActive
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-400'
                  }`}
                >
                  {hrs} {t.units.hrs}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="number"
              min="0.5"
              max="168"
              step="0.5"
              value={weeklyHoursInput}
              onChange={(e) => {
                setWeeklyHoursInput(e.target.value);
                setWeeklyError('');
              }}
              placeholder={t.dashboard.weeklyGoal.placeholder}
              aria-label={t.aim.weeklyGoalTitle}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 sm:w-44"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                {t.dashboard.weeklyGoal.saveBtn}
              </button>
              {effectiveWeeklyMinutes > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setWeeklyError('');
                    onSaveWeeklyGoal(0);
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.common.clear}
                </button>
              )}
            </div>
          </div>

          {weeklyHoursValid && (
            <p className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {t.dashboard.weeklyGoal.preview(
                Math.round(parsedWeeklyHours * 60),
                weeklyDailyAvg.toFixed(1),
              )}
            </p>
          )}
          {weeklyHoursValid && weeklyDailyAvg > state.dailySoftCapHours && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {t.dashboard.weeklyGoal.softCapHint(weeklyDailyAvg.toFixed(1), state.dailySoftCapHours)}
            </p>
          )}
          {weeklyError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {weeklyError}
            </p>
          )}
        </form>
      </section>

      {/* Direct, Visible Unified Subject Selection & Stream Presets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.aim.streamToggleTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.aim.directSubjectsSub}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums dark:text-teal-400">
            {t.streams.profiles[state.streamProfile].name} · {t.streams.activeCount(activeSubjects.length)}
          </span>
        </div>

        {/* Stream Presets */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {STREAM_LIST.map((profileId) => {
            const active = state.streamProfile === profileId;
            return (
              <button
                key={profileId}
                type="button"
                onClick={() => onSetStreamProfile(profileId)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-teal-700 bg-teal-50/75 dark:border-teal-400 dark:bg-teal-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                  {t.streams.profiles[profileId].name}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {t.streams.profiles[profileId].desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Unified Subject Toggle Pills (Built-in + Custom merged directly into one list) */}
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.streams.toggleSubjectsLabel}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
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
                      : 'border-slate-300 bg-white text-slate-500 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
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

          <form
            onSubmit={handleAddCustomSubjectSubmit}
            noValidate
            className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={customSubInput}
              onChange={(e) => {
                setCustomSubInput(e.target.value);
                setCustomSubError('');
              }}
              placeholder={t.streams.addCustomPlaceholder}
              aria-label={t.streams.addCustomPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 sm:max-w-xs"
            />
            <button
              type="submit"
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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

      {/* Single Unified Add Aim Form + Grouped Aims Progress */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div ref={formRef} className="border-b border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {editingTarget ? t.aim.unifiedFormEditTitle : t.aim.unifiedFormTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.aim.unifiedFormSub}
          </p>

          <form onSubmit={handleUnifiedAimSubmit} noValidate className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
              {/* Subject (Required) */}
              <div className="sm:col-span-3">
                <label
                  htmlFor="aim-subject-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.log.subjectLabel} <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <select
                  id="aim-subject-select"
                  value={aimSubject}
                  onChange={(e) => {
                    setAimSubject(e.target.value);
                    setAimError('');
                    setAimPaceDraft(null);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                >
                  <option value="">{t.aim.selectSubject}</option>
                  {activeSubjectDropdownList.map((s) => (
                    <option key={s} value={s}>
                      {getSubjectLabel(s, lang)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic (Optional) */}
              <div className="sm:col-span-3">
                <label
                  htmlFor="aim-topic-input"
                  className="flex items-baseline justify-between gap-1 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <span>{t.aim.topicNameLabel}</span>
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    ({t.log.optionalTag})
                  </span>
                </label>
                <div className="relative mt-1">
                  <input
                    id="aim-topic-input"
                    type="text"
                    list="aim-topic-suggestions"
                    value={aimTopic}
                    onChange={(e) => {
                      setAimTopic(e.target.value);
                      setAimError('');
                      setAimPaceDraft(null);
                    }}
                    placeholder={t.aim.topicOptionalPlaceholder}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-8 text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500"
                  />
                  {aimTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        setAimTopic('');
                        setAimError('');
                      }}
                      aria-label={t.common.clear}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <datalist id="aim-topic-suggestions">
                  {loggedTopicSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              {/* Hours + Minutes */}
              <div className="grid grid-cols-2 gap-2 sm:col-span-3">
                <div>
                  <label
                    htmlFor="aim-hours"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.aim.hoursFieldLabel}
                  </label>
                  <input
                    id="aim-hours"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={aimHours}
                    onChange={(e) => {
                      setAimHours(e.target.value);
                      setAimError('');
                      setAimPaceDraft(null);
                    }}
                    placeholder={t.aim.hoursPlaceholder}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 tabular-nums placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  />
                </div>
                <div>
                  <label
                    htmlFor="aim-minutes"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.aim.minutesFieldLabel}
                  </label>
                  <input
                    id="aim-minutes"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={aimMins}
                    onChange={(e) => {
                      setAimMins(e.target.value);
                      setAimError('');
                      setAimPaceDraft(null);
                    }}
                    placeholder={t.aim.minutesPlaceholder}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 tabular-nums placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  />
                </div>
              </div>

              {/* Submit / Cancel */}
              <div className="flex items-center gap-2 sm:col-span-3">
                <button
                  type="submit"
                  className="min-h-[40px] flex-1 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  {editingTarget ? t.aim.updateUnifiedAimBtn : t.aim.addUnifiedAimBtn}
                </button>
                {editingTarget && (
                  <button
                    type="button"
                    onClick={resetAimForm}
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {t.common.cancel}
                  </button>
                )}
              </div>
            </div>

            {/* Direct Active Subject Quick-Pick Row */}
            {activeSubjects.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.aim.quickPickSubjectLabel}
                </span>
                {activeSubjects.map((s) => {
                  const selected = aimSubject.trim().toLowerCase() === s.trim().toLowerCase();
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setAimSubject(s);
                        setAimError('');
                        setAimPaceDraft(null);
                      }}
                      className={`rounded-md border px-2 py-0.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        selected
                          ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-teal-300'
                      }`}
                    >
                      {getSubjectLabel(s, lang)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Logged Topic Quick Suggestions */}
            {loggedTopicSuggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.aim.topicSuggestionsLabel}
                </span>
                {loggedTopicSuggestions.slice(0, 8).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setAimTopic(item);
                      setAimError('');
                      setAimPaceDraft(null);
                    }}
                    className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                      aimTopic.trim().toLowerCase() === item.toLowerCase()
                        ? 'border-teal-700 bg-teal-50 font-medium text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-teal-300'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400">{t.aim.topicOptionalHint}</p>

            {durationPreview.ok && (
              <p className="font-mono text-xs font-medium text-teal-700 tabular-nums dark:text-teal-400">
                {t.aim.liveTotalPreview(
                  formatHrMin(durationPreview.totalMinutes, t.units),
                  formatHours(durationPreview.totalMinutes, 2),
                  durationPreview.totalMinutes,
                )}
              </p>
            )}

            {/* Optional Date or Date Range */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-3">
                <label
                  htmlFor="aim-from-date"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.aim.fromDateLabel}{' '}
                  <span className="font-normal">({t.log.optionalTag})</span>
                </label>
                <input
                  id="aim-from-date"
                  type="date"
                  value={aimFromDate}
                  onChange={(e) => {
                    setAimFromDate(e.target.value);
                    setAimError('');
                    setAimPaceDraft(null);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="aim-to-date"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.aim.toDateLabel}{' '}
                  <span className="font-normal">({t.log.optionalTag})</span>
                </label>
                <input
                  id="aim-to-date"
                  type="date"
                  min={aimFromDate || undefined}
                  value={aimToDate}
                  onChange={(e) => {
                    setAimToDate(e.target.value);
                    setAimError('');
                    setAimPaceDraft(null);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              </div>
              <div className="flex items-center justify-between gap-2 sm:col-span-6 sm:pb-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {t.aim.singleDateHint}
                </span>
                {(aimFromDate || aimToDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAimFromDate('');
                      setAimToDate('');
                      setAimError('');
                      setAimPaceDraft(null);
                    }}
                    className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap shrink-0 dark:text-teal-400"
                  >
                    {t.aim.clearDatesBtn}
                  </button>
                )}
              </div>
            </div>

            {aimPaceDraft && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <div className="space-y-2">
                    <p className="font-semibold">{t.aim.paceWarningTitle}</p>
                    <p className="leading-relaxed">
                      {t.aim.paceWarningBody(aimPaceDraft.dailyHrs, state.dailySoftCapHours)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSaveUnifiedAim(aimPaceDraft.payload);
                          setOpenGroups((prev) => ({
                            ...prev,
                            [aimPaceDraft.targetGroup]: true,
                          }));
                          resetAimForm();
                        }}
                        className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-slate-950"
                      >
                        {t.aim.paceConfirmSaveBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAimPaceDraft(null)}
                        className="rounded-md border border-amber-400 px-3 py-1.5 text-xs font-medium hover:bg-amber-100/70 dark:border-amber-700 dark:hover:bg-amber-900/40"
                      >
                        {t.aim.paceAdjustBtn}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </form>

          {aimError && (
            <p className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {aimError}
            </p>
          )}
        </div>

        {/* List Header + All / Subject / Topic Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.aim.aimListTitle}{' '}
            <span className="font-mono text-xs font-normal text-slate-500 tabular-nums dark:text-slate-400">
              ({filteredUnifiedAims.length})
            </span>
          </h3>

          <div className="inline-flex rounded-lg bg-slate-200/75 p-0.5 dark:bg-slate-800">
            {(
              [
                ['all', `${t.aim.filterAllAims} (${allUnifiedAims.length})`],
                ['subject', `${t.aim.filterSubjectAims} (${state.subjectAims.length})`],
                ['topic', `${t.aim.filterTopicAims} (${state.topicAims.length})`],
              ] as Array<[AimKindFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setKindFilter(val)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  kindFilter === val
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredUnifiedAims.length === 0 ? (
          <p className="p-5 text-sm text-slate-500 dark:text-slate-400">
            {kindFilter === 'topic'
              ? t.aim.emptyTopicAims
              : kindFilter === 'subject'
                ? t.aim.emptySubjectAims
                : t.aim.emptyAllAims}
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {groupMeta.map(({ key, label, list }) => {
              if (list.length === 0) return null;
              const isOpen = openGroups[key];
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-2 bg-slate-50/90 px-4 py-2.5 text-left hover:bg-slate-100/80 transition-colors dark:bg-slate-900/70 dark:hover:bg-slate-800/70 sm:px-5"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      )}
                      {label}
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {list.length}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900/40">
                      {key === 'past' ? (() => {
                        const dateBuckets = new Map<string, UnifiedAimItem[]>();
                        for (const item of list) {
                          const dKey = item.aim.startDate ?? 'General';
                          const bucket = dateBuckets.get(dKey) ?? [];
                          bucket.push(item);
                          dateBuckets.set(dKey, bucket);
                        }
                        const sortedDates = Array.from(dateBuckets.keys()).sort((a, b) =>
                          b.localeCompare(a),
                        );
                        return sortedDates.map((dateKey) => {
                          const subList = dateBuckets.get(dateKey) ?? [];
                          const subDateHeading =
                            dateKey === 'General'
                              ? t.aim.groupGeneral
                              : formatShortDate(dateKey, lang, true);
                          return (
                            <div key={`past-date-${dateKey}`}>
                              <div className="bg-slate-100/70 px-4 py-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/80 dark:text-slate-300 sm:px-6">
                                {subDateHeading}
                              </div>
                              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                {subList.map((item) =>
                                  renderAimRow(item, true),
                                )}
                              </ul>
                            </div>
                          );
                        });
                      })() : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {list.map((item) => renderAimRow(item, false))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  function renderAimRow(item: UnifiedAimItem, isPast: boolean) {
    if (item.kind === 'subject') {
      const { aim } = item;
      const actual = getSubjectAimActualMinutes(state.sessions, aim, scope, todayYmd);
      const delKey = `sub-${aim.id}`;
      const dateLabel = aim.startDate
        ? aim.endDate && aim.endDate !== aim.startDate
          ? formatDateRange(aim.startDate, aim.endDate, lang)
          : formatShortDate(aim.startDate, lang, true)
        : undefined;
      return (
        <AimProgressRow
          key={delKey}
          title={getSubjectLabel(aim.subject, lang)}
          kindBadge={t.aim.subjectAimBadge}
          isTopicAim={false}
          dateLabel={dateLabel}
          isPast={isPast}
          aimMinutes={aim.targetMinutes}
          actualMinutes={actual}
          t={t}
          confirmingDelete={confirmDeleteKey === delKey}
          onRequestDelete={() => setConfirmDeleteKey(delKey)}
          onCancelDelete={() => setConfirmDeleteKey(null)}
          onConfirmDelete={() => {
            onDeleteSubjectAim(aim.id);
            if (editingTarget?.kind === 'subject' && editingTarget.id === aim.id) {
              resetAimForm();
            }
            setConfirmDeleteKey(null);
          }}
          onEdit={() => startEditAim(item)}
          onLog={() => onQuickLog(aim.subject)}
          onSetReminder={() =>
            onSetReminderFromAim({
              subject: aim.subject,
              startDate: aim.startDate,
            })
          }
        />
      );
    }

    const { aim } = item;
    const actual = getTopicAimActualMinutes(state.sessions, aim, scope, todayYmd);
    const delKey = `topic-${aim.id}`;
    const dateLabel = aim.startDate
      ? aim.endDate && aim.endDate !== aim.startDate
        ? formatDateRange(aim.startDate, aim.endDate, lang)
        : formatShortDate(aim.startDate, lang, true)
      : undefined;
    return (
      <AimProgressRow
        key={delKey}
        title={aim.topic}
        subtitle={getSubjectLabel(aim.subject, lang)}
        kindBadge={t.aim.topicAimBadge}
        isTopicAim={true}
        dateLabel={dateLabel}
        isPast={isPast}
        aimMinutes={aim.targetMinutes}
        actualMinutes={actual}
        t={t}
        confirmingDelete={confirmDeleteKey === delKey}
        onRequestDelete={() => setConfirmDeleteKey(delKey)}
        onCancelDelete={() => setConfirmDeleteKey(null)}
        onConfirmDelete={() => {
          onDeleteTopicAim(aim.id);
          if (editingTarget?.kind === 'topic' && editingTarget.id === aim.id) {
            resetAimForm();
          }
          setConfirmDeleteKey(null);
        }}
        onEdit={() => startEditAim(item)}
        onLog={() => onQuickLog(aim.subject, aim.topic)}
        onSetReminder={() =>
          onSetReminderFromAim({
            subject: aim.subject,
            topic: aim.topic,
            startDate: aim.startDate,
          })
        }
      />
    );
  }
}

interface AimProgressRowProps {
  title: string;
  subtitle?: string;
  kindBadge: string;
  isTopicAim: boolean;
  dateLabel?: string;
  isPast?: boolean;
  aimMinutes: number;
  actualMinutes: number;
  t: TranslationDictionary;
  confirmingDelete: boolean;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onEdit: () => void;
  onLog: () => void;
  onSetReminder: () => void;
}

function AimProgressRow({
  title,
  subtitle,
  kindBadge,
  isTopicAim,
  dateLabel,
  isPast,
  aimMinutes,
  actualMinutes,
  t,
  confirmingDelete,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
  onEdit,
  onLog,
  onSetReminder,
}: AimProgressRowProps) {
  const remaining = Math.max(0, aimMinutes - actualMinutes);
  const surplus = Math.max(0, actualMinutes - aimMinutes);
  const pct = Math.min(100, Math.round((actualMinutes / aimMinutes) * 100));

  const status =
    actualMinutes <= 0 ? 'not_started' : actualMinutes >= aimMinutes ? 'completed' : 'in_progress';

  const pastStatusLabel = isPast
    ? actualMinutes > aimMinutes
      ? t.aim.pastExceeded
      : actualMinutes >= aimMinutes
        ? t.aim.pastCompleted
        : t.aim.pastMissed
    : null;

  return (
    <li className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</h3>
            {subtitle && (
              <>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {subtitle}
                </span>
              </>
            )}
            <span className="text-xs text-slate-400" aria-hidden="true">·</span>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                isTopicAim
                  ? 'border-teal-600/30 bg-teal-50 text-teal-800 dark:border-teal-400/30 dark:bg-teal-950/40 dark:text-teal-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {kindBadge}
            </span>
            {dateLabel && (
              <>
                <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 tabular-nums dark:text-teal-300">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {dateLabel}
                </span>
              </>
            )}
            <span className="text-xs text-slate-400" aria-hidden="true">·</span>
            {pastStatusLabel ? (
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  actualMinutes >= aimMinutes
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {actualMinutes >= aimMinutes ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {pastStatusLabel}
              </span>
            ) : status === 'completed' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.aim.statusCompleted}
              </span>
            ) : status === 'in_progress' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {t.aim.statusInProgress}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Circle className="h-3.5 w-3.5" aria-hidden="true" />
                {t.aim.statusNotStarted}
              </span>
            )}
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 text-xs tabular-nums sm:max-w-xl sm:grid-cols-3 sm:gap-3">
            <div>
              <span className="text-slate-500 dark:text-slate-400 sm:block">{t.aim.aimLabel} </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {formatHrMin(aimMinutes, t.units)} ({aimMinutes}m)
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 sm:block">{t.aim.actualLabel} </span>
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                {formatHrMin(actualMinutes, t.units)} ({actualMinutes}m)
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 sm:block">
                {surplus > 0 ? t.aim.surplusLabel : t.aim.remainingLabel}{' '}
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {surplus > 0
                  ? `+${formatHrMin(surplus, t.units)}`
                  : `${formatHrMin(remaining, t.units)} (${remaining}m)`}
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:max-w-xl">
              <div
                className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                  status === 'completed'
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : 'bg-teal-700 dark:bg-teal-400'
                }`}
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
            <span className="font-mono text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
              {pct}%
            </span>
          </div>
        </div>

        <div className="flex flex-wrap shrink-0 items-center gap-2">
          {confirmingDelete ? (
            <>
              <button
                type="button"
                onClick={onConfirmDelete}
                className="min-h-[34px] rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {t.common.confirm}
              </button>
              <button
                type="button"
                onClick={onCancelDelete}
                className="min-h-[34px] rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                {t.common.cancel}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onSetReminder}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                {t.aim.setReminderBtn}
              </button>
              <button
                type="button"
                onClick={onLog}
                className="min-h-[34px] rounded-md border border-teal-700/30 px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition-colors dark:border-teal-400/30 dark:text-teal-400 dark:hover:bg-teal-950/40"
              >
                {t.common.logAction}
              </button>
              <button
                type="button"
                onClick={onEdit}
                aria-label={t.common.edit}
                className="min-h-[34px] rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onRequestDelete}
                aria-label={t.common.delete}
                className="min-h-[34px] rounded-md border border-slate-200 px-2.5 py-1 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
