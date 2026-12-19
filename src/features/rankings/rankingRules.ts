/**
 * FIVB's Beach Volleyball World Ranking counts a team's best 8 tournament
 * results from the trailing 365 days — not a career total. See
 * https://en.volleyballworld.com/beachvolleyball/world-ranking/ranking-explained
 */
export const WORLD_RANKING_WINDOW_DAYS = 365;
export const WORLD_RANKING_BEST_RESULTS = 8;

export function daysAgoIso(days: number, today: string): string {
  const date = new Date(`${today}T00:00:00`);
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}
