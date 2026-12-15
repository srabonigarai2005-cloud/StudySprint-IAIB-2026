import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { getSubjectLabel } from '../constants/subjects';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, StudySession } from '../types/study';
import { formatHoursTrimmed, formatShortDate } from '../utils/dates';

interface SessionCardProps {
  session: StudySession;
  lang: Language;
  t: TranslationDictionary;
  onEdit: (session: StudySession) => void;
  onDelete: (id: string) => void;
}

export function SessionCard({ session, lang, t, onEdit, onDelete }: SessionCardProps) {
  const [confirming, setConfirming] = useState(false);

  const confidenceColor =
    session.confidence <= 2
      ? 'text-rose-700 dark:text-rose-400'
      : session.confidence === 3
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-emerald-700 dark:text-emerald-400';

  return (
    <article className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            {getSubjectLabel(session.subject, lang)}
          </h3>
          <span className="text-xs text-slate-400 dark:text-slate-600" aria-hidden="true">·</span>
          <p className="min-w-0 truncate text-sm text-slate-600 dark:text-slate-300">
            {t.common.topicPrefix} {session.topic || t.common.noTopic}
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          <span>{formatShortDate(session.date, lang, true)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-medium text-slate-700 dark:text-slate-200">
            {session.minutes} {t.units.mins} ({formatHoursTrimmed(session.minutes)} {t.units.hrs})
          </span>
          <span aria-hidden="true">·</span>
          <span className={`font-medium ${confidenceColor}`}>
            {t.common.confidenceShort(session.confidence)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {confirming ? (
          <>
            <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
              {t.common.confirmDeletePrompt}
            </span>
            <button
              type="button"
              onClick={() => onDelete(session.id)}
              className="min-h-[34px] rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 transition-colors whitespace-nowrap"
            >
              {t.common.confirm}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-[34px] rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEdit(session)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-teal-700 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-teal-300"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.edit}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.delete}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
