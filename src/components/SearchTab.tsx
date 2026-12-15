import { RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getActiveSubjects, getSubjectLabel } from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, SearchPreset, StudySession } from '../types/study';
import { sortSessionsNewest } from '../utils/analytics';
import { addDaysYmd, formatHours } from '../utils/dates';
import { SessionCard } from './SessionCard';

interface SearchTabProps {
  sessions: StudySession[];
  customSubjects: string[];
  hiddenSubjects: string[];
  todayYmd: string;
  lang: Language;
  t: TranslationDictionary;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (id: string) => void;
  onJumpToLog: () => void;
}

const PRESETS: Array<Exclude<SearchPreset, 'custom'>> = ['7d', '30d', '1y', '5y', 'all'];

function getPresetFromDate(preset: Exclude<SearchPreset, 'custom'>, todayYmd: string): string {
  switch (preset) {
    case '7d':
      return addDaysYmd(todayYmd, -6);
    case '30d':
      return addDaysYmd(todayYmd, -29);
    case '1y':
      return addDaysYmd(todayYmd, -364);
    case '5y':
      return addDaysYmd(todayYmd, -1824);
    case 'all':
      return '';
  }
}

export function SearchTab({
  sessions,
  customSubjects,
  hiddenSubjects,
  todayYmd,
  lang,
  t,
  onEditSession,
  onDeleteSession,
  onJumpToLog,
}: SearchTabProps) {
  const [preset, setPreset] = useState<SearchPreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [confidenceFilter, setConfidenceFilter] = useState('');
  const [keyword, setKeyword] = useState('');

  const allSubjects = getActiveSubjects(
    { hiddenSubjects, customSubjects },
    sessions.map((s) => s.subject),
  );

  function selectPreset(next: Exclude<SearchPreset, 'custom'>) {
    setPreset(next);
    if (next === 'all') {
      setFromDate('');
      setToDate('');
    } else {
      setFromDate(getPresetFromDate(next, todayYmd));
      setToDate(todayYmd);
    }
  }

  function resetFilters() {
    setPreset('all');
    setFromDate('');
    setToDate('');
    setSubjectFilter('');
    setConfidenceFilter('');
    setKeyword('');
  }

  const dateOrderInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const hasActiveFilters = Boolean(
    preset !== 'all' || fromDate || toDate || subjectFilter || confidenceFilter || keyword.trim(),
  );

  const filtered = useMemo(() => {
    if (dateOrderInvalid) return [];
    const terms = keyword
      .split(',')
      .map((term) => term.trim().toLowerCase())
      .filter(Boolean);

    const confNum = confidenceFilter ? Number(confidenceFilter) : null;

    return sortSessionsNewest(
      sessions.filter((session) => {
        if (fromDate && session.date < fromDate) return false;
        if (toDate && session.date > toDate) return false;
        if (
          subjectFilter &&
          session.subject.trim().toLowerCase() !== subjectFilter.trim().toLowerCase()
        ) {
          return false;
        }
        if (confNum !== null && session.confidence !== confNum) return false;
        if (terms.length > 0) {
          const topicLower = session.topic.toLowerCase();
          const subjCanonical = session.subject.toLowerCase();
          const subjLocalized = getSubjectLabel(session.subject, lang).toLowerCase();
          const matchesAny = terms.some(
            (term) =>
              topicLower.includes(term) ||
              subjCanonical.includes(term) ||
              subjLocalized.includes(term),
          );
          if (!matchesAny) return false;
        }
        return true;
      }),
    );
  }, [sessions, fromDate, toDate, subjectFilter, confidenceFilter, keyword, dateOrderInvalid, lang]);

  const totalMinutes = filtered.reduce((sum, s) => sum + s.minutes, 0);
  const avgConfidence =
    filtered.length > 0
      ? (filtered.reduce((sum, s) => sum + s.confidence, 0) / filtered.length).toFixed(1)
      : null;

  return (
    <div className="tab-enter space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-[28px]">
          {t.search.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.search.subtitle}</p>
      </div>

      {/* Filter Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => selectPreset(p)}
                className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  preset === p
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {t.search.presets[p]}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.search.clearFilters}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="search-keyword"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.search.keywordLabel}
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="search-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t.search.keywordPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-subject"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.search.subjectLabel}
            </label>
            <select
              id="search-subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            >
              <option value="">{t.search.allSubjects}</option>
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {getSubjectLabel(s, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-confidence"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.search.confidenceLabel}
            </label>
            <select
              id="search-confidence"
              value={confidenceFilter}
              onChange={(e) => setConfidenceFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            >
              <option value="">{t.search.allConfidence}</option>
              {([5, 4, 3, 2, 1] as const).map((lvl) => (
                <option key={lvl} value={String(lvl)}>
                  {lvl} — {t.log.confidenceLevels[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-from"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.search.fromDateLabel}
            </label>
            <input
              id="search-from"
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPreset('custom');
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="search-to"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.search.toDateLabel}
            </label>
            <input
              id="search-to"
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPreset('custom');
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            />
          </div>
        </div>

        {dateOrderInvalid && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {t.search.dateOrderError}
          </p>
        )}
      </section>

      {/* Instant Analytics Summary Strip */}
      <section className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
            {t.search.summaryRecords}
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50 sm:text-xl">
            {filtered.length}
          </p>
        </div>
        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
            {t.search.summaryTotalTime}
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-teal-700 tabular-nums dark:text-teal-400 sm:text-xl">
            {formatHours(totalMinutes, 1)} {t.units.hrs}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {totalMinutes.toLocaleString()} {t.units.mins}
          </p>
        </div>
        <div className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">
            {t.search.summaryAvgConfidence}
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50 sm:text-xl">
            {avgConfidence ? `${avgConfidence}/5` : '—'}
          </p>
        </div>
      </section>

      {/* Filtered Card Results */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        {sessions.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.search.emptyNoData}</p>
            <button
              type="button"
              onClick={onJumpToLog}
              className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950"
            >
              {t.search.logFirstBtn}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.search.emptyNoMatches}</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.search.clearFilters}
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                lang={lang}
                t={t}
                onEdit={onEditSession}
                onDelete={onDeleteSession}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
