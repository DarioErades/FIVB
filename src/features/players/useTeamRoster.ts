import { useQuery } from '@tanstack/react-query';
import { loadCachedIndex } from '../../api/localIndex';
import { fetchAllTeamRosterEntries } from './careerAdapter';

const ROSTER_INDEX_VERSION = 2;

/** The full team roster (~20MB) downloaded once per browser and cached in IndexedDB. */
export function useTeamRoster() {
  return useQuery({
    queryKey: ['teamRoster'],
    queryFn: () =>
      loadCachedIndex({
        dbName: 'fivb-explorer',
        storeName: 'teamRoster',
        version: ROSTER_INDEX_VERSION,
        fetchAll: fetchAllTeamRosterEntries,
      }),
    staleTime: Infinity,
  });
}
