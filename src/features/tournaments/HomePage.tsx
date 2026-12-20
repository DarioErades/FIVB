import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTournaments } from './useTournaments';
import { filterTournaments, type TournamentFilterState } from './filterTournaments';
import { ALL_CATEGORIES, type TournamentCategory } from './categories';
import { getTournamentStatus, type TournamentStatus } from './tournamentStatus';
import { useFavoriteTournaments } from './useFavoriteTournaments';
import TournamentFilters from './TournamentFilters';
import TournamentTable from './TournamentTable';
import LiveMatches from './LiveMatches';
import PageHeader from '../../components/ui/PageHeader';
import StateMessage from '../../components/ui/StateMessage';
import Pagination from '../../components/ui/Pagination';
import { useTituloPagina } from '../../lib/useTituloPagina';
import type { Tournament } from '../../api/types';

const PAGE_SIZE = 30;
const CATEGORIAS_VALIDAS = new Set<string>(ALL_CATEGORIES);
const ESTADOS_VALIDOS = new Set<string>(['all', 'live', 'upcoming', 'finished', 'unknown']);

function liveSubRank(t: Tournament): number {
  if (t.countryName === 'Spain') return 0;
  if (t.category === 'Elite16') return 1;
  if (t.category === 'Challenge') return 2;
  if (t.category === 'Future') return 3;
  return 4;
}

function leerFiltrosDesdeUrl(params: URLSearchParams): {
  filtros: TournamentFilterState;
  soloFavoritos: boolean;
  pagina: number;
} {
  const temporadaRaw = Number(params.get('temporada'));
  const seasons = Number.isInteger(temporadaRaw) && temporadaRaw > 0 ? [temporadaRaw] : [];
  const categories = (params.get('cat') ?? '')
    .split(',')
    .filter((c): c is TournamentCategory => CATEGORIAS_VALIDAS.has(c));
  const generoRaw = params.get('genero');
  const gender: TournamentFilterState['gender'] = generoRaw === 'M' || generoRaw === 'W' ? generoRaw : 'all';
  const estadoRaw = params.get('estado') ?? 'all';
  const status: TournamentFilterState['status'] = ESTADOS_VALIDOS.has(estadoRaw)
    ? (estadoRaw as 'all' | TournamentStatus)
    : 'all';
  const search = params.get('q') ?? '';
  const soloFavoritos = params.get('fav') === '1';
  const paginaRaw = Number(params.get('pagina'));
  const pagina = Number.isInteger(paginaRaw) && paginaRaw >= 1 ? paginaRaw : 1;

  return {
    filtros: { seasons, categories, gender, status, search },
    soloFavoritos,
    pagina,
  };
}

function escribirFiltrosEnUrl(
  filtros: TournamentFilterState,
  soloFavoritos: boolean,
  pagina: number
): URLSearchParams {
  const siguiente = new URLSearchParams();
  if (filtros.search) siguiente.set('q', filtros.search);
  if (filtros.seasons[0] !== undefined) siguiente.set('temporada', String(filtros.seasons[0]));
  if (filtros.gender !== 'all') siguiente.set('genero', filtros.gender);
  if (filtros.status !== 'all') siguiente.set('estado', filtros.status);
  if (filtros.categories.length > 0) siguiente.set('cat', filtros.categories.join(','));
  if (soloFavoritos) siguiente.set('fav', '1');
  if (pagina > 1) siguiente.set('pagina', String(pagina));
  return siguiente;
}

export default function HomePage() {
  useTituloPagina('Torneos');

  const { data: tournaments, isLoading, isError, refetch } = useTournaments();
  const [searchParams, setSearchParams] = useSearchParams();
  const { favorites, isFavorite, toggleFavorite } = useFavoriteTournaments();

  const { filtros, soloFavoritos, pagina } = useMemo(() => leerFiltrosDesdeUrl(searchParams), [searchParams]);

  const seasons = useMemo(
    () => Array.from(new Set((tournaments ?? []).map((t) => t.season))).sort((a, b) => b - a),
    [tournaments]
  );

  const filtered = useMemo(() => {
    const base = filterTournaments(tournaments ?? [], filtros);
    const result = soloFavoritos ? base.filter((t) => isFavorite(t.no)) : base;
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
  }, [tournaments, filtros, soloFavoritos, isFavorite]);

  const liveCount = useMemo(
    () => (tournaments ?? []).filter((t) => getTournamentStatus(t) === 'live').length,
    [tournaments]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(pagina, pageCount);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hayFiltrosActivos =
    Boolean(filtros.search) ||
    filtros.seasons.length > 0 ||
    filtros.categories.length > 0 ||
    filtros.gender !== 'all' ||
    filtros.status !== 'all' ||
    soloFavoritos;

  const actualizarFiltros = (next: TournamentFilterState) => {
    setSearchParams(escribirFiltrosEnUrl(next, soloFavoritos, 1), { replace: true });
  };

  const cambiarSoloFavoritos = (activo: boolean) => {
    setSearchParams(escribirFiltrosEnUrl(filtros, activo, 1), { replace: true });
  };

  const limpiarFiltros = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const goToPage = (nextPage: number) => {
    setSearchParams(escribirFiltrosEnUrl(filtros, soloFavoritos, nextPage), { replace: true });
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
      <TournamentFilters
        seasons={seasons}
        value={filtros}
        onChange={actualizarFiltros}
        soloFavoritos={soloFavoritos}
        alCambiarSoloFavoritos={cambiarSoloFavoritos}
        cantidadFavoritos={favorites.size}
        hayFiltrosActivos={hayFiltrosActivos}
        alLimpiar={limpiarFiltros}
      />
      <TournamentTable tournaments={paged} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />
      <Pagination page={currentPage} pageCount={pageCount} onChange={goToPage} />
    </div>
  );
}
