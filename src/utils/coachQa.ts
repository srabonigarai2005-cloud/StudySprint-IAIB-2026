import { DEFAULT_SUBJECTS, getActiveSubjects, getSubjectLabel } from '../constants/subjects';
import type { Language, StudyAppState, StudySession } from '../types/study';
import {
  computeAimVsActualRowsForRange,
  computeDashboardWindowSummary,
  computeGamification,
  computeLocalCoachAnalysis,
  computeSubjectMetrics,
  getEffectiveWeeklyGoalMinutes,
  getSubjectAimActualMinutes,
  sortSessionsNewest,
} from './analytics';
import { addDaysYmd, diffDaysYmd, formatHours, formatShortDate, getTodayYmd } from './dates';

export interface CoachQaBullet {
  label?: string;
  text: string;
  tone?: 'neutral' | 'warn' | 'good' | 'info';
}

export interface CoachQaResponse {
  summary: string;
  bullets: CoachQaBullet[];
  nextStep?: string;
  timeframeLabel?: string;
  answer: string;
  replyLang: 'en' | 'bn';
  suggestedSubject?: string;
  suggestedMinutes?: number;
}

export interface ParsedTimeframe {
  id: 'today' | 'yesterday' | 'days' | 'years' | 'all';
  days: number | null;
  startYmd: string | null;
  endYmd: string;
  labelEn: string;
  labelBn: string;
}

const BN_SCRIPT_RE = /[\u0980-\u09FF]/;
const ROMAN_BN_RE =
  /\b(koto|kon|amar|ami|bishoy|bisoy|porikkha|exam|porasona|pora|ajke|aaj|gotokal|saptaho|mas|bochor|durbol|bhalo|valobhabe|valoi|lakshya|ghonta|minit|kemon|ki porbo|porbo|kori|korbo|shob|mot|streak|konটা|kotoটা)\b/i;

function detectReplyLanguage(question: string, uiLang: Language): 'en' | 'bn' {
  if (BN_SCRIPT_RE.test(question)) return 'bn';
  if (ROMAN_BN_RE.test(question)) return 'bn';
  return uiLang === 'bn' ? 'bn' : 'en';
}

function fmtTime(mins: number, replyLang: 'en' | 'bn'): string {
  const safe = Math.max(0, Math.round(mins));
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  if (replyLang === 'bn') {
    if (hrs > 0 && rem > 0) return `${hrs} ঘণ্টা ${rem} মিনিট`;
    if (hrs > 0) return `${hrs} ঘণ্টা`;
    return `${rem} মিনিট`;
  }
  if (hrs > 0 && rem > 0) return `${hrs} hr ${rem} min`;
  if (hrs > 0) return `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`;
  return `${rem} ${rem === 1 ? 'min' : 'mins'}`;
}

function normalizeNumberWords(input: string): string {
  const bnDigits: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  let out = input.replace(/[০-৯]/g, (d) => bnDigits[d] ?? d).toLowerCase();

  const wordMap: Array<[RegExp, string]> = [
    [/\b(one|a|এক|একটি)\b/gi, '1'],
    [/\b(two|দুই|দুটি)\b/gi, '2'],
    [/\b(three|তিন|তিনটি)\b/gi, '3'],
    [/\b(four|চার|চারটি)\b/gi, '4'],
    [/\b(five|পাঁচ|পাঁচটি)\b/gi, '5'],
    [/\b(six|ছয়|ছয়)\b/gi, '6'],
    [/\b(seven|সাত|সাতটি)\b/gi, '7'],
    [/\b(ten|দশ|দশটি)\b/gi, '10'],
    [/\b(fourteen|চৌদ্দ)\b/gi, '14'],
    [/\b(thirty|ত্রিশ)\b/gi, '30'],
  ];
  for (const [pattern, replacement] of wordMap) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function parseCoachTimeframe(
  question: string,
  todayYmd: string = getTodayYmd(),
): ParsedTimeframe | null {
  const norm = normalizeNumberWords(question);

  // 1. Yesterday
  if (/\b(yesterday|gotokal)\b|গতকাল/i.test(norm)) {
    const yest = addDaysYmd(todayYmd, -1);
    return {
      id: 'yesterday',
      days: 1,
      startYmd: yest,
      endYmd: yest,
      labelEn: 'Yesterday',
      labelBn: 'গতকাল',
    };
  }

  // 2. Today (only if user didn't also specify multi-day range like "past 7 days up to today")
  if (
    (/\b(today|today's|ajke|aaj)\b|আজকে|আজ/i.test(norm)) &&
    !/(\d+)\s*(day|days|week|weeks|month|months|year|years|দিন|সপ্তাহ|মাস|বছর)/i.test(norm)
  ) {
    return {
      id: 'today',
      days: 1,
      startYmd: todayYmd,
      endYmd: todayYmd,
      labelEn: 'Today',
      labelBn: 'আজ',
    };
  }

  // 3. Explicit N years (e.g., "1 year", "last 5 years", "৫ বছর")
  const yearMatch = norm.match(
    /(\d+)\s*(?:yr|yrs|year|years|bochor|বছর|বছরের)/i,
  );
  if (yearMatch) {
    const years = Math.max(1, Math.min(10, Number(yearMatch[1]) || 1));
    const days = years * 365;
    return {
      id: 'years',
      days,
      startYmd: addDaysYmd(todayYmd, -(days - 1)),
      endYmd: todayYmd,
      labelEn: years === 1 ? 'Last 1 Year' : `Last ${years} Years`,
      labelBn: `গত ${years} বছর`,
    };
  }
  if (/\b(last|past|this)\s+year\b|গত\s*বছর/i.test(norm)) {
    return {
      id: 'years',
      days: 365,
      startYmd: addDaysYmd(todayYmd, -364),
      endYmd: todayYmd,
      labelEn: 'Last 1 Year',
      labelBn: 'গত ১ বছর',
    };
  }

  // 4. Explicit N months / last month
  const monthMatch = norm.match(/(\d+)\s*(?:mo|mos|month|months|mas|মাস|মাসের)/i);
  if (monthMatch) {
    const months = Math.max(1, Math.min(60, Number(monthMatch[1]) || 1));
    const days = months * 30;
    return {
      id: 'days',
      days,
      startYmd: addDaysYmd(todayYmd, -(days - 1)),
      endYmd: todayYmd,
      labelEn: `Last ${days} Days`,
      labelBn: `গত ${days} দিন`,
    };
  }
  if (/\b(last|past|this)\s+month\b|গত\s*মাস/i.test(norm)) {
    return {
      id: 'days',
      days: 30,
      startYmd: addDaysYmd(todayYmd, -29),
      endYmd: todayYmd,
      labelEn: 'Last 30 Days',
      labelBn: 'গত ৩০ দিন',
    };
  }

  // 5. Explicit N weeks / this week / last week
  const weekMatch = norm.match(/(\d+)\s*(?:wk|wks|week|weeks|saptaho|সপ্তাহ|সপ্তাহের)/i);
  if (weekMatch) {
    const weeks = Math.max(1, Math.min(260, Number(weekMatch[1]) || 1));
    const days = weeks * 7;
    return {
      id: 'days',
      days,
      startYmd: addDaysYmd(todayYmd, -(days - 1)),
      endYmd: todayYmd,
      labelEn: `Last ${days} Days`,
      labelBn: `গত ${days} দিন`,
    };
  }
  if (/\b(this|last|past)\s+week\b|সপ্তাহ/i.test(norm)) {
    return {
      id: 'days',
      days: 7,
      startYmd: addDaysYmd(todayYmd, -6),
      endYmd: todayYmd,
      labelEn: 'Last 7 Days',
      labelBn: 'গত ৭ দিন',
    };
  }

  // 6. Explicit N days (e.g., "last 3 days", "5 days", "10 days", "30 days", "গত ৫ দিন")
  const dayMatch = norm.match(/(\d+)\s*(?:d|day|days|din|dine|দিন|দিনের)\b/i) ??
    norm.match(/(\d+)\s*(?:দিন|দিনের)/i);
  if (dayMatch) {
    const days = Math.max(1, Math.min(3650, Number(dayMatch[1]) || 1));
    return {
      id: days === 1 ? 'today' : 'days',
      days,
      startYmd: addDaysYmd(todayYmd, -(days - 1)),
      endYmd: todayYmd,
      labelEn: days === 1 ? 'Today' : `Last ${days} Days`,
      labelBn: days === 1 ? 'আজ' : `গত ${days} দিন`,
    };
  }

  // 7. All time / overall / all stored data
  if (
    /\b(all[- ]?time|all stored|stored data|all data|entire history|overall|lifetime|so far|from the beginning)\b|সব\s*ডেটা|সর্বমোট|শুরু\s*থেকে|মোট\s*ইতিহাস/i.test(
      norm,
    )
  ) {
    return {
      id: 'all',
      days: null,
      startYmd: null,
      endYmd: todayYmd,
      labelEn: 'All Stored Data',
      labelBn: 'সর্বমোট সংরক্ষিত ডেটা',
    };
  }

  return null;
}

interface SubjectShareItem {
  subject: string;
  totalMinutes: number;
  sharePct: number;
  avgConfidence: number | null;
  sessionCount: number;
}

interface WindowAnalysis {
  timeframe: ParsedTimeframe;
  windowSessions: StudySession[];
  totalMinutes: number;
  targetMinutes: number;
  remainingMinutes: number;
  progressPct: number;
  sessionCount: number;
  activeDaysCount: number;
  spanDays: number;
  calendarDailyAvgMinutes: number;
  activeDayAvgMinutes: number;
  metrics: ReturnType<typeof computeSubjectMetrics>;
  subjectShareRows: SubjectShareItem[];
  weakestByConfidence: ReturnType<typeof computeSubjectMetrics>;
  strongestByConfidence: ReturnType<typeof computeSubjectMetrics>;
  unstudiedInWindow: string[];
  lowConsistencyInWindow: ReturnType<typeof computeSubjectMetrics>;
  allActiveSubjects: string[];
  globalOverdue3Plus: Array<{ subject: string; daysSince: number; lastDate: string }>;
  globalDue2Days: Array<{ subject: string; daysSince: number; lastDate: string }>;
  globalNeverLogged: string[];
}

function analyzeCoachWindow(
  state: StudyAppState,
  timeframe: ParsedTimeframe,
  todayYmd: string,
): WindowAnalysis {
  const allActiveSubjects = getActiveSubjects(state);
  const activeSet = new Set(allActiveSubjects.map((s) => s.toLowerCase()));

  const validAllSessions = state.sessions.filter(
    (s) => s.minutes > 0 && s.date <= todayYmd && activeSet.has(s.subject.trim().toLowerCase()),
  );

  const windowSessions = validAllSessions.filter((s) => {
    if (s.date > timeframe.endYmd) return false;
    if (timeframe.startYmd && s.date < timeframe.startYmd) return false;
    return true;
  });

  const totalMinutes = windowSessions.reduce((sum, s) => sum + s.minutes, 0);
  const activeDaysSet = new Set(windowSessions.map((s) => s.date));
  const activeDaysCount = activeDaysSet.size;

  let spanDays = timeframe.days ?? 0;
  if (timeframe.days === null) {
    if (validAllSessions.length > 0) {
      const earliest = validAllSessions.reduce(
        (min, s) => (s.date < min ? s.date : min),
        validAllSessions[0].date,
      );
      spanDays = Math.max(1, diffDaysYmd(todayYmd, earliest) + 1);
    } else {
      spanDays = 0;
    }
  }

  let targetMinutes = 0;
  const weeklyTarget = getEffectiveWeeklyGoalMinutes(state);
  if (timeframe.id === 'today') {
    targetMinutes = computeDashboardWindowSummary(state, 'today', todayYmd, todayYmd).targetMinutes;
    if (targetMinutes === 0 && weeklyTarget > 0) {
      targetMinutes = Math.round(weeklyTarget / 7);
    }
  } else if (timeframe.id === 'yesterday') {
    targetMinutes = computeDashboardWindowSummary(
      state,
      'yesterday',
      timeframe.startYmd ?? addDaysYmd(todayYmd, -1),
      todayYmd,
    ).targetMinutes;
    if (targetMinutes === 0 && weeklyTarget > 0) {
      targetMinutes = Math.round(weeklyTarget / 7);
    }
  } else if (timeframe.id === 'days' && timeframe.days === 7) {
    targetMinutes = computeDashboardWindowSummary(state, '7d', todayYmd, todayYmd).targetMinutes;
  } else if (timeframe.id === 'days' && timeframe.days === 30) {
    targetMinutes = computeDashboardWindowSummary(state, '30d', todayYmd, todayYmd).targetMinutes;
  } else if (timeframe.days !== null && weeklyTarget > 0) {
    targetMinutes = Math.round((weeklyTarget / 7) * timeframe.days);
  } else if (timeframe.id === 'all' && weeklyTarget > 0) {
    targetMinutes = weeklyTarget;
  }

  const remainingMinutes = targetMinutes > 0 ? Math.max(0, targetMinutes - totalMinutes) : 0;
  const progressPct =
    targetMinutes > 0 ? Math.min(100, Math.round((totalMinutes / targetMinutes) * 100)) : 0;

  const calendarDailyAvgMinutes = spanDays > 0 ? Math.round(totalMinutes / spanDays) : 0;
  const activeDayAvgMinutes = activeDaysCount > 0 ? Math.round(totalMinutes / activeDaysCount) : 0;

  const metrics = computeSubjectMetrics(windowSessions);
  const metricByKey = new Map(metrics.map((m) => [m.subject.trim().toLowerCase(), m]));
  const studiedKeysInWindow = new Set(metrics.map((m) => m.subject.trim().toLowerCase()));
  const unstudiedInWindow = allActiveSubjects.filter(
    (subj) => !studiedKeysInWindow.has(subj.trim().toLowerCase()),
  );

  const shareBase = Math.max(1, totalMinutes);
  const subjectShareRows: SubjectShareItem[] = [
    ...[...metrics]
      .sort((a, b) => b.totalMinutes - a.totalMinutes || a.subject.localeCompare(b.subject))
      .map((m) => ({
        subject: m.subject,
        totalMinutes: m.totalMinutes,
        sharePct: totalMinutes > 0 ? Math.round((m.totalMinutes / shareBase) * 100) : 0,
        avgConfidence: Number(m.avgConfidence.toFixed(1)),
        sessionCount: m.sessionCount,
      })),
    ...unstudiedInWindow.map((subj) => {
      const m = metricByKey.get(subj.toLowerCase());
      return {
        subject: subj,
        totalMinutes: m ? m.totalMinutes : 0,
        sharePct: 0,
        avgConfidence: m ? Number(m.avgConfidence.toFixed(1)) : null,
        sessionCount: m ? m.sessionCount : 0,
      };
    }),
  ];

  const weakestByConfidence = [...metrics].sort(
    (a, b) => a.avgConfidence - b.avgConfidence || a.totalMinutes - b.totalMinutes,
  );
  const strongestByConfidence = [...metrics].sort(
    (a, b) => b.avgConfidence - a.avgConfidence || b.totalMinutes - a.totalMinutes,
  );
  const lowConsistencyInWindow = metrics.filter(
    (m) => m.sessionCount === 1 && (timeframe.days === null || timeframe.days >= 5),
  );

  const latestBySubject = new Map<string, string>();
  for (const s of validAllSessions) {
    const key = s.subject.trim().toLowerCase();
    const prev = latestBySubject.get(key);
    if (!prev || s.date > prev) {
      latestBySubject.set(key, s.date);
    }
  }

  const globalOverdue3Plus: Array<{ subject: string; daysSince: number; lastDate: string }> = [];
  const globalDue2Days: Array<{ subject: string; daysSince: number; lastDate: string }> = [];
  const globalNeverLogged: string[] = [];

  for (const subj of allActiveSubjects) {
    const lastDate = latestBySubject.get(subj.toLowerCase());
    if (!lastDate) {
      globalNeverLogged.push(subj);
    } else {
      const gap = Math.max(0, diffDaysYmd(todayYmd, lastDate));
      if (gap >= 3) {
        globalOverdue3Plus.push({ subject: subj, daysSince: gap, lastDate });
      } else if (gap === 2) {
        globalDue2Days.push({ subject: subj, daysSince: gap, lastDate });
      }
    }
  }

  globalOverdue3Plus.sort((a, b) => b.daysSince - a.daysSince || a.subject.localeCompare(b.subject));

  return {
    timeframe,
    windowSessions,
    totalMinutes,
    targetMinutes,
    remainingMinutes,
    progressPct,
    sessionCount: windowSessions.length,
    activeDaysCount,
    spanDays,
    calendarDailyAvgMinutes,
    activeDayAvgMinutes,
    metrics,
    subjectShareRows,
    weakestByConfidence,
    strongestByConfidence,
    unstudiedInWindow,
    lowConsistencyInWindow,
    allActiveSubjects,
    globalOverdue3Plus,
    globalDue2Days,
    globalNeverLogged,
  };
}

function buildGoalProgressBullet(
  analysis: WindowAnalysis,
  replyLang: 'en' | 'bn',
): CoachQaBullet {
  const tfLabel = replyLang === 'bn' ? analysis.timeframe.labelBn : analysis.timeframe.labelEn;
  if (analysis.targetMinutes > 0) {
    return {
      label: replyLang === 'bn' ? `লক্ষ্য অগ্রগতি (${tfLabel})` : `Goal progress (${tfLabel})`,
      text:
        replyLang === 'bn'
          ? `${formatHours(analysis.totalMinutes, 1)} / ${formatHours(analysis.targetMinutes, 1)} ঘণ্টা সম্পন্ন (${analysis.progressPct}% · ${
              analysis.remainingMinutes > 0
                ? `${formatHours(analysis.remainingMinutes, 1)} ঘণ্টা বাকি`
                : 'লক্ষ্য অর্জিত!'
            })`
          : `${formatHours(analysis.totalMinutes, 1)} / ${formatHours(analysis.targetMinutes, 1)} hrs completed (${analysis.progressPct}% · ${
              analysis.remainingMinutes > 0
                ? `${formatHours(analysis.remainingMinutes, 1)} hrs remaining`
                : 'Target reached!'
            })`,
      tone: analysis.remainingMinutes === 0 ? 'good' : 'info',
    };
  }
  return {
    label: replyLang === 'bn' ? `সময়কালের সারসংক্ষেপ (${tfLabel})` : `Period progress (${tfLabel})`,
    text:
      replyLang === 'bn'
        ? `${formatHours(analysis.totalMinutes, 1)} ঘণ্টা (${analysis.sessionCount}টি সেশন, ${analysis.activeDaysCount} দিন) — এখনও কোনো লক্ষ্য সেট করা নেই।`
        : `${formatHours(analysis.totalMinutes, 1)} hrs logged across ${analysis.sessionCount} session(s) (${analysis.activeDaysCount} active day(s)) — no window target set yet.`,
    tone: 'info',
  };
}

function buildSubjectBreakdownBullet(
  analysis: WindowAnalysis,
  replyLang: 'en' | 'bn',
  outLang: Language,
): CoachQaBullet | null {
  if (analysis.subjectShareRows.length === 0) return null;
  const parts = analysis.subjectShareRows.map((row) => {
    const name = getSubjectLabel(row.subject, outLang);
    if (row.totalMinutes === 0) {
      return replyLang === 'bn'
        ? `${name}: ০ ঘণ্টা (0% — লগ নেই)`
        : `${name}: 0.0 hrs (0% — not logged)`;
    }
    const confStr = row.avgConfidence !== null ? `, ${row.avgConfidence.toFixed(1)}/5` : '';
    return replyLang === 'bn'
      ? `${name}: ${formatHours(row.totalMinutes, 1)} ঘণ্টা (${row.sharePct}%${confStr})`
      : `${name}: ${formatHours(row.totalMinutes, 1)} hrs (${row.sharePct}%${confStr})`;
  });
  return {
    label:
      replyLang === 'bn'
        ? 'বিষয়ভিত্তিক সময় ও শেয়ার (০ ঘণ্টাসহ)'
        : 'Subject breakdown (incl. 0h active subjects)',
    text: parts.join(' · '),
    tone: analysis.unstudiedInWindow.length > 0 ? 'info' : 'neutral',
  };
}

function buildWhyAttentionBullet(
  analysis: WindowAnalysis,
  replyLang: 'en' | 'bn',
  outLang: Language,
): CoachQaBullet | null {
  const reasons: string[] = [];
  const weakest = analysis.weakestByConfidence[0];
  if (weakest && weakest.avgConfidence <= 3.3) {
    const wName = getSubjectLabel(weakest.subject, outLang);
    reasons.push(
      replyLang === 'bn'
        ? `${wName} (${weakest.avgConfidence.toFixed(1)}/5, ${formatHours(weakest.totalMinutes, 1)} ঘণ্টা): সময় দিলেও কনফিডেন্স কম — মূল ধারণা ও অনুশীলন প্রশ্ন সমাধান দরকার`
        : `${wName} (${weakest.avgConfidence.toFixed(1)}/5 across ${formatHours(weakest.totalMinutes, 1)} hrs): confidence stays low despite study hours — switch to active problem practice`,
    );
  }
  if (analysis.globalNeverLogged.length > 0) {
    const unstudiedNames = analysis.globalNeverLogged.map((s) => getSubjectLabel(s, outLang)).join(', ');
    reasons.push(
      replyLang === 'bn'
        ? `${unstudiedNames} (০ ঘণ্টা): সক্রিয় বিষয় হলেও এখনও কোনো সেশন বা কনফিডেন্স বেসলাইন লগ হয়নি — প্রথম সেশন শুরু করা জরুরি`
        : `${unstudiedNames} (0.0 hrs): active subject with zero logged sessions or confidence baseline yet — log a starter block`,
    );
  } else if (analysis.unstudiedInWindow.length > 0) {
    const winNames = analysis.unstudiedInWindow
      .slice(0, 3)
      .map((s) => getSubjectLabel(s, outLang))
      .join(', ');
    reasons.push(
      replyLang === 'bn'
        ? `${winNames}: এই সময়ে ০ ঘণ্টা পড়া হয়েছে — সিলেবাসের ভারসাম্য নষ্ট হওয়ার ঝুঁকি`
        : `${winNames}: 0 hrs logged in this window — risking syllabus imbalance`,
    );
  }
  if (analysis.globalOverdue3Plus.length > 0) {
    const topOver = analysis.globalOverdue3Plus[0];
    const oName = getSubjectLabel(topOver.subject, outLang);
    reasons.push(
      replyLang === 'bn'
        ? `${oName} (${topOver.daysSince} দিন বিরতি): ৩+ দিনের বেশি না পড়ায় ভুলে যাওয়ার প্রবণতা বাড়ছে`
        : `${oName} (${topOver.daysSince}d gap): 3+ unstudied days increase recall decay without a quick revision`,
    );
  }
  if (reasons.length === 0) return null;
  return {
    label: replyLang === 'bn' ? 'কেন মনোযোগ দরকার' : 'Why attention is needed',
    text: reasons.join('; '),
    tone: 'warn',
  };
}

function buildStructuredResponse(params: {
  summary: string;
  bullets: CoachQaBullet[];
  nextStep?: string;
  timeframeLabel?: string;
  replyLang: 'en' | 'bn';
  suggestedSubject?: string;
  suggestedMinutes?: number;
}): CoachQaResponse {
  const lines = [
    params.summary,
    ...params.bullets.map((b) => `• ${b.label ? `${b.label}: ` : ''}${b.text}`),
    ...(params.nextStep ? [params.nextStep] : []),
  ];
  return {
    summary: params.summary,
    bullets: params.bullets,
    nextStep: params.nextStep,
    timeframeLabel: params.timeframeLabel,
    answer: lines.join('\n'),
    replyLang: params.replyLang,
    suggestedSubject: params.suggestedSubject,
    suggestedMinutes: params.suggestedMinutes,
  };
}

const SUBJECT_ALIASES: Record<string, string[]> = {
  Mathematics: ['math', 'maths', 'mathematics', 'গণিত', 'অঙ্ক', 'অংক', 'onko', 'gonit'],
  Science: ['science', 'বিজ্ঞান', 'bigyan'],
  Physics: ['physics', 'phy', 'পদার্থ', 'পদার্থবিজ্ঞান', 'podartho'],
  Chemistry: ['chemistry', 'chem', 'রসায়ন', 'রসায়ন', 'rosayon'],
  Biology: ['biology', 'bio', 'জীববিজ্ঞান', 'জীব', 'jibbigyan'],
  English: ['english', 'eng', 'ইংরেজি', 'ingreji'],
  Bengali: ['bengali', 'bangla', 'ben', 'বাংলা'],
  Accountancy: ['accountancy', 'accounting', 'acct', 'হিসাববিজ্ঞান', 'হিসাব'],
  Economics: ['economics', 'econ', 'অর্থনীতি'],
  History: ['history', 'hist', 'ইতিহাস', 'itihas'],
  Geography: ['geography', 'geo', 'ভূগোল', 'bhugol'],
  'Computer Science': ['computer science', 'computer', 'cs', 'কম্পিউটার'],
};

function findMentionedSubject(question: string, state: StudyAppState): string | null {
  const q = question.trim().toLowerCase();
  const active = getActiveSubjects(state);

  for (const subj of active) {
    const low = subj.toLowerCase();
    if (q.includes(low)) return subj;
    const aliases = SUBJECT_ALIASES[subj];
    if (aliases?.some((a) => q.includes(a.toLowerCase()))) {
      return subj;
    }
  }
  for (const def of DEFAULT_SUBJECTS) {
    const aliases = SUBJECT_ALIASES[def.id];
    if (
      q.includes(def.id.toLowerCase()) ||
      q.includes(def.labels.bn.toLowerCase()) ||
      aliases?.some((a) => q.includes(a.toLowerCase()))
    ) {
      return def.id;
    }
  }
  return null;
}

export function answerCoachQuestion(
  question: string,
  state: StudyAppState,
  todayYmd: string = getTodayYmd(),
  uiLang: Language = 'en',
): CoachQaResponse {
  const trimmed = question.trim();
  const replyLang = detectReplyLanguage(trimmed, uiLang);
  const coach = computeLocalCoachAnalysis(state, todayYmd);
  const gamification = computeGamification(state, todayYmd);
  const outLang: Language = replyLang === 'bn' ? 'bn' : 'en';

  const defaultAllTimeframe: ParsedTimeframe = {
    id: 'all',
    days: null,
    startYmd: null,
    endYmd: todayYmd,
    labelEn: 'All Stored Data',
    labelBn: 'সর্বমোট সংরক্ষিত ডেটা',
  };

  const default7dTimeframe: ParsedTimeframe = {
    id: 'days',
    days: 7,
    startYmd: addDaysYmd(todayYmd, -6),
    endYmd: todayYmd,
    labelEn: 'Last 7 Days',
    labelBn: 'গত ৭ দিন',
  };

  if (!trimmed) {
    return buildStructuredResponse({
      replyLang,
      summary:
        replyLang === 'bn'
          ? 'আপনার সংরক্ষিত স্টাডি ডেটা থেকে জানতে যেকোনো প্রশ্ন করুন।'
          : 'Ask any question about your saved study logs across any timeframe.',
      bullets: [
        {
          label: replyLang === 'bn' ? 'উদাহরণ' : 'Try asking',
          text:
            replyLang === 'bn'
              ? 'কোন বিষয়টি সবচেয়ে দুর্বল? · কোনগুলো রিভিশন দরকার? · গত ৭ দিন বা গত ১ বছরের হিসাব।'
              : 'Which subject is weakest? · Which subjects need revision? · Summarize last 7 days or last 1 year.',
          tone: 'info',
        },
      ],
    });
  }

  if (!coach.hasData && state.exams.length === 0 && state.subjectAims.length === 0) {
    return buildStructuredResponse({
      replyLang,
      summary:
        replyLang === 'bn'
          ? 'এখনও কোনো স্টাডি সেশন সেভ করা নেই।'
          : 'No study sessions are saved in localStorage yet.',
      bullets: [
        {
          label: replyLang === 'bn' ? 'শুরু করুন' : 'Get started',
          text:
            replyLang === 'bn'
              ? 'Log ট্যাবে প্রথম সেশন যোগ করুন বা Demo Data লোড করুন — তারপর আমি আপনার আসল ডেটা বিশ্লেষণ করে উত্তর দেব।'
              : 'Log your first session or load Demo Data so I can analyze your real study hours, confidence, and gaps.',
          tone: 'info',
        },
      ],
    });
  }

  const q = trimmed.toLowerCase();
  const explicitTimeframe = parseCoachTimeframe(trimmed, todayYmd);
  const mentionedSubject = findMentionedSubject(trimmed, state);

  // 1. Specific Subject Query (supports optional timeframe!)
  if (mentionedSubject) {
    const tf = explicitTimeframe ?? defaultAllTimeframe;
    const tfLabel = replyLang === 'bn' ? tf.labelBn : tf.labelEn;
    const allSubSessions = sortSessionsNewest(
      state.sessions.filter(
        (s) =>
          s.minutes > 0 &&
          s.date <= todayYmd &&
          s.subject.trim().toLowerCase() === mentionedSubject.toLowerCase(),
      ),
    );
    const scopedSessions = allSubSessions.filter((s) => {
      if (s.date > tf.endYmd) return false;
      if (tf.startYmd && s.date < tf.startYmd) return false;
      return true;
    });

    const label = getSubjectLabel(mentionedSubject, outLang);
    const totalMins = scopedSessions.reduce((sum, s) => sum + s.minutes, 0);
    const avgConf =
      scopedSessions.length > 0
        ? (scopedSessions.reduce((sum, s) => sum + s.confidence, 0) / scopedSessions.length).toFixed(1)
        : null;
    const latestOverall = allSubSessions[0];
    const gap = latestOverall ? Math.max(0, diffDaysYmd(todayYmd, latestOverall.date)) : null;

    if (scopedSessions.length === 0) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        suggestedSubject: mentionedSubject,
        suggestedMinutes: 45,
        summary:
          replyLang === 'bn'
            ? `${tfLabel} সময়ে ${label} বিষয়ে কোনো স্টাডি সেশন লগ করা হয়নি।`
            : `No sessions are logged for ${label} in ${tfLabel}.`,
        bullets: [
          {
            label: replyLang === 'bn' ? 'সর্বশেষ অবস্থা' : 'Latest log status',
            text:
              latestOverall && gap !== null
                ? replyLang === 'bn'
                  ? `সর্বশেষ পড়া হয়েছিল ${gap} দিন আগে (${formatShortDate(latestOverall.date, 'bn', true)})।`
                  : `Last studied ${gap} day(s) ago (${formatShortDate(latestOverall.date, 'en', true)}).`
                : replyLang === 'bn'
                  ? 'এই বিষয়ে এখনও কোনো লগ নেই — কনফিডেন্স রেটিংও পাওয়া যায়নি।'
                  : 'No sessions or confidence ratings exist for this subject yet.',
            tone: 'warn',
          },
        ],
        nextStep:
          replyLang === 'bn'
            ? `আজই ${label}-এর ওপর ৩০–৪৫ মিনিটের একটি ফোকাসড সেশন লগ করে গ্যাপ পূরণ করুন।`
            : `Start a focused 30–45 min sprint on ${label} and rate your confidence afterward.`,
      });
    }

    const activeAims = state.subjectAims.filter(
      (a) => a.subject.trim().toLowerCase() === mentionedSubject.toLowerCase(),
    );
    const aimBullet: CoachQaBullet | null =
      activeAims.length > 0
        ? (() => {
            const aim = activeAims[activeAims.length - 1];
            const actualAim = getSubjectAimActualMinutes(state.sessions, aim, '7d', todayYmd);
            const pct = Math.min(100, Math.round((actualAim / aim.targetMinutes) * 100));
            return {
              label: replyLang === 'bn' ? 'লক্ষ্য অগ্রগতি' : 'Aim progress',
              text:
                replyLang === 'bn'
                  ? `${fmtTime(actualAim, 'bn')} / ${fmtTime(aim.targetMinutes, 'bn')} (${pct}%)`
                  : `${fmtTime(actualAim, 'en')} / ${fmtTime(aim.targetMinutes, 'en')} (${pct}%)`,
              tone: pct >= 100 ? 'good' : 'info',
            };
          })()
        : null;

    const latestScoped = scopedSessions[0];
    const isWeakConf = avgConf !== null && Number(avgConf) <= 3.0;
    const isNeedsRevision = gap !== null && gap >= 2;

    const bullets: CoachQaBullet[] = [
      {
        label: replyLang === 'bn' ? 'কনফিডেন্স (শক্তি/দুর্বলতা)' : 'Confidence (Strength)',
        text:
          replyLang === 'bn'
            ? `গড় ${avgConf}/5 (${scopedSessions.length}টি সেশন)${isWeakConf ? ' — দুর্বল জায়গা, আরও অনুশীলন প্রয়োজন' : ' — স্থিতিশীল দখল'}${latestScoped.topic ? ` · সর্বশেষ টপিক: ${latestScoped.topic}` : ''}`
            : `${avgConf}/5 avg across ${scopedSessions.length} session(s)${isWeakConf ? ' — weak area needing extra concept practice' : ' — solid grasp'}${latestScoped.topic ? ` · latest topic: ${latestScoped.topic}` : ''}`,
        tone: isWeakConf ? 'warn' : 'good',
      },
      {
        label: replyLang === 'bn' ? 'রিভিশন / বিরতি' : 'Revision / Recency',
        text:
          gap === 0
            ? replyLang === 'bn'
              ? 'আজই পড়া হয়েছে (কোনো গ্যাপ নেই)।'
              : 'Studied today (up to date).'
            : replyLang === 'bn'
              ? `সর্বশেষ পড়া ${gap} দিন আগে${isNeedsRevision ? ' — রিভিশনের সময় হয়েছে!' : '।'}`
              : `Last studied ${gap} day(s) ago${isNeedsRevision ? ' — due for revision!' : '.'}`,
        tone: isNeedsRevision ? 'warn' : 'neutral',
      },
    ];
    if (aimBullet) bullets.push(aimBullet);

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: mentionedSubject,
      suggestedMinutes: isWeakConf ? 60 : 45,
      summary:
        replyLang === 'bn'
          ? `${label} (${tfLabel}): ${scopedSessions.length}টি সেশনে মোট ${fmtTime(totalMins, 'bn')} পড়া হয়েছে।`
          : `${label} (${tfLabel}): ${fmtTime(totalMins, 'en')} logged across ${scopedSessions.length} session(s).`,
      bullets,
      nextStep: isWeakConf || isNeedsRevision
        ? replyLang === 'bn'
          ? `পরামর্শ: ${label}-এ ৪৫ মিনিটের ফোকাস সেশন করুন।`
          : `Next step: Run a 45-min revision & practice block on ${label}.`
        : undefined,
    });
  }

  // 2. Weakest Subjects Query (Confidence, Missing Ratings & Consistency — distinct from Revision!)
  if (
    /(weak|weakest|worst|lowest|struggl|hard|difficult|দুর্বল|কমজোর|কঠিন|সমস্যা|সবচেয়ে কম|উইক|durbol|kom)/i.test(
      q,
    )
  ) {
    const tf = explicitTimeframe ?? default7dTimeframe;
    const analysis = analyzeCoachWindow(state, tf, todayYmd);
    const tfLabel = replyLang === 'bn' ? tf.labelBn : tf.labelEn;

    if (analysis.metrics.length === 0 && analysis.unstudiedInWindow.length === 0) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        summary:
          replyLang === 'bn'
            ? `${tfLabel} সময়ে দুর্বল বিষয় বিশ্লেষণের জন্য কোনো লগ পাওয়া যায়নি।`
            : `No study logs found in ${tfLabel} to evaluate weak subjects.`,
        bullets: [],
      });
    }

    const lowest = analysis.weakestByConfidence[0];
    const lowConfList = analysis.weakestByConfidence.filter((m) => m.avgConfidence <= 3.2);
    const focusTargets = lowConfList.length > 0 ? lowConfList : analysis.weakestByConfidence.slice(0, 2);

    const bullets: CoachQaBullet[] = [buildGoalProgressBullet(analysis, replyLang)];

    if (focusTargets.length > 0) {
      const details = focusTargets
        .slice(0, 3)
        .map((m) => {
          const lowTopics = analysis.windowSessions
            .filter(
              (s) =>
                s.subject.toLowerCase() === m.subject.toLowerCase() &&
                s.confidence <= 3 &&
                s.topic.trim().length > 0,
            )
            .slice(0, 2)
            .map((s) => s.topic);
          const topicStr = lowTopics.length > 0 ? ` (${lowTopics.join(', ')})` : '';
          return `${getSubjectLabel(m.subject, outLang)}: ${m.avgConfidence.toFixed(1)}/5 · ${fmtTime(m.totalMinutes, replyLang)} (${m.sessionCount}${replyLang === 'bn' ? ' সেশন' : 'x'})${topicStr}`;
        })
        .join(' · ');

      bullets.push({
        label: replyLang === 'bn' ? 'কম কনফিডেন্স (১–৫ স্কেল)' : 'Lowest confidence scores',
        text: details,
        tone: lowest && lowest.avgConfidence <= 2.8 ? 'warn' : 'info',
      });
    } else {
      bullets.push({
        label: replyLang === 'bn' ? 'কনফিডেন্স রেটিং' : 'Confidence ratings',
        text:
          replyLang === 'bn'
            ? `${tfLabel} সময়ে কোনো বিষয়ে কনফিডেন্স রেটিং লগ পাওয়া যায়নি।`
            : `No confidence-rated sessions exist in ${tfLabel} yet.`,
        tone: 'warn',
      });
    }

    const shareBullet = buildSubjectBreakdownBullet(analysis, replyLang, outLang);
    if (shareBullet) bullets.push(shareBullet);

    const whyBullet = buildWhyAttentionBullet(analysis, replyLang, outLang);
    if (whyBullet) bullets.push(whyBullet);

    if (analysis.lowConsistencyInWindow.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? 'কম ধারাবাহিকতা' : 'Low practice consistency',
        text:
          replyLang === 'bn'
            ? `${analysis.lowConsistencyInWindow.map((m) => getSubjectLabel(m.subject, 'bn')).join(', ')} — মাত্র ১টি সেশন লগ হয়েছে।`
            : `${analysis.lowConsistencyInWindow.map((m) => getSubjectLabel(m.subject, 'en')).join(', ')} — only 1 logged session in ${tfLabel}.`,
        tone: 'neutral',
      });
    }

    if (analysis.globalOverdue3Plus.length > 0 || analysis.globalDue2Days.length > 0) {
      const revNames = [
        ...analysis.globalOverdue3Plus.map(
          (i) => `${getSubjectLabel(i.subject, outLang)} (${i.daysSince}d)`,
        ),
        ...analysis.globalDue2Days.map(
          (i) => `${getSubjectLabel(i.subject, outLang)} (2d)`,
        ),
      ].join(', ');
      bullets.push({
        label: replyLang === 'bn' ? 'আলাদাভাবে রিভিশন গ্যাপ' : 'Separate revision note',
        text:
          replyLang === 'bn'
            ? `সময়ের বিরতির কারণে রিভিশন দরকার: ${revNames} (এগুলো বিরতিজনিত, শুধুই কম কনফিডেন্সের কারণে নয়)।`
            : `Due for time-gap revision (separate from confidence): ${revNames}.`,
        tone: 'info',
      });
    }

    const primarySubject = lowest?.subject ?? analysis.unstudiedInWindow[0];
    const primaryLabel = primarySubject ? getSubjectLabel(primarySubject, outLang) : '';

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: primarySubject,
      suggestedMinutes: lowest && lowest.avgConfidence <= 2.5 ? 60 : 45,
      summary: lowest
        ? replyLang === 'bn'
          ? `কনফিডেন্স অনুযায়ী (${tfLabel}) সবচেয়ে দুর্বল বিষয় হলো ${getSubjectLabel(lowest.subject, 'bn')} (${lowest.avgConfidence.toFixed(1)}/5)${analysis.globalNeverLogged.length > 0 ? ` এবং ${analysis.globalNeverLogged.map((s) => getSubjectLabel(s, 'bn')).join(', ')} এখনও ০ ঘণ্টায় আছে` : ''}।`
          : `Based on confidence ratings (${tfLabel}), your weakest subject is ${getSubjectLabel(lowest.subject, 'en')} at ${lowest.avgConfidence.toFixed(1)}/5${analysis.globalNeverLogged.length > 0 ? `, while ${analysis.globalNeverLogged.map((s) => getSubjectLabel(s, 'en')).join(', ')} currently sits at 0.0 hrs` : ''}.`
        : replyLang === 'bn'
          ? `${tfLabel} সময়ে কোনো কনফিডেন্স লগ না থাকায় অ-পঠিত বিষয়গুলো অগ্রাধিকার পাচ্ছে।`
          : `No confidence ratings are logged in ${tfLabel} yet — start with an unrated active subject.`,
      bullets,
      nextStep: primaryLabel
        ? replyLang === 'bn'
          ? `পরবর্তী পদক্ষেপ: ${primaryLabel}-এ ৪৫–৬০ মিনিটের ধারণা ঝালাই ও প্রশ্ন অনুশীলন শুরু করুন${analysis.globalNeverLogged[0] ? ` এবং তারপর ${getSubjectLabel(analysis.globalNeverLogged[0], 'bn')}-এ ৩০ মিনিটের প্রথম সেশন যোগ করুন` : ''}।`
          : `Next step: Run a 45–60 min focused drill on ${primaryLabel} to lift confidence${analysis.globalNeverLogged[0] ? `, then log a 30-min starter session for ${getSubjectLabel(analysis.globalNeverLogged[0], 'en')}` : ''}.`
        : undefined,
    });
  }

  // 3. Revision / Missed / Overdue / Unstudied Query (Days Since Last Studied & Missing in Window)
  if (
    /(inactive|missed|haven't studied|not studied|overdue|revise|revision|skip|gap|forget|forgot|পড়িনি|পড়িনি|বাদ|কতদিন|রিভিশন|মিস)/i.test(
      q,
    )
  ) {
    const tf = explicitTimeframe ?? default7dTimeframe;
    const analysis = analyzeCoachWindow(state, tf, todayYmd);
    const tfLabel = replyLang === 'bn' ? tf.labelBn : tf.labelEn;

    const bullets: CoachQaBullet[] = [buildGoalProgressBullet(analysis, replyLang)];

    if (analysis.globalOverdue3Plus.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? 'জরুরি রিভিশন (৩+ দিন বাকি)' : 'High-priority revision (3+ days ago)',
        text: analysis.globalOverdue3Plus
          .map((i) =>
            replyLang === 'bn'
              ? `${getSubjectLabel(i.subject, 'bn')} (${i.daysSince} দিন আগে · ${formatShortDate(i.lastDate, 'bn', false)})`
              : `${getSubjectLabel(i.subject, 'en')} (${i.daysSince} days ago · ${formatShortDate(i.lastDate, 'en', false)})`,
          )
          .join(', '),
        tone: 'warn',
      });
    }

    if (analysis.globalDue2Days.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? 'শিগগিরই রিভিশন (২ দিন বাকি)' : 'Plan soon (2 days ago)',
        text: analysis.globalDue2Days
          .map((i) =>
            replyLang === 'bn'
              ? `${getSubjectLabel(i.subject, 'bn')} (২ দিন আগে)`
              : `${getSubjectLabel(i.subject, 'en')} (2 days ago)`,
          )
          .join(', '),
        tone: 'warn',
      });
    }

    if (analysis.globalNeverLogged.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? 'এখনও কোনো লগ নেই (০ ঘণ্টা)' : 'Not logged yet (0 hrs)',
        text: analysis.globalNeverLogged.map((s) => getSubjectLabel(s, outLang)).join(', '),
        tone: 'warn',
      });
    }

    if (explicitTimeframe && analysis.unstudiedInWindow.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? `${tfLabel}-এ অ-পঠিত` : `Not studied in ${tfLabel}`,
        text: analysis.unstudiedInWindow.map((s) => getSubjectLabel(s, outLang)).join(', '),
        tone: 'info',
      });
    }

    const shareBullet = buildSubjectBreakdownBullet(analysis, replyLang, outLang);
    if (shareBullet) bullets.push(shareBullet);

    const whyBullet = buildWhyAttentionBullet(analysis, replyLang, outLang);
    if (whyBullet) bullets.push(whyBullet);

    const totalNeedingRevision =
      analysis.globalOverdue3Plus.length +
      analysis.globalDue2Days.length +
      analysis.globalNeverLogged.length;

    if (totalNeedingRevision === 0 && analysis.unstudiedInWindow.length === 0) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        summary:
          replyLang === 'bn'
            ? `দারুণ ধারাবাহিকতা! আপনার সক্রিয় সব বিষয়ই গত ১–২ দিনের মধ্যে এবং ${tfLabel}-এ পড়া হয়েছে।`
            : `Great rotation! Every active subject has been studied recently and within ${tfLabel}.`,
        bullets,
      });
    }

    const topRevisionSubject =
      analysis.globalOverdue3Plus[0]?.subject ??
      analysis.globalNeverLogged[0] ??
      analysis.globalDue2Days[0]?.subject ??
      analysis.unstudiedInWindow[0];

    const topLabel = topRevisionSubject ? getSubjectLabel(topRevisionSubject, outLang) : '';

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: topRevisionSubject,
      suggestedMinutes: 45,
      summary:
        replyLang === 'bn'
          ? `রিভিশন চেক (${tfLabel}): ${totalNeedingRevision > 0 ? `${totalNeedingRevision}টি সক্রিয় বিষয়ে বিরতি বা ০ ঘণ্টার গ্যাপ রয়েছে।` : `${tfLabel}-এ কিছু বিষয় পড়া হয়নি।`}`
          : `Revision check (${tfLabel}): ${totalNeedingRevision > 0 ? `${totalNeedingRevision} active subject(s) have overdue gaps or 0 logged sessions.` : `Some active subjects have 0 logs in ${tfLabel}.`}`,
      bullets,
      nextStep: topLabel
        ? replyLang === 'bn'
          ? `প্রথমে ${topLabel} দিয়ে ৩০–৪৫ মিনিটের একটি কুইক রিকল ও রিভিশন সেশন শুরু করুন।`
          : `Next step: Start with ${topLabel} for a 30–45 min active-recall session to close the gap.`
        : undefined,
    });
  }

  // 4. Strongest Subject Query (respects timeframe!)
  if (/(strong|strongest|best|top|highest|good at|ভালো|শক্তিশালী|সেরা|সবচেয়ে ভালো|bhalo|sera)/i.test(q)) {
    const tf = explicitTimeframe ?? defaultAllTimeframe;
    const analysis = analyzeCoachWindow(state, tf, todayYmd);
    const tfLabel = replyLang === 'bn' ? tf.labelBn : tf.labelEn;
    const strongest = analysis.strongestByConfidence[0];

    if (!strongest) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        summary:
          replyLang === 'bn'
            ? `${tfLabel} সময়ে সবচেয়ে শক্তিশালী বিষয় নির্ণয়ের জন্য কোনো লগ পাওয়া যায়নি।`
            : `No study logs exist in ${tfLabel} yet to identify your strongest subject.`,
        bullets: [],
      });
    }

    const strongLabel = getSubjectLabel(strongest.subject, outLang);
    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: strongest.subject,
      suggestedMinutes: 30,
      summary:
        replyLang === 'bn'
          ? `${tfLabel} সময়ে আপনার সবচেয়ে শক্তিশালী বিষয় ${strongLabel} (${strongest.avgConfidence.toFixed(1)}/5 গড় কনফিডেন্স)।`
          : `Your strongest subject in ${tfLabel} is ${strongLabel} at ${strongest.avgConfidence.toFixed(1)}/5 avg confidence.`,
      bullets: [
        {
          label: replyLang === 'bn' ? 'অগ্রগতি' : 'Performance',
          text:
            replyLang === 'bn'
              ? `মোট ${fmtTime(strongest.totalMinutes, 'bn')} (${strongest.sessionCount}টি সেশন)`
              : `${fmtTime(strongest.totalMinutes, 'en')} logged across ${strongest.sessionCount} session(s)`,
          tone: 'good',
        },
        ...(analysis.weakestByConfidence[0] &&
        analysis.weakestByConfidence[0].subject !== strongest.subject
          ? [
              {
                label: replyLang === 'bn' ? 'তুলনামূলক দুর্বল' : 'Needs more focus',
                text: `${getSubjectLabel(analysis.weakestByConfidence[0].subject, outLang)} (${analysis.weakestByConfidence[0].avgConfidence.toFixed(1)}/5)`,
                tone: 'info' as const,
              },
            ]
          : []),
      ],
    });
  }

  // 5. What should I study next / Recommendation
  if (/(next|should i study|recommend|suggest|what to study|এখন কী|কী পড়ব|সাজেশন|ki porbo|porbo)/i.test(q)) {
    const analysis7 = analyzeCoachWindow(state, explicitTimeframe ?? default7dTimeframe, todayYmd);
    const tfLabel = replyLang === 'bn' ? analysis7.timeframe.labelBn : analysis7.timeframe.labelEn;
    if (!coach.nextStep && analysis7.globalNeverLogged.length === 0) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        summary:
          replyLang === 'bn'
            ? 'সেশন লগ করার পর আমি আপনার জন্য পরবর্তী সেরা টপিক ও সময় সাজিয়ে দেব।'
            : 'Log your first study session to unlock personalized next-step recommendations.',
        bullets: [],
      });
    }
    const targetSubj = coach.nextStep?.subject ?? analysis7.globalNeverLogged[0];
    const nextLabel = getSubjectLabel(targetSubj, outLang);
    const topicPart = coach.nextStep?.topic ? ` (${coach.nextStep.topic})` : '';
    const recMins = coach.nextStep?.recommendedMinutes ?? 45;
    const dur = fmtTime(recMins, replyLang);

    const bullets: CoachQaBullet[] = [buildGoalProgressBullet(analysis7, replyLang)];
    const shareBullet = buildSubjectBreakdownBullet(analysis7, replyLang, outLang);
    if (shareBullet) bullets.push(shareBullet);
    const whyBullet = buildWhyAttentionBullet(analysis7, replyLang, outLang);
    if (whyBullet) bullets.push(whyBullet);

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: targetSubj,
      suggestedMinutes: recMins,
      summary:
        replyLang === 'bn'
          ? `পরবর্তী সেরা পদক্ষেপ (${tfLabel}): ${nextLabel}${topicPart} — ${dur} পড়া।`
          : `Recommended next focus (${tfLabel}): ${nextLabel}${topicPart} for ${dur}.`,
      bullets,
      nextStep:
        replyLang === 'bn'
          ? `কনফিডেন্স স্কোর, ০-ঘণ্টার বিষয় ও রিভিশন বিরতি বিশ্লেষণ করে এখন ${nextLabel}-এ শুরু করা সবচেয়ে কার্যকর।`
          : `Start ${nextLabel} for ${dur} now via Timer or Log Session, then rotate into any remaining 0-hr or overdue subjects.`,
    });
  }

  // 6. Confidence Trend Query
  if (/(trend|improv|declin|dropp|progressing|ট্রেন্ড|বাড়ছে|কমছে|উন্নতি|অবনতি)/i.test(q)) {
    const trend = coach.confidenceTrend;
    if (!trend.hasEnoughData) {
      return buildStructuredResponse({
        replyLang,
        summary:
          replyLang === 'bn'
            ? 'কনফিডেন্স ট্রেন্ড দেখার জন্য কমপক্ষে ২টি সেশন লগ করা প্রয়োজন।'
            : 'Log at least 2 study sessions so I can compare your earlier vs. recent confidence trend.',
        bullets: [],
      });
    }
    const dirLabel =
      trend.overallDirection === 'improving'
        ? replyLang === 'bn'
          ? 'উন্নতির দিকে (+)'
          : 'Improving'
        : trend.overallDirection === 'declining'
          ? replyLang === 'bn'
            ? 'কমতির দিকে (-)'
            : 'Declining'
          : replyLang === 'bn'
            ? 'স্থিতিশীল'
            : 'Steady';

    const bullets: CoachQaBullet[] = [
      {
        label: replyLang === 'bn' ? 'সামগ্রিক তুলনা' : 'Overall shift',
        text: `${trend.overallEarlierAvg?.toFixed(1)}/5 → ${trend.overallRecentAvg?.toFixed(1)}/5 (${(trend.overallDelta ?? 0) >= 0 ? '+' : ''}${trend.overallDelta?.toFixed(1)})`,
        tone:
          trend.overallDirection === 'improving'
            ? 'good'
            : trend.overallDirection === 'declining'
              ? 'warn'
              : 'neutral',
      },
      ...trend.subjectTrends.slice(0, 3).map((st) => ({
        label: getSubjectLabel(st.subject, outLang),
        text: `${st.earlierAvg.toFixed(1)} → ${st.recentAvg.toFixed(1)}/5 (${st.delta >= 0 ? `+${st.delta.toFixed(1)}` : st.delta.toFixed(1)})`,
        tone: (st.direction === 'declining' ? 'warn' : st.direction === 'improving' ? 'good' : 'neutral') as
          | 'warn'
          | 'good'
          | 'neutral',
      })),
    ];

    const topDecline = trend.subjectTrends.find((s) => s.direction === 'declining');
    return buildStructuredResponse({
      replyLang,
      suggestedSubject: topDecline?.subject ?? coach.weakest?.subject,
      summary:
        replyLang === 'bn'
          ? `আপনার সামগ্রিক কনফিডেন্স ট্রেন্ড: ${dirLabel}।`
          : `Overall confidence trend: ${dirLabel}.`,
      bullets,
    });
  }

  // 7. Confidence Overview Query (respects timeframe!)
  if (/(confidence|rating|score|আত্মবিশ্বাস|কনফিডেন্স|স্কোর)/i.test(q)) {
    const tf = explicitTimeframe ?? defaultAllTimeframe;
    const analysis = analyzeCoachWindow(state, tf, todayYmd);
    const tfLabel = replyLang === 'bn' ? tf.labelBn : tf.labelEn;

    if (analysis.weakestByConfidence.length === 0) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: tfLabel,
        summary:
          replyLang === 'bn'
            ? `${tfLabel} সময়ে কনফিডেন্স রেটিংসহ কোনো লগ পাওয়া যায়নি।`
            : `No confidence-rated sessions exist in ${tfLabel} yet.`,
        bullets: [],
      });
    }

    const overallConf = (
      analysis.windowSessions.reduce((s, x) => s + x.confidence, 0) / analysis.windowSessions.length
    ).toFixed(1);

    const bullets: CoachQaBullet[] = analysis.weakestByConfidence.slice(0, 5).map((m) => ({
      label: getSubjectLabel(m.subject, outLang),
      text: `${m.avgConfidence.toFixed(1)}/5 · ${fmtTime(m.totalMinutes, replyLang)} (${m.sessionCount}${replyLang === 'bn' ? ' সেশন' : 'x'})`,
      tone: m.avgConfidence <= 2.8 ? 'warn' : m.avgConfidence >= 4 ? 'good' : 'neutral',
    }));

    if (analysis.unstudiedInWindow.length > 0) {
      bullets.push({
        label: replyLang === 'bn' ? 'রেটিং অনুপস্থিত' : 'No rating in window',
        text: analysis.unstudiedInWindow.map((s) => getSubjectLabel(s, outLang)).join(', '),
        tone: 'info',
      });
    }

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: analysis.weakestByConfidence[0]?.subject,
      summary:
        replyLang === 'bn'
          ? `${tfLabel}-এ সামগ্রিক গড় কনফিডেন্স ${overallConf}/5 (কম থেকে বেশি নিচে দেওয়া হলো)।`
          : `Average confidence in ${tfLabel} is ${overallConf}/5 (ranked lowest to highest):`,
      bullets,
    });
  }

  // 8. Study Recovery / Shortfall Query
  if (/(recover|catch up|behind|deficit|shortfall|missed goal|রিকভার|পোষা|ঘাটতি|পিছিয়ে)/i.test(q)) {
    const rec = coach.recoveryPlan;
    const topPriority = rec.prioritySubjects[0];
    if (rec.weeklyShortfallMinutes === 0 && !rec.streakAtRisk) {
      return buildStructuredResponse({
        replyLang,
        timeframeLabel: replyLang === 'bn' ? 'গত ৭ দিন' : 'Last 7 Days',
        summary:
          replyLang === 'bn'
            ? 'এই মুহূর্তে কোনো সাপ্তাহিক ঘাটতি নেই — আপনার গতি একদম ঠিক আছে।'
            : 'Zero weekly shortfall right now — your current study pace is on track.',
        bullets: [],
      });
    }
    const priorityName = topPriority ? getSubjectLabel(topPriority.subject, outLang) : '';
    return buildStructuredResponse({
      replyLang,
      timeframeLabel: replyLang === 'bn' ? 'গত ৭ দিন' : 'Last 7 Days',
      suggestedSubject: topPriority?.subject ?? coach.weakest?.subject,
      suggestedMinutes: rec.suggestedBlockMinutes,
      summary:
        replyLang === 'bn'
          ? `সাপ্তাহিক ঘাটতি: ${fmtTime(rec.weeklyShortfallMinutes, 'bn')} (বাকি ${rec.remainingDays} দিন)।`
          : `Weekly shortfall: ${fmtTime(rec.weeklyShortfallMinutes, 'en')} (${rec.remainingDays} window day left).`,
      bullets: [
        {
          label: replyLang === 'bn' ? 'রিকভারি পরিকল্পনা' : 'Suggested pace',
          text:
            replyLang === 'bn'
              ? `${rec.suggestedSessionCount} × ${rec.suggestedBlockMinutes} মিনিট (${fmtTime(rec.recommendedDailyRecoveryMinutes, 'bn')}/দিন)`
              : `${rec.suggestedSessionCount} × ${rec.suggestedBlockMinutes} min blocks (${fmtTime(rec.recommendedDailyRecoveryMinutes, 'en')}/day)`,
          tone: 'info',
        },
        ...(priorityName
          ? [
              {
                label: replyLang === 'bn' ? 'প্রথমে শুরু করুন' : 'Start with',
                text: priorityName,
                tone: 'warn' as const,
              },
            ]
          : []),
      ],
    });
  }

  // 9. Exams & Streak Query
  if (/(exam|test|countdown|streak|xp|rank|পরীক্ষা|স্ট্রিক|র‍্যাংক|porikkha)/i.test(q)) {
    const upcoming = state.exams
      .map((e) => ({ ...e, daysLeft: diffDaysYmd(e.date, todayYmd) }))
      .filter((e) => e.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const bullets: CoachQaBullet[] = [
      {
        label: replyLang === 'bn' ? 'স্ট্রিক ও XP' : 'Streak & XP',
        text:
          replyLang === 'bn'
            ? `${gamification.streakDays} দিন স্ট্রিক · ${gamification.xp.toLocaleString()} XP`
            : `${gamification.streakDays}-day streak · ${gamification.xp.toLocaleString()} XP`,
        tone: gamification.streakDays > 0 ? 'good' : 'neutral',
      },
      ...(upcoming.length > 0
        ? upcoming.slice(0, 3).map((e) => ({
            label: e.name,
            text:
              e.daysLeft === 0
                ? replyLang === 'bn'
                  ? 'আজ পরীক্ষা!'
                  : 'Exam today!'
                : replyLang === 'bn'
                  ? `${e.daysLeft} দিন বাকি (${formatShortDate(e.date, 'bn', true)})`
                  : `${e.daysLeft} day(s) left (${formatShortDate(e.date, 'en', true)})`,
            tone: (e.daysLeft <= 7 ? 'warn' : 'info') as 'warn' | 'info',
          }))
        : [
            {
              label: replyLang === 'bn' ? 'পরীক্ষা' : 'Exams',
              text:
                replyLang === 'bn'
                  ? 'কোনো আসন্ন পরীক্ষা সেট করা নেই।'
                  : 'No upcoming exams added yet.',
              tone: 'neutral' as const,
            },
          ]),
    ];

    return buildStructuredResponse({
      replyLang,
      summary:
        upcoming.length > 0
          ? replyLang === 'bn'
            ? `সবচেয়ে কাছের পরীক্ষা: ${upcoming[0].name} (${upcoming[0].daysLeft === 0 ? 'আজ' : `${upcoming[0].daysLeft} দিন বাকি`})।`
            : `Next exam: ${upcoming[0].name} (${upcoming[0].daysLeft === 0 ? 'Today' : `${upcoming[0].daysLeft}d left`}).`
          : replyLang === 'bn'
            ? `বর্তমান স্টাডি স্ট্রিক ${gamification.streakDays} দিন।`
            : `Current study streak: ${gamification.streakDays} day(s).`,
      bullets,
    });
  }

  // 10. Progress / Aims Query
  if (/(progress|aim|target|goal|অগ্রগতি|লক্ষ্য|টার্গেট)/i.test(q) && !explicitTimeframe) {
    const analysis7 = analyzeCoachWindow(state, default7dTimeframe, todayYmd);
    const rows7 = computeAimVsActualRowsForRange(state, '7d', todayYmd, todayYmd);
    const totalAim = rows7.reduce((sum, r) => sum + r.aimMinutes, 0);
    const totalAct = rows7.reduce((sum, r) => sum + r.actualMinutes, 0);
    const bullets: CoachQaBullet[] = [
      buildGoalProgressBullet(analysis7, replyLang),
      {
        label: replyLang === 'bn' ? 'দৈনিক গড় ও সক্রিয়তা' : 'Daily pace',
        text:
          replyLang === 'bn'
            ? `${fmtTime(coach.sevenDayAvgMinutes, 'bn')}/দিন (৭ দিনে) · সক্রিয় দিনে ${fmtTime(coach.activeDayAvgMinutes, 'bn')}/দিন`
            : `${fmtTime(coach.sevenDayAvgMinutes, 'en')}/day (7d) · ${fmtTime(coach.activeDayAvgMinutes, 'en')}/active day`,
        tone: 'info',
      },
      {
        label: replyLang === 'bn' ? 'বিষয়-লক্ষ্য (Aim)' : 'Subject aims',
        text:
          replyLang === 'bn'
            ? `${coach.subjectAimsCompleted}/${coach.subjectAimsTotal}টি পূর্ণ (${fmtTime(totalAct, 'bn')} / ${fmtTime(totalAim, 'bn')})`
            : `${coach.subjectAimsCompleted}/${coach.subjectAimsTotal} completed (${fmtTime(totalAct, 'en')} vs ${fmtTime(totalAim, 'en')} aimed)`,
        tone: coach.subjectAimsCompleted >= coach.subjectAimsTotal && coach.subjectAimsTotal > 0 ? 'good' : 'neutral',
      },
    ];
    const shareBullet = buildSubjectBreakdownBullet(analysis7, replyLang, outLang);
    if (shareBullet) bullets.push(shareBullet);
    const whyBullet = buildWhyAttentionBullet(analysis7, replyLang, outLang);
    if (whyBullet) bullets.push(whyBullet);

    const prioritySubj =
      analysis7.weakestByConfidence[0]?.subject ??
      analysis7.globalNeverLogged[0] ??
      analysis7.globalOverdue3Plus[0]?.subject;

    return buildStructuredResponse({
      replyLang,
      timeframeLabel: replyLang === 'bn' ? 'গত ৭ দিন' : 'Last 7 Days',
      suggestedSubject: prioritySubj,
      suggestedMinutes: 45,
      summary:
        replyLang === 'bn'
          ? `গত ৭ দিনে লগ হয়েছে ${formatHours(analysis7.totalMinutes, 1)} ঘণ্টা${analysis7.targetMinutes > 0 ? ` (${formatHours(analysis7.targetMinutes, 1)} ঘণ্টার লক্ষ্যে ${analysis7.progressPct}%)` : ''}।`
          : `Logged ${formatHours(analysis7.totalMinutes, 1)} hrs in the last 7 days${analysis7.targetMinutes > 0 ? ` (${analysis7.progressPct}% of your ${formatHours(analysis7.targetMinutes, 1)} hr target · ${formatHours(analysis7.remainingMinutes, 1)} hrs remaining)` : ''}.`,
      bullets,
      nextStep: prioritySubj
        ? replyLang === 'bn'
          ? `পরবর্তী পদক্ষেপ: ${getSubjectLabel(prioritySubj, 'bn')}-এ ৪৫ মিনিটের ফোকাস সেশন করুন।`
          : `Next step: Focus on ${getSubjectLabel(prioritySubj, 'en')} for 45 mins to advance your target.`
        : undefined,
    });
  }

  // 11. Flexible Multi-Timeframe Summary / Hours / Overview (Today -> 5 Years / All Stored Data)
  const targetTf =
    explicitTimeframe ??
    (/(hour|time|how much|avg|average|summar|overview|report|কত|ঘণ্টা|ঘন্টা|সারাংশ|koto)/i.test(q)
      ? default7dTimeframe
      : defaultAllTimeframe);

  const analysis = analyzeCoachWindow(state, targetTf, todayYmd);
  const tfLabel = replyLang === 'bn' ? targetTf.labelBn : targetTf.labelEn;

  if (analysis.sessionCount === 0) {
    const bullets: CoachQaBullet[] = [buildGoalProgressBullet(analysis, replyLang)];
    const shareBullet = buildSubjectBreakdownBullet(analysis, replyLang, outLang);
    if (shareBullet) bullets.push(shareBullet);
    const whyBullet = buildWhyAttentionBullet(analysis, replyLang, outLang);
    if (whyBullet) bullets.push(whyBullet);
    return buildStructuredResponse({
      replyLang,
      timeframeLabel: tfLabel,
      suggestedSubject: analysis.unstudiedInWindow[0],
      suggestedMinutes: 45,
      summary:
        replyLang === 'bn'
          ? `${tfLabel} সময়ে আপনার কোনো স্টাডি সেশন সংরক্ষিত নেই (০ ঘণ্টা)।`
          : `No study sessions are recorded in ${tfLabel} (0.0 hrs logged).`,
      bullets,
      nextStep: analysis.unstudiedInWindow[0]
        ? replyLang === 'bn'
          ? `শুরু করতে ${getSubjectLabel(analysis.unstudiedInWindow[0], 'bn')}-এর একটি সেশন লগ করুন।`
          : `Log a session for ${getSubjectLabel(analysis.unstudiedInWindow[0], 'en')} to start building momentum in this window.`
        : undefined,
    });
  }

  const weakSub = analysis.weakestByConfidence[0];
  const strongSub = analysis.strongestByConfidence[0];
  const bullets: CoachQaBullet[] = [
    buildGoalProgressBullet(analysis, replyLang),
    {
      label: replyLang === 'bn' ? 'মোট সময় ও দৈনিক গড়' : 'Time & consistency',
      text:
        replyLang === 'bn'
          ? `${fmtTime(analysis.totalMinutes, 'bn')} (${analysis.sessionCount}টি সেশন, ${analysis.activeDaysCount} দিন সক্রিয়) · গড় ${fmtTime(analysis.calendarDailyAvgMinutes, 'bn')}/দিন (সক্রিয় দিনে ${fmtTime(analysis.activeDayAvgMinutes, 'bn')})`
          : `${fmtTime(analysis.totalMinutes, 'en')} across ${analysis.sessionCount} session(s) (${analysis.activeDaysCount} active day(s)) · ${fmtTime(analysis.calendarDailyAvgMinutes, 'en')}/day avg (${fmtTime(analysis.activeDayAvgMinutes, 'en')}/active day)`,
      tone: 'info',
    },
  ];

  const shareBullet = buildSubjectBreakdownBullet(analysis, replyLang, outLang);
  if (shareBullet) bullets.push(shareBullet);

  const whyBullet = buildWhyAttentionBullet(analysis, replyLang, outLang);
  if (whyBullet) bullets.push(whyBullet);

  if (strongSub && strongSub.subject !== weakSub?.subject) {
    bullets.push({
      label: replyLang === 'bn' ? 'সবচেয়ে শক্তিশালী' : 'Strongest momentum',
      text: `${getSubjectLabel(strongSub.subject, outLang)} (${strongSub.avgConfidence.toFixed(1)}/5 · ${fmtTime(strongSub.totalMinutes, replyLang)})`,
      tone: 'good',
    });
  }

  if (analysis.globalOverdue3Plus.length > 0 || analysis.globalDue2Days.length > 0) {
    const revParts = [
      ...analysis.globalOverdue3Plus.map(
        (i) => `${getSubjectLabel(i.subject, outLang)} (${i.daysSince}${replyLang === 'bn' ? ' দিন' : 'd'})`,
      ),
      ...analysis.globalDue2Days.map(
        (i) => `${getSubjectLabel(i.subject, outLang)} (${replyLang === 'bn' ? '২ দিন' : '2d'})`,
      ),
    ];
    bullets.push({
      label: replyLang === 'bn' ? 'রিভিশন প্রয়োজন' : 'Needs revision (gap)',
      text: revParts.join(', '),
      tone: 'warn',
    });
  }

  const focusSubject =
    analysis.globalOverdue3Plus[0]?.subject ??
    analysis.unstudiedInWindow[0] ??
    weakSub?.subject;

  return buildStructuredResponse({
    replyLang,
    timeframeLabel: tfLabel,
    suggestedSubject: focusSubject,
    suggestedMinutes: 45,
    summary:
      replyLang === 'bn'
        ? `${tfLabel} সারাংশ: ${formatHours(analysis.totalMinutes, 1)} ঘণ্টা পড়া হয়েছে${analysis.targetMinutes > 0 ? ` (${analysis.progressPct}% লক্ষ্য সম্পন্ন)` : ''} · স্ট্রিক ${gamification.streakDays} দিন।`
        : `${tfLabel} mentor summary: ${formatHours(analysis.totalMinutes, 1)} hrs completed${analysis.targetMinutes > 0 ? ` (${analysis.progressPct}% of ${formatHours(analysis.targetMinutes, 1)} hr target · ${formatHours(analysis.remainingMinutes, 1)} hrs left)` : ''} · ${gamification.streakDays}-day streak.`,
    bullets,
    nextStep: focusSubject
      ? replyLang === 'bn'
        ? `পরবর্তী পদক্ষেপ: ${getSubjectLabel(focusSubject, 'bn')}-এ ৪৫ মিনিটের ফোকাস সেশন দিন।`
        : `Next step: Prioritize ${getSubjectLabel(focusSubject, 'en')} for your next 45-min focused block.`
      : undefined,
  });
}

export function getSuggestedCoachQuestions(uiLang: Language): string[] {
  if (uiLang === 'bn') {
    return [
      'কোন বিষয়টি সবচেয়ে দুর্বল?',
      'কোন বিষয়গুলো রিভিশন করা দরকার?',
      'গত ৭ দিনে কী কী মিস করেছি?',
      'গত ৩০ দিনে কত সময় পড়েছি?',
      'গত ১ বছরের সব ডেটা বিশ্লেষণ করো',
      'এখন কী পড়া উচিত?',
    ];
  }
  return [
    'Which subject is weakest?',
    'Which subjects need revision?',
    'Summarize my last 7 days & what I missed',
    'How much did I study in the last 30 days?',
    'Analyze my last 1 year / all stored data',
    'What should I study next?',
  ];
}
