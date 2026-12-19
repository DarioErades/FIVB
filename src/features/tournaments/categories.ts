export type TournamentCategory =
  | 'Elite16'
  | 'Challenge'
  | 'Future'
  | 'NationalTour'
  | 'CEV'
  | 'Snow'
  | 'Other';

export const ALL_CATEGORIES: TournamentCategory[] = [
  'Elite16',
  'Challenge',
  'Future',
  'NationalTour',
  'CEV',
  'Snow',
  'Other',
];

/**
 * VIS exposes a numeric tournament `Type`. These codes were confirmed against
 * live data and are far more reliable than reading the title.
 */
const TYPE_CODES: Record<string, TournamentCategory> = {
  '51': 'Elite16',
  '52': 'Challenge',
  '53': 'Future',
  '15': 'NationalTour',
};

/** Fallback for tournaments whose type code isn't one of the known ones. */
const TITLE_RULES: Array<[RegExp, TournamentCategory]> = [
  [/elite\s*16|BPT\s+Elite\b/i, 'Elite16'],
  [/challenge/i, 'Challenge'],
  [/futures?\b/i, 'Future'],
  [/\bCEV\b/i, 'CEV'],
  [/\bsnow\b/i, 'Snow'],
  [/national\s+(tour|championship)|beach\s+(volley(ball)?\s+)?(tour|series)\b/i, 'NationalTour'],
];

export function classifyTournament(title: string, type = ''): TournamentCategory {
  const byType = TYPE_CODES[type];
  if (byType) return byType;

  for (const [pattern, category] of TITLE_RULES) {
    if (pattern.test(title)) return category;
  }
  return 'Other';
}

export const CATEGORY_LABELS: Record<TournamentCategory, string> = {
  Elite16: 'Elite16',
  Challenge: 'Challenge',
  Future: 'Future',
  NationalTour: 'Tour Nacional',
  CEV: 'CEV',
  Snow: 'Nieve',
  Other: 'Otro',
};

export const CATEGORY_BADGE_CLASSES: Record<TournamentCategory, string> = {
  Elite16: 'bg-amber-400/15 text-amber-300 ring-amber-400/30',
  Challenge: 'bg-sky-400/15 text-sky-300 ring-sky-400/30',
  Future: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30',
  NationalTour: 'bg-rose-400/15 text-rose-300 ring-rose-400/30',
  CEV: 'bg-violet-400/15 text-violet-300 ring-violet-400/30',
  Snow: 'bg-cyan-400/15 text-cyan-300 ring-cyan-400/30',
  Other: 'bg-slate-400/15 text-slate-300 ring-slate-400/25',
};
