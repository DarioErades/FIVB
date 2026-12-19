import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'fivb-explorer:favorite-tournaments';

function readStoredFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function writeStoredFavorites(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Private browsing / storage disabled — favourites just won't persist.
  }
}

/**
 * Favourite tournaments, kept only in this browser (there are no user
 * accounts). Reading and writing go through localStorage directly so the
 * hook works the same in every component that uses it.
 */
export function useFavoriteTournaments() {
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(readStoredFavorites()));

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) setFavorites(new Set(readStoredFavorites()));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleFavorite = useCallback((tournamentNo: string) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (next.has(tournamentNo)) next.delete(tournamentNo);
      else next.add(tournamentNo);
      writeStoredFavorites([...next]);
      return next;
    });
  }, []);

  const isFavorite = useCallback((tournamentNo: string) => favorites.has(tournamentNo), [favorites]);

  return { favorites, isFavorite, toggleFavorite };
}
