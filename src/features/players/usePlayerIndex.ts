import { useQuery } from '@tanstack/react-query';
import { loadCachedIndex } from '../../api/localIndex';
import { fetchAllPlayerSummaries } from './playerAdapter';

const PLAYER_INDEX_VERSION = 1;

export function usePlayerIndex() {
  return useQuery({
    queryKey: ['playerIndex'],
    queryFn: () =>
      loadCachedIndex({
        dbName: 'fivb-explorer',
        storeName: 'playerIndex',
        version: PLAYER_INDEX_VERSION,
        fetchAll: fetchAllPlayerSummaries,
      }),
    staleTime: Infinity,
  });
}
