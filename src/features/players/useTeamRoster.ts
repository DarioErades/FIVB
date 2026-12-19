import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { limpiarIndiceCache, loadCachedIndex } from '../../api/localIndex';
import { fetchAllTeamRosterEntries, type TeamRosterEntry } from './careerAdapter';

const DB_NAME = 'fivb-explorer';
const STORE_NAME = 'teamRoster';
const ROSTER_INDEX_VERSION = 2;
const TTL_MS = 1000 * 60 * 60 * 24;

export function useTeamRoster() {
  const queryClient = useQueryClient();

  const consulta = useQuery({
    queryKey: ['teamRoster'],
    queryFn: () =>
      loadCachedIndex<TeamRosterEntry>({
        dbName: DB_NAME,
        storeName: STORE_NAME,
        version: ROSTER_INDEX_VERSION,
        fetchAll: fetchAllTeamRosterEntries,
        ttlMs: TTL_MS,
        alRefrescar: (items) => {
          queryClient.setQueryData(['teamRoster'], items);
        },
      }),
    staleTime: 1000 * 60 * 60,
  });

  const recargarRoster = useCallback(async () => {
    await limpiarIndiceCache(DB_NAME, STORE_NAME);
    await queryClient.invalidateQueries({ queryKey: ['teamRoster'] });
  }, [queryClient]);

  return { ...consulta, recargarRoster };
}
