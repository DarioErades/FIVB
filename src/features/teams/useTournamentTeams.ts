import { useQuery } from '@tanstack/react-query';
import { fetchTournamentTeams } from './teamAdapter';

export function useTournamentTeams(tournamentNo: string) {
  return useQuery({
    queryKey: ['tournamentTeams', tournamentNo],
    queryFn: () => fetchTournamentTeams(tournamentNo),
    enabled: Boolean(tournamentNo),
    staleTime: 1000 * 60 * 5,
  });
}
