import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePlayerIndex } from './usePlayerIndex';
import { useRfevbPlayerSearch } from './useRfevbPlayerSearch';
import { useJugadoresFavoritos } from './useJugadoresFavoritos';
import {
  buildFivbNameIndex,
  buscarJugadorFivbEnIndiceEspanol,
  construirIndiceEspanolesFivb,
} from './rfevbSearchAdapter';
import { normalizeName } from './rfevbAdapter';
import PageHeader from '../../components/ui/PageHeader';
import StateMessage from '../../components/ui/StateMessage';
import { getFederationFlag } from '../../lib/countryFlags';
import { useTituloPagina } from '../../lib/useTituloPagina';

function iniciales(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
}

function inicialesTexto(nombre: string): string {
  const partes = nombre.trim().split(/\s+/);
  return `${partes[0]?.charAt(0) ?? ''}${partes[partes.length - 1]?.charAt(0) ?? ''}`.toUpperCase() || '?';
}

export default function PlayersSearchPage() {
  useTituloPagina('Jugadores');

  const { data: players, isLoading, isError, isFetching, refetch, recargarIndice } = usePlayerIndex();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const { favoritos } = useJugadoresFavoritos();

  const actualizarQuery = (valor: string) => {
    const params = new URLSearchParams();
    if (valor) params.set('q', valor);
    setSearchParams(params, { replace: true });
  };

  const fivbNameIndex = useMemo(() => buildFivbNameIndex(players ?? []), [players]);
  const indiceEspanoles = useMemo(() => construirIndiceEspanolesFivb(players ?? []), [players]);

  const results = useMemo(() => {
    if (query.trim().length < 2) return [];
    const q = normalizeName(query.trim());
    return fivbNameIndex
      .filter(
        ({ normFirstName, normLastName, player }) =>
          normFirstName.includes(q) ||
          normLastName.includes(q) ||
          `${normFirstName} ${normLastName}`.includes(q) ||
          `${normLastName} ${normFirstName}`.includes(q) ||
          player.federationCode.toUpperCase().includes(q)
      )
      .map(({ player }) => player)
      .sort((a, b) => Number(b.federationCode === 'ESP') - Number(a.federationCode === 'ESP'))
      .slice(0, 60);
  }, [fivbNameIndex, query]);

  const rfevbSearch = useRfevbPlayerSearch(query);
  const rfevbOnlyResults = useMemo(() => {
    if (!players) return [];
    return rfevbSearch.results.filter((r) => buscarJugadorFivbEnIndiceEspanol(r, indiceEspanoles) === null);
  }, [players, indiceEspanoles, rfevbSearch.results]);

  if (isLoading) {
    return (
      <StateMessage variant="loading" hint="Se descarga una sola vez y luego queda guardado en tu navegador.">
        Cargando índice de jugadores...
      </StateMessage>
    );
  }
  if (isError) {
    return (
      <StateMessage variant="error" onRetry={() => refetch()}>
        No se pudo cargar el índice de jugadores.
      </StateMessage>
    );
  }

  const searching = query.trim().length >= 2;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Jugadores"
          subtitle={`${(players?.length ?? 0).toLocaleString('es-ES')} jugadores en la base de datos de la FIVB`}
        />
        <button
          type="button"
          onClick={() => void recargarIndice()}
          disabled={isFetching}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/[0.07] hover:text-slate-200 disabled:opacity-50"
        >
          {isFetching ? 'Actualizando...' : 'Actualizar índice'}
        </button>
      </div>

      <div className="relative mb-6 max-w-xl">
        <svg
          className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-500"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="6" />
          <path d="M13.5 13.5L17 17" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          placeholder="Buscar por nombre o federación..."
          value={query}
          onChange={(e) => actualizarQuery(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-4 text-slate-100 shadow-xl shadow-black/25 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-500/20"
          aria-label="Buscar jugadores"
        />
      </div>

      {!searching && favoritos.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-amber-300/80">
            Jugadores favoritos
            <span className="h-px flex-1 bg-gradient-to-r from-amber-400/20 to-transparent" />
          </h2>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {favoritos.map((fav) => (
              <li key={fav.no}>
                <Link
                  to={`/players/${fav.no}`}
                  className="group flex items-center gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:border-amber-400/40 hover:bg-amber-400/[0.08]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400/30 to-fuchsia-500/20 text-sm font-bold text-amber-100 ring-1 ring-amber-400/25">
                    {inicialesTexto(fav.nombre)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-100 group-hover:text-white">
                      {fav.nombre}
                    </span>
                    <span className="block text-xs text-slate-400">
                      {getFederationFlag(fav.federacion) && (
                        <span className="mr-1">{getFederationFlag(fav.federacion)}</span>
                      )}
                      {fav.federacion}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!searching && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          Escribe al menos 2 caracteres para buscar.
        </div>
      )}

      {searching && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          Sin resultados para «{query}».
        </div>
      )}

      {results.length > 0 && (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {results.map((p) => (
            <li key={p.no}>
              <Link
                to={`/players/${p.no}`}
                className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:border-fuchsia-400/30 hover:bg-white/[0.05]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500/30 to-cyan-400/20 text-sm font-bold text-slate-100 ring-1 ring-white/10">
                  {iniciales(p.firstName, p.lastName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-200 group-hover:text-white">
                    {p.firstName} {p.lastName}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {getFederationFlag(p.federationCode) && (
                      <span className="mr-1">{getFederationFlag(p.federationCode)}</span>
                    )}
                    {p.federationCode}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {searching && (rfevbSearch.isLoading || rfevbSearch.isError || rfevbOnlyResults.length > 0) && (
        <div className="mt-8">
          <h2 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            RFEVB · Ranking nacional (sin ficha FIVB)
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
          </h2>

          {rfevbSearch.isLoading && <StateMessage variant="loading">Buscando en la RFEVB...</StateMessage>}
          {rfevbSearch.isError && <StateMessage variant="error">No se pudo buscar en la RFEVB.</StateMessage>}

          {rfevbOnlyResults.length > 0 && (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {rfevbOnlyResults.map((r) => (
                <li key={r.idPersona}>
                  <Link
                    to={`/players/rfevb/${r.idPersona}?firstName=${encodeURIComponent(r.firstName)}&lastName=${encodeURIComponent(r.lastName)}&gender=${r.gender}&points=${r.points}`}
                    className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:border-fuchsia-400/30 hover:bg-white/[0.05]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500/30 to-cyan-400/20 text-sm font-bold text-slate-100 ring-1 ring-white/10">
                      {iniciales(r.firstName, r.lastName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-200 group-hover:text-white">
                        {r.firstName} {r.lastName}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {getFederationFlag('ESP')} ESP · {r.points.toLocaleString('es-ES')} pts RNVP
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
