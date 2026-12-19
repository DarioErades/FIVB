import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlayerIndex } from './usePlayerIndex';
import { useRfevbRankingList } from './useRfevbRankingList';
import {
  buscarJugadorFivbEnIndiceEspanol,
  construirIndiceEspanolesFivb,
  type IndiceEspanolesFivb,
  type RfevbSearchResult,
} from './rfevbSearchAdapter';
import { normalizeName } from './rfevbAdapter';
import PageHeader from '../../components/ui/PageHeader';
import Select from '../../components/ui/Select';
import StateMessage from '../../components/ui/StateMessage';
import { getFederationFlag } from '../../lib/countryFlags';

const PAGE_SIZE = 100;

const GENDER_OPTIONS = [
  { value: 'M', label: 'Masculino' },
  { value: 'W', label: 'Femenino' },
];

function medalClasses(position: number): string {
  if (position === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-lg shadow-amber-500/30';
  if (position === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 shadow-lg shadow-slate-400/20';
  if (position === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950 shadow-lg shadow-orange-500/25';
  return 'bg-white/[0.06] text-slate-400 ring-1 ring-white/10';
}

function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
}

function enlaceJugador(resultado: RfevbSearchResult, indiceEspanoles: IndiceEspanolesFivb): string {
  const coincidencia = buscarJugadorFivbEnIndiceEspanol(resultado, indiceEspanoles);
  if (coincidencia) return `/players/${coincidencia.no}`;
  return `/players/rfevb/${resultado.idPersona}?firstName=${encodeURIComponent(resultado.firstName)}&lastName=${encodeURIComponent(resultado.lastName)}&gender=${resultado.gender}&points=${resultado.points}`;
}

export default function RfevbRankingPage() {
  const [gender, setGender] = useState<'M' | 'W'>('M');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const rankingQuery = useRfevbRankingList(gender);
  const fivbPlayersQuery = usePlayerIndex();
  const indiceEspanoles = useMemo(
    () => construirIndiceEspanolesFivb(fivbPlayersQuery.data ?? []),
    [fivbPlayersQuery.data]
  );

  const listaConPosicion = useMemo(
    () => (rankingQuery.data ?? []).map((item, indice) => ({ ...item, posicion: indice + 1 })),
    [rankingQuery.data]
  );

  const filtered = useMemo(() => {
    const q = normalizeName(query.trim());
    if (!q) return listaConPosicion;
    return listaConPosicion.filter((r) => normalizeName(`${r.firstName} ${r.lastName}`).includes(q));
  }, [listaConPosicion, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="RNVP"
        eyebrow="RFEVB"
        subtitle="Ranking Nacional de Vóley Playa — clasificación oficial de la RFEVB"
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Select
          value={gender}
          onChange={(v) => {
            setGender(v as 'M' | 'W');
            setPage(1);
          }}
          options={GENDER_OPTIONS}
          label="Categoría"
          className="max-w-[180px]"
        />

        <div className="relative min-w-[240px] flex-1">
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
            placeholder="Buscar jugador..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-11 pr-4 text-slate-100 shadow-xl shadow-black/25 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-500/20"
            aria-label="Buscar jugador en el RNVP"
          />
        </div>
      </div>

      {rankingQuery.isLoading && (
        <StateMessage variant="loading" hint="Se descarga desde la RFEVB.">
          Cargando ranking nacional...
        </StateMessage>
      )}
      {rankingQuery.isError && (
        <StateMessage variant="error" onRetry={() => rankingQuery.refetch()}>
          No se pudo cargar el ranking de la RFEVB.
        </StateMessage>
      )}

      {rankingQuery.data && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          Sin resultados para «{query}».
        </div>
      )}

      {pageItems.length > 0 && (
        <>
          <p className="mb-3 text-xs text-slate-500">
            {filtered.length.toLocaleString('es-ES')} jugadores · página {currentPage} de {totalPages}
          </p>

          <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
            {pageItems.map((r, index) => (
                <li key={r.idPersona} className={`${index > 0 ? 'border-t border-white/[0.05]' : ''}`}>
                  <Link
                    to={enlaceJugador(r, indiceEspanoles)}
                    className="group flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.04]"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${medalClasses(r.posicion)}`}
                    >
                      {r.posicion}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500/30 to-cyan-400/20 text-xs font-bold text-slate-100 ring-1 ring-white/10">
                      {initials(r.firstName, r.lastName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-200 group-hover:text-white">
                        {r.firstName} {r.lastName}
                      </span>
                      <span className="block text-xs text-slate-500">{getFederationFlag('ESP')} ESP</span>
                    </span>
                    <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
                      {r.points.toLocaleString('es-ES')}
                      <span className="ml-1 text-xs font-normal text-slate-600">pts</span>
                    </span>
                  </Link>
                </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Anterior
              </button>
              <span className="px-2 text-sm text-slate-500">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
