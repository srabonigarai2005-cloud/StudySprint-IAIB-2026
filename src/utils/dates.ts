import type { Language, ReminderItem, StudySession } from '../types/study';

const LOCALE_MAP: Record<Language, string> = {
  en: 'en-US',
  bn: 'bn-IN',
  hi: 'hi-IN',
};

export function toLocalYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayYmd(): string {
  return toLocalYmd(new Date());
}

export function isValidYmd(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseLocalYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysYmd(ymd: string, deltaDays: number): string {
  const dt = parseLocalYmd(ymd);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalYmd(dt);
}

/**
 * Returns (laterYmd - earlierYmd) in whole calendar days, immune to DST offsets.
 */
export function diffDaysYmd(laterYmd: string, earlierYmd: string): number {
  const [y1, m1, d1] = earlierYmd.split('-').map(Number);
  const [y2, m2, d2] = laterYmd.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86400000);
}

export function getRollingDays(length: number, endYmd: string = getTodayYmd()): string[] {
  const days: string[] = [];
  for (let i = length - 1; i >= 0; i -= 1) {
    days.push(addDaysYmd(endYmd, -i));
  }
  return days;
}

export function getForwardDays(length: number, startYmd: string = getTodayYmd()): string[] {
  const days: string[] = [];
  for (let i = 0; i < length; i += 1) {
    days.push(addDaysYmd(startYmd, i));
  }
  return days;
}

export function getDateRangeDays(startYmd: string, endYmd: string, maxDays = 120): string[] {
  if (!isValidYmd(startYmd) || !isValidYmd(endYmd) || endYmd < startYmd) return [];
  const total = Math.min(maxDays, diffDaysYmd(endYmd, startYmd) + 1);
  return getForwardDays(total, startYmd);
}

export function formatHrMin(
  totalMinutes: number,
  units: { hr: string; hrs: string; min: string; mins: string },
): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  const hrLabel = hrs === 1 ? units.hr : units.hrs;
  const minLabel = mins === 1 ? units.min : units.mins;
  if (hrs > 0 && mins > 0) return `${hrs} ${hrLabel} ${mins} ${minLabel}`;
  if (hrs > 0) return `${hrs} ${hrLabel}`;
  return `${mins} ${minLabel}`;
}

export function formatShortDate(ymd: string, lang: Language, includeYear = true): string {
  if (!isValidYmd(ymd)) return ymd;
  const dt = parseLocalYmd(ymd);
  return new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(dt);
}

export function formatDateRange(startYmd: string, endYmd: string, lang: Language): string {
  if (!isValidYmd(startYmd) || !isValidYmd(endYmd)) return `${startYmd} – ${endYmd}`;
  if (startYmd === endYmd) return formatShortDate(startYmd, lang, true);
  const sameYear = startYmd.slice(0, 4) === endYmd.slice(0, 4);
  return `${formatShortDate(startYmd, lang, !sameYear)} – ${formatShortDate(endYmd, lang, true)}`;
}

export function formatWeekday(ymd: string, lang: Language, format: 'long' | 'short' = 'long'): string {
  if (!isValidYmd(ymd)) return '';
  const dt = parseLocalYmd(ymd);
  return new Intl.DateTimeFormat(LOCALE_MAP[lang], { weekday: format }).format(dt);
}

export function formatHours(minutes: number, decimals = 1): string {
  const hours = minutes / 60;
  return hours.toFixed(decimals);
}

export function formatHoursTrimmed(minutes: number): string {
  const hours = minutes / 60;
  if (Number.isInteger(hours)) return String(hours);
  const two = hours.toFixed(2);
  return two.endsWith('0') ? hours.toFixed(1) : two;
}

export function formatTimerClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function isValidTimeHHMM(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hh, mm] = value.split(':').map(Number);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

export type ReminderStatus = 'done' | 'due' | 'up_next_today' | 'upcoming';

export function parseReminderLocalTimestamp(dateYmd: string, timeHHMM: string): number | null {
  if (!isValidYmd(dateYmd) || !isValidTimeHHMM(timeHHMM)) return null;
  const [y, m, d] = dateYmd.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const ts = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  return Number.isFinite(ts) ? ts : null;
}

/**
 * Strictly compares local full date and 24-hour time (nowMs >= scheduledMs).
 * Never marks a later-today reminder (e.g., 18:00 when current time is 14:00) as due.
 */
export function getReminderStatus(
  item: Pick<ReminderItem, 'date' | 'time' | 'done'>,
  nowMs: number = Date.now(),
  todayYmd: string = toLocalYmd(new Date(nowMs)),
): ReminderStatus {
  if (item.done) return 'done';
  const scheduledMs = parseReminderLocalTimestamp(item.date, item.time);
  if (scheduledMs === null) return 'upcoming';
  if (nowMs >= scheduledMs) return 'due';
  if (item.date === todayYmd) return 'up_next_today';
  return 'upcoming';
}

export function isReminderSnoozed(
  item: Pick<ReminderItem, 'snoozedUntilMs'>,
  nowMs: number = Date.now(),
): boolean {
  return typeof item.snoozedUntilMs === 'number' && Number.isFinite(item.snoozedUntilMs) && nowMs < item.snoozedUntilMs;
}

export function isReminderSatisfiedBySession(
  item: Pick<ReminderItem, 'subject' | 'date' | 'time'>,
  sessions: ReadonlyArray<Pick<StudySession, 'subject' | 'date' | 'minutes' | 'createdAt'>>,
  todayYmd: string = getTodayYmd(),
): boolean {
  const targetSubject = item.subject.trim().toLowerCase();
  if (!targetSubject) return false;
  const scheduledMs = parseReminderLocalTimestamp(item.date, item.time);
  return sessions.some((s) => {
    if (s.minutes <= 0 || s.date > todayYmd) return false;
    if (s.subject.trim().toLowerCase() !== targetSubject) return false;
    if (s.date > item.date) return true;
    if (s.date === item.date) {
      return scheduledMs === null || s.createdAt >= scheduledMs;
    }
    return false;
  });
}

export interface ExamCountdownParts {
  calendarDaysLeft: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  isPast: boolean;
}

/**
 * Computes live countdown (Days, Hours, Minutes, Seconds) to 09:00 AM local time on the exam date
 * (or end-of-day on exam day itself before 23:59), always staying aligned with local calendar days.
 */
export function computeExamCountdownParts(
  examDateYmd: string,
  nowMs: number = Date.now(),
  todayYmd: string = toLocalYmd(new Date(nowMs)),
): ExamCountdownParts {
  if (!isValidYmd(examDateYmd)) {
    return {
      calendarDaysLeft: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: false,
      isPast: true,
    };
  }
  const calendarDaysLeft = diffDaysYmd(examDateYmd, todayYmd);
  if (calendarDaysLeft < 0) {
    return {
      calendarDaysLeft,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isToday: false,
      isPast: true,
    };
  }
  const [y, m, d] = examDateYmd.split('-').map(Number);
  const morningTargetMs = new Date(y, m - 1, d, 9, 0, 0, 0).getTime();
  const endOfDayMs = new Date(y, m - 1, d, 23, 59, 59, 0).getTime();
  const isToday = calendarDaysLeft === 0;
  const targetMs = isToday && nowMs >= morningTargetMs ? endOfDayMs : morningTargetMs;
  const diffMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    calendarDaysLeft,
    days,
    hours,
    minutes,
    seconds,
    isToday,
    isPast: false,
  };
}

export type LogDurationParseResult =
  | { ok: true; totalMinutes: number }
  | { ok: false; reason: 'empty' | 'invalid_integer' | 'out_of_range' };

export function parseLogDurationInputs(rawHours: string, rawMinutes: string): LogDurationParseResult {
  const hStr = rawHours.trim();
  const mStr = rawMinutes.trim();
  if (!hStr && !mStr) {
    return { ok: false, reason: 'empty' };
  }
  if ((hStr && !/^\d+$/.test(hStr)) || (mStr && !/^\d+$/.test(mStr))) {
    return { ok: false, reason: 'invalid_integer' };
  }
  const hrs = hStr ? Number(hStr) : 0;
  const mins = mStr ? Number(mStr) : 0;
  const totalMinutes = hrs * 60 + mins;
  if (!Number.isSafeInteger(totalMinutes) || totalMinutes < 1 || totalMinutes > 1440) {
    return { ok: false, reason: 'out_of_range' };
  }
  return { ok: true, totalMinutes };
}

export function splitDurationMinutes(totalMinutes: number): { hours: string; minutes: string } {
  const clamped = Math.max(0, Math.round(totalMinutes));
  return {
    hours: String(Math.floor(clamped / 60)),
    minutes: String(clamped % 60),
  };
}

