import { useQuery } from '@tanstack/react-query';
import { fetchTournamentMatches } from './matchAdapter';

export function useTournamentMatches(tournamentNo: string, enDirecto = false) {
  return useQuery({
    queryKey: ['tournamentMatches', tournamentNo],
    queryFn: () => fetchTournamentMatches(tournamentNo),
    enabled: Boolean(tournamentNo),
    staleTime: enDirecto ? 1000 * 60 : 1000 * 60 * 30,
    refetchInterval: enDirecto ? 1000 * 60 : false,
  });
}
