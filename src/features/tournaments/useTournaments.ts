import { useQuery } from '@tanstack/react-query';
import { fetchAllTournaments } from './tournamentAdapter';

export function useTournaments() {
  return useQuery({
    queryKey: ['tournaments'],
    queryFn: fetchAllTournaments,
    staleTime: 1000 * 60 * 60,
  });
}
