import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
  type ChartConfiguration,
} from 'chart.js';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSubjectLabel, getSubjectShortLabel } from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, ThemeMode } from '../types/study';
import type { SubjectMetric } from '../utils/analytics';
import { formatHours, formatHrMin, formatShortDate, formatWeekday } from '../utils/dates';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

function getPalette(theme: ThemeMode) {
  const dark = theme === 'dark';
  return {
    actual: dark ? '#2dd4bf' : '#0f766e',
    actualHover: dark ? '#5eead4' : '#115e59',
    actualToday: dark ? '#14b8a6' : '#0d9488',
    aim: dark ? '#475569' : '#cbd5e1',
    aimBorder: dark ? '#64748b' : '#94a3b8',
    grid: dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.07)',
    tick: dark ? '#94a3b8' : '#64748b',
    legend: dark ? '#cbd5e1' : '#334155',
    tooltipBg: '#0f172a',
    tooltipBorder: dark ? '#334155' : '#1e293b',
    confLow: dark ? '#fb7185' : '#be123c',
    confMid: dark ? '#fbbf24' : '#d97706',
    confHigh: dark ? '#2dd4bf' : '#0f766e',
  };
}

function useOutsideClear(ref: React.RefObject<HTMLDivElement | null>, clear: () => void) {
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        clear();
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [ref, clear]);
}

interface AimActualChartProps {
  rows: Array<{ subject: string; aimMinutes: number; actualMinutes: number }>;
  chartType: 'bar' | 'rings';
  showActualOnly?: boolean;
  theme: ThemeMode;
  lang: Language;
  t: TranslationDictionary;
}

export function AimActualChart({
  rows,
  chartType,
  showActualOnly = false,
  theme,
  lang,
  t,
}: AimActualChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const hasAnyAim = rows.some((r) => r.aimMinutes > 0);
  const showComparison = !showActualOnly && hasAnyAim;

  useOutsideClear(containerRef, () => setSelectedIndex(null));

  useEffect(() => {
    setSelectedIndex(null);
  }, [rows, chartType, showActualOnly]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || rows.length === 0 || chartType !== 'bar') return;
    const colors = getPalette(theme);

    const datasets = showComparison
      ? [
          {
            label: t.dashboard.charts.aimSeries,
            data: rows.map((r) => Number((r.aimMinutes / 60).toFixed(2))),
            backgroundColor: colors.aim,
            borderColor: colors.aimBorder,
            borderWidth: 1,
            borderRadius: 5,
            maxBarThickness: 28,
          },
          {
            label: t.dashboard.charts.actualSeries,
            data: rows.map((r) => Number((r.actualMinutes / 60).toFixed(2))),
            backgroundColor: colors.actual,
            hoverBackgroundColor: colors.actualHover,
            borderRadius: 5,
            maxBarThickness: 28,
          },
        ]
      : [
          {
            label: t.dashboard.charts.actualSeries,
            data: rows.map((r) => Number((r.actualMinutes / 60).toFixed(2))),
            backgroundColor: colors.actual,
            hoverBackgroundColor: colors.actualHover,
            borderRadius: 5,
            maxBarThickness: 32,
          },
        ];

    const barConfig: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: rows.map((r) => getSubjectShortLabel(r.subject, lang)),
        datasets,
      },
      options: {
        indexAxis: 'x',
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 240 },
        onClick: (_event, elements) => {
          const idx = elements[0]?.index;
          if (typeof idx === 'number' && rows[idx]) {
            setSelectedIndex((prev) => (prev === idx ? null : idx));
          } else {
            setSelectedIndex(null);
          }
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: colors.legend,
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              pointStyle: 'rectRounded',
              font: { size: 12 },
            },
          },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: colors.tick,
              autoSkip: rows.length > 8,
              maxRotation: 0,
              font: { size: rows.length > 6 ? 10 : 11 },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.grid },
            border: { display: false },
            ticks: {
              color: colors.tick,
              font: { size: 11 },
              callback: (val) => `${val}h`,
            },
          },
        },
      },
    };
    const instance = new Chart(canvas, barConfig);
    return () => instance.destroy();
  }, [rows, showComparison, chartType, theme, lang, t]);

  if (chartType === 'rings') {
    const r = 27;
    const circ = 2 * Math.PI * r;
    return (
      <div className="space-y-3">
        {!hasAnyAim && !showActualOnly && (
          <p className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            {t.dashboard.charts.noAimShowingActual}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rows.map((row) => {
            const hasAim = !showActualOnly && row.aimMinutes > 0;
            const pct = hasAim ? Math.min(100, Math.round((row.actualMinutes / row.aimMinutes) * 100)) : 100;
            const rawPct = hasAim ? Math.round((row.actualMinutes / row.aimMinutes) * 100) : 0;
            const dashOffset = circ * (1 - pct / 100);
            const completed = hasAim && row.actualMinutes >= row.aimMinutes;
            const surplus = hasAim ? Math.max(0, row.actualMinutes - row.aimMinutes) : 0;
            const remaining = hasAim ? Math.max(0, row.aimMinutes - row.actualMinutes) : 0;
            return (
              <div
                key={row.subject}
                className="flex flex-col items-center rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-center dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="relative h-[68px] w-[68px]">
                  <svg viewBox="0 0 68 68" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="34"
                      cy="34"
                      r={r}
                      fill="none"
                      strokeWidth="6"
                      className="stroke-slate-200 dark:stroke-slate-800"
                    />
                    <circle
                      cx="34"
                      cy="34"
                      r={r}
                      fill="none"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={dashOffset}
                      className={
                        !hasAim
                          ? 'stroke-teal-600/45 transition-[stroke-dashoffset] duration-500 dark:stroke-teal-400/45'
                          : completed
                            ? 'stroke-emerald-600 transition-[stroke-dashoffset] duration-500 dark:stroke-emerald-400'
                            : 'stroke-teal-700 transition-[stroke-dashoffset] duration-500 dark:stroke-teal-400'
                      }
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                      {hasAim ? `${rawPct}%` : `${formatHours(row.actualMinutes, 1)}h`}
                    </span>
                  </div>
                </div>
                <p className="mt-2 w-full truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {getSubjectLabel(row.subject, lang)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                  {hasAim
                    ? t.dashboard.charts.aimSummary(
                        formatHrMin(row.actualMinutes, t.units),
                        formatHrMin(row.aimMinutes, t.units),
                      )
                    : formatHrMin(row.actualMinutes, t.units)}
                </p>
                <p
                  className={`mt-0.5 text-[11px] font-medium tabular-nums ${
                    !hasAim
                      ? 'text-slate-500 dark:text-slate-400'
                      : completed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {showActualOnly
                    ? t.dashboard.charts.actualSeries
                    : !hasAim
                      ? t.dashboard.charts.noAimSetShort
                      : surplus > 0
                        ? t.dashboard.charts.surplusNote(formatHrMin(surplus, t.units))
                        : completed
                          ? t.aim.statusCompleted
                          : t.dashboard.charts.remainingNote(formatHrMin(remaining, t.units))}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const selectedRow = selectedIndex !== null ? rows[selectedIndex] : null;
  const selectedHasAim = Boolean(!showActualOnly && selectedRow && selectedRow.aimMinutes > 0);
  const selectedPct =
    selectedRow && !showActualOnly && selectedRow.aimMinutes > 0
      ? Math.round((selectedRow.actualMinutes / selectedRow.aimMinutes) * 100)
      : null;
  const selectedDiffMins = selectedRow ? selectedRow.actualMinutes - selectedRow.aimMinutes : 0;

  return (
    <div ref={containerRef} className="space-y-2.5">
      {!hasAnyAim && !showActualOnly && (
        <p className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
          {t.dashboard.charts.noAimShowingActual}
        </p>
      )}
      <div className="relative h-[240px] w-full min-w-0 sm:h-[268px]">
        <canvas ref={canvasRef} />
      </div>

      {selectedRow ? (
        <div
          role="region"
          aria-label={t.dashboard.charts.selectedDetailsTitle}
          className="flex items-start justify-between gap-3 rounded-lg border border-teal-600/30 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-400/30 dark:bg-teal-950/35"
        >
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.charts.selectedDetailsTitle}: {getSubjectLabel(selectedRow.subject, lang)}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
              {selectedHasAim ? (
                <span>
                  {t.dashboard.charts.aimSeries}: {formatHrMin(selectedRow.aimMinutes, t.units)} (
                  {formatHours(selectedRow.aimMinutes, 1)} {t.units.hrs})
                </span>
              ) : !showActualOnly ? (
                <span className="text-slate-500 dark:text-slate-400">
                  {t.dashboard.charts.noAimSetShort}
                </span>
              ) : null}
              <span>
                {t.dashboard.charts.actualSeries}: {formatHrMin(selectedRow.actualMinutes, t.units)} (
                {formatHours(selectedRow.actualMinutes, 1)} {t.units.hrs})
              </span>
              {selectedPct !== null && (
                <span className="font-semibold text-teal-800 dark:text-teal-300">
                  {t.dashboard.charts.aimCompletionPct(selectedPct)}
                </span>
              )}
              {selectedHasAim && (
                <span
                  className={`font-semibold ${
                    selectedDiffMins >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {selectedDiffMins >= 0
                    ? t.dashboard.charts.surplusNote(formatHrMin(selectedDiffMins, t.units))
                    : t.dashboard.charts.remainingNote(formatHrMin(Math.abs(selectedDiffMins), t.units))}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label={t.dashboard.charts.closeDetails}
            className="shrink-0 rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t.dashboard.charts.tapBarHint}
        </p>
      )}
    </div>
  );
}

interface DailyActivityChartProps {
  series: Array<{ date: string; minutes: number }>;
  windowMode: 7 | 30;
  todayYmd: string;
  theme: ThemeMode;
  lang: Language;
  t: TranslationDictionary;
}

export function DailyActivityChart({
  series,
  windowMode,
  todayYmd,
  theme,
  lang,
  t,
}: DailyActivityChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useOutsideClear(containerRef, () => setSelectedIndex(null));

  useEffect(() => {
    setSelectedIndex(null);
  }, [series, windowMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || series.length === 0) return;
    const colors = getPalette(theme);

    const labels = series.map((item) => {
      if (windowMode === 7) {
        if (item.date === todayYmd) return t.units.today;
        return formatWeekday(item.date, lang, 'short');
      }
      return item.date.slice(8);
    });

    const instance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: t.dashboard.charts.actualSeries,
            data: series.map((item) => Number((item.minutes / 60).toFixed(2))),
            backgroundColor: series.map((item) =>
              item.date === todayYmd
                ? colors.actualToday
                : theme === 'dark'
                  ? 'rgba(45, 212, 191, 0.58)'
                  : 'rgba(15, 118, 110, 0.65)',
            ),
            hoverBackgroundColor: colors.actualHover,
            borderRadius: 5,
            maxBarThickness: windowMode === 7 ? 34 : 14,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 240 },
        onClick: (_event, elements) => {
          const idx = elements[0]?.index;
          if (typeof idx === 'number' && series[idx]) {
            setSelectedIndex((prev) => (prev === idx ? null : idx));
          } else {
            setSelectedIndex(null);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: colors.tick,
              autoSkip: windowMode === 30,
              maxTicksLimit: windowMode === 30 ? 8 : 7,
              maxRotation: 0,
              font: { size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: colors.grid },
            border: { display: false },
            ticks: {
              color: colors.tick,
              font: { size: 11 },
              callback: (val) => `${val}h`,
            },
          },
        },
      },
    });

    return () => instance.destroy();
  }, [series, windowMode, todayYmd, theme, lang, t]);

  const selectedDay = selectedIndex !== null ? series[selectedIndex] : null;

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="relative h-[240px] w-full min-w-0 sm:h-[268px]">
        <canvas ref={canvasRef} />
      </div>

      {selectedDay ? (
        <div
          role="region"
          aria-label={t.dashboard.charts.selectedDayTitle}
          className="flex items-start justify-between gap-3 rounded-lg border border-teal-600/30 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-400/30 dark:bg-teal-950/35"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.charts.selectedDayTitle}:{' '}
              {formatWeekday(selectedDay.date, lang, 'long')} ·{' '}
              {formatShortDate(selectedDay.date, lang, true)}
            </p>
            <p className="font-mono text-slate-700 tabular-nums dark:text-slate-300">
              {formatHrMin(selectedDay.minutes, t.units)} ({formatHours(selectedDay.minutes, 2)}{' '}
              {t.units.hrs})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label={t.dashboard.charts.closeDetails}
            className="shrink-0 rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t.dashboard.charts.tapBarHint}
        </p>
      )}
    </div>
  );
}

interface SubjectConfidenceChartProps {
  metrics: SubjectMetric[];
  theme: ThemeMode;
  lang: Language;
  t: TranslationDictionary;
}

export function SubjectConfidenceChart({ metrics, theme, lang, t }: SubjectConfidenceChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useOutsideClear(containerRef, () => setSelectedIndex(null));

  const ordered = [...metrics].sort((a, b) => {
    if (a.avgConfidence !== b.avgConfidence) return a.avgConfidence - b.avgConfidence;
    if (a.totalMinutes !== b.totalMinutes) return a.totalMinutes - b.totalMinutes;
    return a.subject.localeCompare(b.subject);
  });

  useEffect(() => {
    setSelectedIndex(null);
  }, [metrics]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || ordered.length === 0) return;
    const colors = getPalette(theme);

    const instance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ordered.map((m) => getSubjectShortLabel(m.subject, lang)),
        datasets: [
          {
            label: t.dashboard.charts.confidenceSeries,
            data: ordered.map((m) => Number(m.avgConfidence.toFixed(2))),
            backgroundColor: ordered.map((_, idx) =>
              idx === 0
                ? theme === 'dark'
                  ? '#fb923c'
                  : '#f97316'
                : colors.actual,
            ),
            borderRadius: 5,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 240 },
        onClick: (_event, elements) => {
          const idx = elements[0]?.index;
          if (typeof idx === 'number' && ordered[idx]) {
            setSelectedIndex((prev) => (prev === idx ? null : idx));
          } else {
            setSelectedIndex(null);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: colors.tick,
              autoSkip: false,
              maxRotation: 0,
              font: { size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            max: 5,
            grid: { color: colors.grid },
            border: { display: false },
            ticks: {
              color: colors.tick,
              stepSize: 1,
              font: { size: 11 },
            },
          },
        },
      },
    });

    return () => instance.destroy();
  }, [metrics, theme, lang, t]);

  const selectedMetric = selectedIndex !== null ? ordered[selectedIndex] : null;
  const confLevelKey = selectedMetric
    ? (Math.max(1, Math.min(5, Math.round(selectedMetric.avgConfidence))) as 1 | 2 | 3 | 4 | 5)
    : null;

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="relative h-[220px] w-full min-w-0 sm:h-[248px]">
        <canvas ref={canvasRef} />
      </div>

      {selectedMetric && confLevelKey !== null ? (
        <div
          role="region"
          aria-label={t.dashboard.charts.selectedDetailsTitle}
          className="flex items-start justify-between gap-3 rounded-lg border border-teal-600/30 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-400/30 dark:bg-teal-950/35"
        >
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.charts.selectedDetailsTitle}: {getSubjectLabel(selectedMetric.subject, lang)}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
              <span>
                {selectedMetric.avgConfidence.toFixed(1)} / 5 ({t.log.confidenceLevels[confLevelKey]})
              </span>
              <span>
                {formatHrMin(selectedMetric.totalMinutes, t.units)} (
                {formatHours(selectedMetric.totalMinutes, 1)} {t.units.hrs})
              </span>
              <span>{t.dashboard.charts.sessionCountTip(selectedMetric.sessionCount)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label={t.dashboard.charts.closeDetails}
            className="shrink-0 rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t.dashboard.charts.tapBarHint}
        </p>
      )}
    </div>
  );
}

interface SubjectStudyTimeChartProps {
  metrics: SubjectMetric[];
  theme: ThemeMode;
  lang: Language;
  t: TranslationDictionary;
}

export function SubjectStudyTimeChart({ metrics, theme, lang, t }: SubjectStudyTimeChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useOutsideClear(containerRef, () => setSelectedIndex(null));

  const ordered = [...metrics].sort((a, b) => b.totalMinutes - a.totalMinutes);
  const totalMinutes = Math.max(
    1,
    ordered.reduce((sum, m) => sum + m.totalMinutes, 0),
  );

  useEffect(() => {
    setSelectedIndex(null);
  }, [metrics]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || ordered.length === 0) return;
    const colors = getPalette(theme);

    const instance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ordered.map((m) => getSubjectShortLabel(m.subject, lang)),
        datasets: [
          {
            label: t.dashboard.charts.actualSeries,
            data: ordered.map((m) => Number((m.totalMinutes / 60).toFixed(2))),
            backgroundColor: ordered.map((_, idx) =>
              idx === 0
                ? colors.actual
                : theme === 'dark'
                  ? 'rgba(45, 212, 191, 0.65)'
                  : 'rgba(15, 118, 110, 0.72)',
            ),
            hoverBackgroundColor: colors.actualHover,
            borderRadius: 5,
            maxBarThickness: 26,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 240 },
        onClick: (_event, elements) => {
          const idx = elements[0]?.index;
          if (typeof idx === 'number' && ordered[idx]) {
            setSelectedIndex((prev) => (prev === idx ? null : idx));
          } else {
            setSelectedIndex(null);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: colors.grid },
            border: { display: false },
            ticks: {
              color: colors.tick,
              font: { size: 11 },
              callback: (val) => `${val}h`,
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: colors.tick,
              font: { size: 11 },
            },
          },
        },
      },
    });

    return () => instance.destroy();
  }, [metrics, theme, lang, t]);

  const selectedMetric = selectedIndex !== null ? ordered[selectedIndex] : null;
  const selectedShare = selectedMetric
    ? Math.round((selectedMetric.totalMinutes / totalMinutes) * 100)
    : 0;

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative h-[220px] w-full min-w-0 sm:h-[248px]">
        <canvas ref={canvasRef} />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
        {ordered.map((m) => {
          const share = Math.round((m.totalMinutes / totalMinutes) * 100);
          return (
            <span key={`share-${m.subject}`} className="text-slate-600 tabular-nums dark:text-slate-300">
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                {getSubjectShortLabel(m.subject, lang)}
              </strong>{' '}
              {formatHours(m.totalMinutes, 1)} {t.units.hrs} ({share}%)
            </span>
          );
        })}
      </div>

      {selectedMetric ? (
        <div
          role="region"
          aria-label={t.dashboard.charts.selectedDetailsTitle}
          className="flex items-start justify-between gap-3 rounded-lg border border-teal-600/30 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-400/30 dark:bg-teal-950/35"
        >
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboard.charts.selectedDetailsTitle}: {getSubjectLabel(selectedMetric.subject, lang)}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
              <span>
                {formatHrMin(selectedMetric.totalMinutes, t.units)} (
                {formatHours(selectedMetric.totalMinutes, 1)} {t.units.hrs})
              </span>
              <span>{t.dashboard.charts.sharePctLabel(selectedShare)}</span>
              <span>{t.dashboard.charts.sessionCountTip(selectedMetric.sessionCount)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label={t.dashboard.charts.closeDetails}
            className="shrink-0 rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t.dashboard.charts.tapBarHint}
        </p>
      )}
    </div>
  );
}
