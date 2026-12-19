import { getPlayerCareerEntries } from './careerAdapter';
import { useTournaments } from '../tournaments/useTournaments';
import { useTeamRoster } from './useTeamRoster';

export function usePlayerCareer(playerNo: string) {
  const { data: tournaments, isLoading: tournamentsLoading, isError: tournamentsError } = useTournaments();
  const rosterQuery = useTeamRoster();

  const isLoading = tournamentsLoading || rosterQuery.isLoading;
  const isError = tournamentsError || rosterQuery.isError;

  const data =
    tournaments && rosterQuery.data
      ? getPlayerCareerEntries(playerNo, rosterQuery.data, tournaments)
      : undefined;

  return { data, isLoading, isError };
}
