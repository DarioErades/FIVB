import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { limpiarIndiceCache, loadCachedIndex } from '../../api/localIndex';
import { fetchAllPlayerSummaries } from './playerAdapter';
import type { PlayerSummary } from '../../api/types';

const DB_NAME = 'fivb-explorer';
const STORE_NAME = 'playerIndex';
const PLAYER_INDEX_VERSION = 1;
const TTL_MS = 1000 * 60 * 60 * 24;

export function usePlayerIndex() {
  const queryClient = useQueryClient();

  const consulta = useQuery({
    queryKey: ['playerIndex'],
    queryFn: () =>
      loadCachedIndex<PlayerSummary>({
        dbName: DB_NAME,
        storeName: STORE_NAME,
        version: PLAYER_INDEX_VERSION,
        fetchAll: fetchAllPlayerSummaries,
        ttlMs: TTL_MS,
        alRefrescar: (items) => {
          queryClient.setQueryData(['playerIndex'], items);
        },
      }),
    staleTime: 1000 * 60 * 60,
  });

  const recargarIndice = useCallback(async () => {
    await limpiarIndiceCache(DB_NAME, STORE_NAME);
    await queryClient.invalidateQueries({ queryKey: ['playerIndex'] });
  }, [queryClient]);

  return { ...consulta, recargarIndice };
}
