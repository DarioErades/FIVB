import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchRfevbPlayers } from './rfevbSearchAdapter';
import { todayIsoDate } from './rfevbAdapter';

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function useRfevbPlayerSearch(query: string) {
  const debouncedQuery = useDebouncedValue(query.trim(), 350);
  const fechaHasta = todayIsoDate();
  const enabled = debouncedQuery.length >= 2;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['rfevb-search', debouncedQuery, fechaHasta],
    queryFn: () => searchRfevbPlayers(debouncedQuery, fechaHasta),
    enabled,
    staleTime: 1000 * 60 * 10,
  });

  return { results: data ?? [], isLoading: enabled && isLoading, isError: enabled && isError };
}
