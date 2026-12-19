import type { Tournament } from '../../api/types';
import type { TournamentCategory } from './categories';
import { getTournamentStatus, todayIso, type TournamentStatus } from './tournamentStatus';

export interface TournamentFilterState {
  seasons: number[];
  categories: TournamentCategory[];
  gender: 'all' | 'M' | 'W';
  status: 'all' | TournamentStatus;
  search: string;
}

export function filterTournaments(
  tournaments: Tournament[],
  filters: TournamentFilterState,
  today: string = todayIso()
): Tournament[] {
  const query = filters.search.trim().toLowerCase();
  return tournaments.filter((t) => {
    if (filters.seasons.length && !filters.seasons.includes(t.season)) return false;
    if (filters.categories.length && !filters.categories.includes(t.category)) return false;
    if (filters.gender !== 'all' && t.gender !== filters.gender) return false;
    if (filters.status !== 'all' && getTournamentStatus(t, today) !== filters.status) return false;
    if (query && !t.title.toLowerCase().includes(query) && !t.countryName.toLowerCase().includes(query)) {
      return false;
    }
    return true;
  });
}
