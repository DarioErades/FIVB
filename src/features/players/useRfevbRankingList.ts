import { useQuery } from '@tanstack/react-query';
import { fetchFullRfevbRanking } from './rfevbSearchAdapter';
import { todayIsoDate } from './rfevbAdapter';

export function useRfevbRankingList(gender: 'M' | 'W', habilitado = true) {
  const fechaHasta = todayIsoDate();

  return useQuery({
    queryKey: ['rfevb-ranking-list', gender, fechaHasta],
    queryFn: () => fetchFullRfevbRanking(gender, fechaHasta),
    enabled: habilitado,
    staleTime: 1000 * 60 * 30,
  });
}
