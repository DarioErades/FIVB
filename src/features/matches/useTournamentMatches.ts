import { useQuery } from '@tanstack/react-query';
import { fetchTournamentMatches } from './matchAdapter';

export function useTournamentMatches(tournamentNo: string) {
  return useQuery({
    queryKey: ['tournamentMatches', tournamentNo],
    queryFn: () => fetchTournamentMatches(tournamentNo),
    enabled: Boolean(tournamentNo),
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60,
  });
}
