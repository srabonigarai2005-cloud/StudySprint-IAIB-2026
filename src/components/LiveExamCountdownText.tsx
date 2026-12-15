import { useEffect, useState } from 'react';
import type { TranslationDictionary } from '../i18n/translations';
import { computeExamCountdownParts, getTodayYmd } from '../utils/dates';

interface LiveExamCountdownTextProps {
  examDate: string;
  t: TranslationDictionary;
  mode: 'dashboard' | 'more';
  className?: string;
}

export function LiveExamCountdownText({
  examDate,
  t,
  mode,
  className,
}: LiveExamCountdownTextProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    const onVisible = () => setNowMs(Date.now());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const parts = computeExamCountdownParts(examDate, nowMs, getTodayYmd());
  if (mode === 'more' && parts.isPast) {
    return (
      <span className={className}>
        {t.more.exams.daysAgo(Math.abs(parts.calendarDaysLeft))}
      </span>
    );
  }

  const formatter =
    mode === 'dashboard' ? t.dashboard.examCountdown.dhmsLeft : t.more.exams.dhmsLeft;

  return (
    <span className={className}>
      {formatter(parts.days, parts.hours, parts.minutes, parts.seconds)}
    </span>
  );
}
