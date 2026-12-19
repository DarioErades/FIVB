import { useQuery } from '@tanstack/react-query';
import { findRfevbRanking, fetchRfevbTournamentsLastYear, todayIsoDate } from './rfevbAdapter';
import type { PlayerDetail } from '../../api/types';

export function useRfevbData(player: PlayerDetail | undefined) {
  const isSpanish = player?.federationCode === 'ESP';
  const fechaHasta = todayIsoDate();

  const rankingQuery = useQuery({
    queryKey: ['rfevb-ranking', player?.no, fechaHasta],
    queryFn: () => findRfevbRanking(player as PlayerDetail, fechaHasta),
    enabled: isSpanish,
    staleTime: 1000 * 60 * 60,
  });

  const idPersona = rankingQuery.data?.idPersona;

  const tournamentsQuery = useQuery({
    queryKey: ['rfevb-tournaments', idPersona, fechaHasta],
    queryFn: () => fetchRfevbTournamentsLastYear(idPersona as string, fechaHasta),
    enabled: isSpanish && Boolean(idPersona),
    staleTime: 1000 * 60 * 60,
  });

  return {
    isSpanish,
    ranking: rankingQuery.data ?? null,
    rankingLoading: rankingQuery.isLoading,
    rankingError: rankingQuery.isError,
    tournaments: tournamentsQuery.data,
    tournamentsLoading: tournamentsQuery.isLoading,
    tournamentsError: tournamentsQuery.isError,
  };
}
