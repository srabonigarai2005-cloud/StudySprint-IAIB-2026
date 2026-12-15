import { AlertCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getActiveSubjects, getSubjectLabel } from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, LogPrefill, StudySession } from '../types/study';
import { sortSessionsNewest } from '../utils/analytics';
import {
  formatHours,
  formatHrMin,
  formatShortDate,
  isValidYmd,
  parseLogDurationInputs,
  splitDurationMinutes,
} from '../utils/dates';
import { SessionCard } from './SessionCard';

interface LogTabProps {
  sessions: StudySession[];
  customSubjects: string[];
  hiddenSubjects: string[];
  todayYmd: string;
  lang: Language;
  t: TranslationDictionary;
  editingSession: StudySession | null;
  prefill: LogPrefill | null;
  onCancelEdit: () => void;
  onStartEdit: (session: StudySession) => void;
  onSaveSession: (payload: {
    id?: string;
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
  }) => void;
  onDeleteSession: (id: string) => void;
  onConsumePrefill: () => void;
}

interface FormErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
}

const QUICK_MINUTES = [15, 30, 45, 60, 90, 120];
const CONFIDENCE_OPTIONS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

export function LogTab({
  sessions,
  customSubjects,
  hiddenSubjects,
  todayYmd,
  lang,
  t,
  editingSession,
  prefill,
  onCancelEdit,
  onStartEdit,
  onSaveSession,
  onDeleteSession,
  onConsumePrefill,
}: LogTabProps) {
  const formRef = useRef<HTMLDivElement | null>(null);

  const allSubjects = getActiveSubjects(
    { hiddenSubjects, customSubjects },
    editingSession ? [editingSession.subject] : [],
  );

  // Strictly empty/unselected initial defaults for Duration and Confidence
  const [date, setDate] = useState(todayYmd);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [hoursInput, setHoursInput] = useState('');
  const [minutesInput, setMinutesInput] = useState('');
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const lastSubmitRef = useRef<{ sig: string; at: number } | null>(null);

  useEffect(() => {
    if (editingSession) {
      const split = splitDurationMinutes(editingSession.minutes);
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic);
      setHoursInput(split.hours);
      setMinutesInput(split.minutes);
      setConfidence(editingSession.confidence);
      setErrors({});
      setDuplicateWarning(false);
      setAllowDuplicate(false);
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [editingSession]);

  useEffect(() => {
    if (prefill) {
      if (prefill.date !== undefined && isValidYmd(prefill.date)) {
        setDate(prefill.date <= todayYmd ? prefill.date : todayYmd);
      }
      if (prefill.subject !== undefined) setSubject(prefill.subject);
      if (prefill.topic !== undefined) setTopic(prefill.topic);
      if (prefill.minutes !== undefined) {
        const parsedPrefill = Number(prefill.minutes.trim());
        if (Number.isInteger(parsedPrefill) && parsedPrefill > 0) {
          const split = splitDurationMinutes(parsedPrefill);
          setHoursInput(split.hours);
          setMinutesInput(split.minutes);
        } else {
          setHoursInput('');
          setMinutesInput('');
        }
      }
      // Never pre-fill confidence automatically
      setConfidence(null);
      setErrors({});
      setDuplicateWarning(false);
      setAllowDuplicate(false);
      onConsumePrefill();
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [prefill, todayYmd, onConsumePrefill]);

  const parsedDuration = parseLogDurationInputs(hoursInput, minutesInput);
  const validLiveMins = parsedDuration.ok ? parsedDuration.totalMinutes : null;

  function clearDuplicateState() {
    if (duplicateWarning) setDuplicateWarning(false);
    if (allowDuplicate) setAllowDuplicate(false);
  }

  function resetFormToEmpty() {
    setDate(todayYmd);
    setSubject('');
    setTopic('');
    setHoursInput('');
    setMinutesInput('');
    setConfidence(null);
    setErrors({});
    setDuplicateWarning(false);
    setAllowDuplicate(false);
  }

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!date.trim()) {
      next.date = t.log.errors.dateRequired;
    } else if (!isValidYmd(date)) {
      next.date = t.log.errors.dateInvalid;
    } else if (date > todayYmd) {
      next.date = t.log.errors.dateFuture;
    }

    if (!subject.trim()) {
      next.subject = t.log.errors.subjectRequired;
    }

    if (!parsedDuration.ok) {
      next.minutes =
        parsedDuration.reason === 'empty'
          ? t.log.errors.minutesRequired
          : parsedDuration.reason === 'invalid_integer'
            ? t.log.errors.minutesInteger
            : t.log.errors.minutesRange;
    }

    if (confidence === null) {
      next.confidence = t.log.errors.confidenceRequired;
    }

    return next;
  }

  function findDuplicateMatch(mins: number, conf: 1 | 2 | 3 | 4 | 5): boolean {
    const subKey = subject.trim().toLowerCase();
    const topicKey = topic.trim().toLowerCase();
    return sessions.some(
      (s) =>
        s.id !== editingSession?.id &&
        s.date === date &&
        s.subject.trim().toLowerCase() === subKey &&
        s.topic.trim().toLowerCase() === topicKey &&
        s.minutes === mins &&
        s.confidence === conf,
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0 || confidence === null || !parsedDuration.ok) return;

    const mins = parsedDuration.totalMinutes;
    const sig = `${editingSession?.id ?? 'new'}|${date}|${subject.trim().toLowerCase()}|${topic.trim().toLowerCase()}|${mins}|${confidence}`;
    const now = Date.now();
    if (lastSubmitRef.current && lastSubmitRef.current.sig === sig && now - lastSubmitRef.current.at < 1500) {
      return;
    }

    if (!allowDuplicate && findDuplicateMatch(mins, confidence)) {
      setDuplicateWarning(true);
      return;
    }

    lastSubmitRef.current = { sig, at: now };
    onSaveSession({
      id: editingSession?.id,
      date,
      subject: subject.trim(),
      topic: topic.trim(),
      minutes: mins,
      confidence,
    });
    resetFormToEmpty();
  }

  const orderedSessions = useMemo(() => sortSessionsNewest(sessions), [sessions]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    map.set(todayYmd, []);
    for (const s of orderedSessions) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    const keys = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));
    return keys.map((ymd) => {
      const list = map.get(ymd) ?? [];
      const totalMins = list.reduce((sum, item) => sum + item.minutes, 0);
      return { ymd, list, totalMins };
    });
  }, [orderedSessions, todayYmd]);

  return (
    <div className="tab-enter space-y-6">
      <div ref={formRef}>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[28px]">
          {t.log.heading}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.log.subheading}</p>
      </div>

      {/* Form card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] sm:p-6">
        {editingSession && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-600/30 bg-teal-50/70 px-3.5 py-2.5 text-xs text-teal-900 dark:border-teal-400/30 dark:bg-teal-950/40 dark:text-teal-200">
            <span className="font-medium">
              {t.log.editingBanner(
                getSubjectLabel(editingSession.subject, lang),
                formatShortDate(editingSession.date, lang, true),
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                onCancelEdit();
                resetFormToEmpty();
              }}
              className="font-semibold underline hover:no-underline"
            >
              {t.log.cancelEdit}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Date */}
            <div>
              <label
                htmlFor="log-date"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                {t.log.dateLabel} <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                id="log-date"
                type="date"
                max={todayYmd}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                  clearDuplicateState();
                }}
                aria-invalid={Boolean(errors.date)}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 tabular-nums focus:outline-none dark:bg-slate-900 dark:text-slate-50 ${
                  errors.date
                    ? 'border-rose-500 dark:border-rose-400'
                    : 'border-slate-300 focus:border-teal-700 dark:border-slate-700 dark:focus:border-teal-400'
                }`}
              />
              {errors.date && <FieldError message={errors.date} />}
            </div>

            {/* Subject */}
            <div>
              <label
                htmlFor="log-subject"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                {t.log.subjectLabel} <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <select
                id="log-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setErrors((prev) => ({ ...prev, subject: undefined }));
                  clearDuplicateState();
                }}
                aria-invalid={Boolean(errors.subject)}
                className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-50 ${
                  errors.subject
                    ? 'border-rose-500 dark:border-rose-400'
                    : 'border-slate-300 focus:border-teal-700 dark:border-slate-700 dark:focus:border-teal-400'
                }`}
              >
                <option value="">{t.log.subjectPlaceholder}</option>
                {allSubjects.map((item) => (
                  <option key={item} value={item}>
                    {getSubjectLabel(item, lang)}
                  </option>
                ))}
              </select>
              {errors.subject && <FieldError message={errors.subject} />}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Topic Studied (Optional) */}
            <div>
              <label
                htmlFor="log-topic"
                className="flex items-baseline justify-between text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                <span>{t.log.topicLabel}</span>
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({t.log.optionalTag})
                </span>
              </label>
              <input
                id="log-topic"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  clearDuplicateState();
                }}
                placeholder={t.log.topicPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
              />
            </div>

            {/* Hours + Minutes Studied (Required, starts EMPTY) */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {t.log.durationLabel} <span className="text-rose-600 dark:text-rose-400">*</span>
                </span>
                {validLiveMins !== null && (
                  <span className="font-mono text-xs font-medium text-teal-700 tabular-nums dark:text-teal-400">
                    {t.log.liveConversion(
                      formatHrMin(validLiveMins, t.units),
                      validLiveMins,
                      formatHours(validLiveMins, 2),
                    )}
                  </span>
                )}
              </div>

              <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="log-hours"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    {t.log.hoursLabel}
                  </label>
                  <input
                    id="log-hours"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="24"
                    step="1"
                    value={hoursInput}
                    onChange={(e) => {
                      setHoursInput(e.target.value);
                      setErrors((prev) => ({ ...prev, minutes: undefined }));
                      clearDuplicateState();
                    }}
                    placeholder={t.log.hoursPlaceholder}
                    aria-invalid={Boolean(errors.minutes)}
                    className={`mt-1 w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500 ${
                      errors.minutes
                        ? 'border-rose-500 dark:border-rose-400'
                        : 'border-slate-300 focus:border-teal-700 dark:border-slate-700 dark:focus:border-teal-400'
                    }`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="log-minutes"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    {t.log.minutesFieldLabel}
                  </label>
                  <input
                    id="log-minutes"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="1440"
                    step="1"
                    value={minutesInput}
                    onChange={(e) => {
                      setMinutesInput(e.target.value);
                      setErrors((prev) => ({ ...prev, minutes: undefined }));
                      clearDuplicateState();
                    }}
                    placeholder={t.log.minutesPlaceholder}
                    aria-invalid={Boolean(errors.minutes)}
                    className={`mt-1 w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500 ${
                      errors.minutes
                        ? 'border-rose-500 dark:border-rose-400'
                        : 'border-slate-300 focus:border-teal-700 dark:border-slate-700 dark:focus:border-teal-400'
                    }`}
                  />
                </div>
              </div>

              {errors.minutes && <FieldError message={errors.minutes} />}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t.log.quickMinutesLabel}:
                </span>
                {QUICK_MINUTES.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      const split = splitDurationMinutes(mins);
                      setHoursInput(split.hours);
                      setMinutesInput(split.minutes);
                      setErrors((prev) => ({ ...prev, minutes: undefined }));
                      clearDuplicateState();
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors ${
                      validLiveMins === mins
                        ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Confidence 1–5 (Required, starts UNSELECTED) */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.log.confidenceLabel} <span className="text-rose-600 dark:text-rose-400">*</span>
              </span>
              {confidence !== null && (
                <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  {confidence}/5 · {t.log.confidenceLevels[confidence]}
                </span>
              )}
            </div>
            <div
              className="mt-2 grid grid-cols-5 gap-2 sm:max-w-md"
              role="radiogroup"
              aria-label={t.log.confidenceLabel}
            >
              {CONFIDENCE_OPTIONS.map((level) => {
                const selected = confidence === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setConfidence(level);
                      setErrors((prev) => ({ ...prev, confidence: undefined }));
                      clearDuplicateState();
                    }}
                    className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
                      selected
                        ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                        : 'border-slate-300 bg-white text-slate-800 hover:border-teal-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{level}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400 sm:max-w-md">
              <span>1 · {t.log.confidenceLevels[1]}</span>
              <span>5 · {t.log.confidenceLevels[5]}</span>
            </div>
            {errors.confidence && <FieldError message={errors.confidence} />}
          </div>

          {duplicateWarning && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50/80 p-3.5 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/35 dark:text-amber-100"
            >
              <p className="flex items-start gap-2 font-medium">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>{t.log.errors.duplicateEntry}</span>
              </p>
              <label className="mt-2.5 flex cursor-pointer items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={allowDuplicate}
                  onChange={(e) => setAllowDuplicate(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-400 text-teal-700 focus:ring-teal-600 dark:border-amber-600 dark:bg-slate-900"
                />
                <span>{t.log.duplicateAllowCheck}</span>
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              {editingSession ? t.log.updateBtn : t.log.submitBtn}
            </button>
            {editingSession && (
              <button
                type="button"
                onClick={() => {
                  onCancelEdit();
                  resetFormToEmpty();
                }}
                className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.log.cancelEdit}
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Date-Grouped Saved Sessions Card List */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {t.log.savedHeading}
          </h2>
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {t.log.savedCount(orderedSessions.length)}
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {groupedByDate.map((group) => (
            <div key={group.ymd}>
              <div className="flex items-center justify-between gap-2 bg-slate-50/90 px-4 py-2.5 dark:bg-slate-900/70 sm:px-5">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {formatShortDate(group.ymd, lang, true)}
                </h3>
                <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {t.log.dateGroupCount(formatHours(group.totalMins, 1), group.list.length)}
                </span>
              </div>
              {group.list.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 sm:px-5">
                  {t.log.todayEmptyGroup}
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {group.list.map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      lang={lang}
                      t={t}
                      onEdit={onStartEdit}
                      onDelete={onDeleteSession}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {orderedSessions.length === 0 && (
          <p className="border-t border-slate-100 px-4 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {t.log.emptyList}
          </p>
        )}
      </section>
    </div>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
