import { useMemo, useState } from 'react';
import { useTournaments } from './useTournaments';
import { filterTournaments, type TournamentFilterState } from './filterTournaments';
import { getTournamentStatus } from './tournamentStatus';
import { useFavoriteTournaments } from './useFavoriteTournaments';
import TournamentFilters from './TournamentFilters';
import TournamentTable from './TournamentTable';
import LiveMatches from './LiveMatches';
import PageHeader from '../../components/ui/PageHeader';
import StateMessage from '../../components/ui/StateMessage';
import Pagination from '../../components/ui/Pagination';
import type { Tournament } from '../../api/types';

// Rendering every match of tournaments at once (thousands of rows and
// images) is what made mobile scrolling stutter and images pop in mid-scroll
// — paging the list keeps the DOM small regardless of how many tournaments
// the season has.
const PAGE_SIZE = 30;

// Sub-order for tournaments currently in play: Spain first, then Elite16,
// Challenge and Future, with everything else falling back to date order.
function liveSubRank(t: Tournament): number {
  if (t.countryName === 'Spain') return 0;
  if (t.category === 'Elite16') return 1;
  if (t.category === 'Challenge') return 2;
  if (t.category === 'Future') return 3;
  return 4;
}

const EMPTY_FILTERS: TournamentFilterState = {
  seasons: [],
  categories: [],
  gender: 'all',
  status: 'all',
  search: '',
};

export default function HomePage() {
  const { data: tournaments, isLoading, isError, refetch } = useTournaments();
  const [filters, setFilters] = useState<TournamentFilterState>(EMPTY_FILTERS);
  const { isFavorite, toggleFavorite } = useFavoriteTournaments();

  const seasons = useMemo(
    () => Array.from(new Set((tournaments ?? []).map((t) => t.season))).sort((a, b) => b - a),
    [tournaments]
  );

  const filtered = useMemo(() => {
    const result = filterTournaments(tournaments ?? [], filters);
    // Tournaments currently being played always come first (ordered by
    // liveSubRank below), favourites come next, and everything else follows
    // in newest-to-oldest order.
    return [...result].sort((a, b) => {
      const aLive = getTournamentStatus(a) === 'live';
      const bLive = getTournamentStatus(b) === 'live';
      const liveDiff = Number(bLive) - Number(aLive);
      if (liveDiff !== 0) return liveDiff;
      if (aLive && bLive) {
        const rankDiff = liveSubRank(a) - liveSubRank(b);
        if (rankDiff !== 0) return rankDiff;
      }
      const favDiff = Number(isFavorite(b.no)) - Number(isFavorite(a.no));
      if (favDiff !== 0) return favDiff;
      return b.startDate.localeCompare(a.startDate);
    });
  }, [tournaments, filters, isFavorite]);

  const liveCount = useMemo(
    () => (tournaments ?? []).filter((t) => getTournamentStatus(t) === 'live').length,
    [tournaments]
  );

  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Jump back to page 1 whenever the filters change the result set, so the
  // user never lands on a now out-of-range page.
  const handleFiltersChange = (next: TournamentFilterState) => {
    setFilters(next);
    setPage(1);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading) return <StateMessage variant="loading">Cargando torneos...</StateMessage>;
  if (isError) {
    return (
      <StateMessage variant="error" onRetry={() => refetch()}>
        No se pudieron cargar los torneos.
      </StateMessage>
    );
  }

  return (
    <div>
      <PageHeader
        title="Torneos"
        subtitle={`${filtered.length.toLocaleString('es-ES')} torneos${
          liveCount > 0 ? ` · ${liveCount} en juego ahora mismo` : ''
        }`}
      />
      <LiveMatches tournaments={tournaments ?? []} />
      <TournamentFilters seasons={seasons} value={filters} onChange={handleFiltersChange} />
      <TournamentTable tournaments={paged} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />
      <Pagination page={currentPage} pageCount={pageCount} onChange={goToPage} />
    </div>
  );
}
