import type { Tournament } from '../../api/types';

/**
 * Finds the opposite-gender edition of the same event (e.g. men's ↔ women's
 * draw), matched by title/season/start date since VIS has no explicit link
 * between them. Returns undefined when there's no title, no match, or more
 * than one candidate (ambiguous).
 */
export function findGenderCounterpart(
  tournament: Tournament,
  allTournaments: Tournament[]
): Tournament | undefined {
  if (!tournament.title) return undefined;

  const oppositeGender = tournament.gender === 'M' ? 'W' : 'M';
  const candidates = allTournaments.filter(
    (t) =>
      t.gender === oppositeGender &&
      t.title === tournament.title &&
      t.season === tournament.season &&
      t.startDate === tournament.startDate
  );

  return candidates.length === 1 ? candidates[0] : undefined;
}
