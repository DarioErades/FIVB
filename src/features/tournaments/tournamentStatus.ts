import type { Tournament } from '../../api/types';
import { hoyIso } from '../../lib/fechaLocal';

export type TournamentStatus = 'live' | 'upcoming' | 'finished' | 'unknown';

export const STATUS_LABELS: Record<TournamentStatus, string> = {
  live: 'En juego',
  upcoming: 'Próximo',
  finished: 'Finalizado',
  unknown: 'Sin fecha',
};

export function todayIso(): string {
  return hoyIso();
}

/** Dates are plain ISO days (YYYY-MM-DD), so lexicographic comparison is chronological. */
export function getTournamentStatus(tournament: Tournament, today: string = todayIso()): TournamentStatus {
  const { startDate, endDate } = tournament;
  if (!startDate) return 'unknown';

  const end = endDate || startDate;
  if (today < startDate) return 'upcoming';
  if (today > end) return 'finished';
  return 'live';
}
