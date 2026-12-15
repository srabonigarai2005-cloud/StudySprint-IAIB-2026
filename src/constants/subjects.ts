import type { Language, StreamProfileId, StudyAppState } from '../types/study';

export interface SubjectDefinition {
  id: string;
  labels: Record<Language, string>;
  short: Record<Language, string>;
}

export const DEFAULT_SUBJECTS: SubjectDefinition[] = [
  {
    id: 'Mathematics',
    labels: { en: 'Mathematics', bn: 'গণিত', hi: 'गणित' },
    short: { en: 'Math', bn: 'গণিত', hi: 'गणित' },
  },
  {
    id: 'Science',
    labels: { en: 'Science', bn: 'বিজ্ঞান', hi: 'विज्ञान' },
    short: { en: 'Sci', bn: 'বিজ্ঞান', hi: 'विज्ञान' },
  },
  {
    id: 'Physics',
    labels: { en: 'Physics', bn: 'পদার্থবিজ্ঞান', hi: 'भौतिकी' },
    short: { en: 'Phy', bn: 'পদার্থ', hi: 'भौतिकी' },
  },
  {
    id: 'Chemistry',
    labels: { en: 'Chemistry', bn: 'রসায়ন', hi: 'रसायन' },
    short: { en: 'Chem', bn: 'রসায়ন', hi: 'रसायन' },
  },
  {
    id: 'Biology',
    labels: { en: 'Biology', bn: 'জীববিজ্ঞান', hi: 'जीवविज्ञान' },
    short: { en: 'Bio', bn: 'জীববি.', hi: 'जीव' },
  },
  {
    id: 'English',
    labels: { en: 'English', bn: 'ইংরেজি', hi: 'अंग्रेज़ी' },
    short: { en: 'Eng', bn: 'ইংরেজি', hi: 'अंग्रे.' },
  },
  {
    id: 'Bengali',
    labels: { en: 'Bengali', bn: 'বাংলা', hi: 'बांग्ला' },
    short: { en: 'Ben', bn: 'বাংলা', hi: 'बांग्ला' },
  },
  {
    id: 'Accountancy',
    labels: { en: 'Accountancy', bn: 'হিসাববিজ্ঞান', hi: 'लेखाशास्त्र' },
    short: { en: 'Acct', bn: 'হিসাব', hi: 'लेखा' },
  },
  {
    id: 'Economics',
    labels: { en: 'Economics', bn: 'অর্থনীতি', hi: 'अर्थशास्त्र' },
    short: { en: 'Econ', bn: 'অর্থ.', hi: 'अर्थ.' },
  },
  {
    id: 'History',
    labels: { en: 'History', bn: 'ইতিহাস', hi: 'इतिहास' },
    short: { en: 'Hist', bn: 'ইতিহাস', hi: 'इति.' },
  },
  {
    id: 'Geography',
    labels: { en: 'Geography', bn: 'ভূগোল', hi: 'भूगोल' },
    short: { en: 'Geo', bn: 'ভূগোল', hi: 'भूगोल' },
  },
  {
    id: 'Computer Science',
    labels: { en: 'Computer Science', bn: 'কম্পিউটার সায়েন্স', hi: 'कंप्यूटर साइंस' },
    short: { en: 'CS', bn: 'CS', hi: 'CS' },
  },
];

export const DEFAULT_SUBJECT_IDS: string[] = DEFAULT_SUBJECTS.map((s) => s.id);

export const STREAM_SUBJECTS: Record<Exclude<StreamProfileId, 'custom'>, string[]> = {
  pcmb: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Bengali', 'Computer Science'],
  pcm: ['Mathematics', 'Physics', 'Chemistry', 'English', 'Bengali', 'Computer Science'],
  commerce: ['Accountancy', 'Economics', 'Mathematics', 'English', 'Bengali', 'Computer Science'],
  humanities: ['History', 'Geography', 'Economics', 'English', 'Bengali'],
};

export function getDefaultHiddenForStream(stream: StreamProfileId): string[] {
  if (stream === 'custom') return [];
  const allowed = new Set(STREAM_SUBJECTS[stream].map((s) => s.toLowerCase()));
  return DEFAULT_SUBJECT_IDS.filter((id) => !allowed.has(id.toLowerCase()));
}

const SUBJECT_MAP = new Map<string, SubjectDefinition>(
  DEFAULT_SUBJECTS.map((item) => [item.id.toLowerCase(), item]),
);

export function getAllSubjects(customSubjects: string[], extraSubjects: string[] = []): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of [...DEFAULT_SUBJECT_IDS, ...customSubjects, ...extraSubjects]) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function getActiveSubjects(
  state: Pick<StudyAppState, 'hiddenSubjects' | 'customSubjects'>,
  extraSubjects: string[] = [],
): string[] {
  const hidden = new Set(state.hiddenSubjects.map((s) => s.trim().toLowerCase()));
  const visibleDefaults = DEFAULT_SUBJECT_IDS.filter((id) => !hidden.has(id.toLowerCase()));
  const visibleCustom = state.customSubjects.filter((name) => !hidden.has(name.trim().toLowerCase()));
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of [...visibleDefaults, ...visibleCustom, ...extraSubjects]) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function isSubjectVisible(
  subject: string,
  state: Pick<StudyAppState, 'hiddenSubjects'>,
): boolean {
  const key = subject.trim().toLowerCase();
  if (!key) return false;
  return !state.hiddenSubjects.some((h) => h.trim().toLowerCase() === key);
}

export function getSubjectLabel(subjectId: string, lang: Language): string {
  const found = SUBJECT_MAP.get(subjectId.trim().toLowerCase());
  return found ? found.labels[lang] : subjectId;
}

export function getSubjectShortLabel(subjectId: string, lang: Language): string {
  const found = SUBJECT_MAP.get(subjectId.trim().toLowerCase());
  if (found) return found.short[lang];
  const trimmed = subjectId.trim();
  return trimmed.length > 5 ? `${trimmed.slice(0, 4)}.` : trimmed;
}
