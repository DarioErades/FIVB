import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTournaments } from '../tournaments/useTournaments';
import { useTeamRoster } from '../players/useTeamRoster';
import { usePlayerIndex } from '../players/usePlayerIndex';
import { buildPointsLeaderboard, type LeaderboardFilters, type LeaderboardMode } from './pointsLeaderboard';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import StateMessage from '../../components/ui/StateMessage';
import { getFederationFlag } from '../../lib/countryFlags';
import { clasesMedalla } from '../../lib/estilosPuesto';
import { useTituloPagina } from '../../lib/useTituloPagina';

const MODE_OPTIONS: { value: LeaderboardMode; label: string; hint: string; description: string }[] = [
  {
    value: 'global',
    label: 'Global',
    hint: 'histórico',
    description: 'Suma de todos los puntos ganados en cualquier torneo, de cualquier temporada.',
  },
  {
    value: 'ranking',
    label: 'Ranking',
    hint: '12 meses',
    description: 'Suma de puntos de los últimos 12 meses, como el ranking mundial.',
  },
  {
    value: 'entry',
    label: 'Entry',
    hint: '8 mejores',
    description: 'Suma de los 8 mejores resultados de cada jugador en los últimos 12 meses, como el World Ranking oficial de la FIVB.',
  },
];

export default function RankingsPage() {
  useTituloPagina('Clasificación FIVB');

  const tournamentsQuery = useTournaments();
  const rosterQuery = useTeamRoster();
  const playersQuery = usePlayerIndex();
  const [searchParams, setSearchParams] = useSearchParams();

  const modoRaw = searchParams.get('modo');
  const mode: LeaderboardMode = modoRaw === 'ranking' || modoRaw === 'entry' ? modoRaw : 'global';
  const temporadaRaw = Number(searchParams.get('temporada'));
  const season = Number.isInteger(temporadaRaw) && temporadaRaw > 0 ? temporadaRaw : null;
  const generoRaw = searchParams.get('genero');
  const gender: LeaderboardFilters['gender'] = generoRaw === 'M' || generoRaw === 'W' ? generoRaw : 'all';
  const federation = searchParams.get('pais') ?? '';
  const search = searchParams.get('q') ?? '';

  const filters: LeaderboardFilters = useMemo(
    () => ({ mode, season, gender, federation, search }),
    [mode, season, gender, federation, search]
  );

  const actualizar = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(searchParams);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (!valor) siguiente.delete(clave);
      else siguiente.set(clave, valor);
    }
    setSearchParams(siguiente, { replace: true });
  };

  const seasons = useMemo(
    () =>
      Array.from(new Set((tournamentsQuery.data ?? []).map((t) => t.season)))
        .filter((s) => s > 0)
        .sort((a, b) => b - a),
    [tournamentsQuery.data]
  );

  const federaciones = useMemo(() => {
    const codigos = Array.from(
      new Set((playersQuery.data ?? []).map((p) => p.federationCode).filter(Boolean))
    ).sort((a, b) => {
      if (a === 'ESP') return -1;
      if (b === 'ESP') return 1;
      return a.localeCompare(b);
    });
    return codigos;
  }, [playersQuery.data]);

  const leaderboard = useMemo(() => {
    if (!tournamentsQuery.data || !rosterQuery.data || !playersQuery.data) return null;
    return buildPointsLeaderboard(rosterQuery.data, tournamentsQuery.data, playersQuery.data, filters);
  }, [tournamentsQuery.data, rosterQuery.data, playersQuery.data, filters]);

  const isLoading = tournamentsQuery.isLoading || rosterQuery.isLoading || playersQuery.isLoading;
  const isError = tournamentsQuery.isError || rosterQuery.isError || playersQuery.isError;
  const actualizando = rosterQuery.isFetching || playersQuery.isFetching;

  if (isLoading) {
    return (
      <StateMessage variant="loading" hint="Se descargan una sola vez y luego quedan guardados en tu navegador.">
        Calculando la clasificación de puntos...
      </StateMessage>
    );
  }
  if (isError) {
    return (
      <StateMessage
        variant="error"
        onRetry={() => {
          tournamentsQuery.refetch();
          rosterQuery.refetch();
          playersQuery.refetch();
        }}
      >
        No se pudo calcular la clasificación.
      </StateMessage>
    );
  }

  const maxPoints = leaderboard?.[0]?.points ?? 0;
  const activeMode = MODE_OPTIONS.find((m) => m.value === filters.mode)!;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Top de puntos"
          title="Clasificación"
          subtitle="Puntos ganados por cada jugador en sus torneos."
        />
        <button
          type="button"
          onClick={() => {
            void rosterQuery.recargarRoster();
            void playersQuery.recargarIndice();
          }}
          disabled={actualizando}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/[0.07] hover:text-slate-200 disabled:opacity-50"
        >
          {actualizando ? 'Actualizando...' : 'Actualizar datos'}
        </button>
      </div>

      <div className="mb-4 max-w-md">
        <Select
          label="Tipo de clasificación"
          value={filters.mode}
          onChange={(v) => actualizar({ modo: v === 'global' ? null : v })}
          options={MODE_OPTIONS.map((m) => ({ value: m.value, label: m.label, hint: m.hint }))}
        />
      </div>

      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-xs text-amber-200/90">
        <svg className="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M8 7v4M8 5.2v.2" strokeLinecap="round" />
        </svg>
        <span>
          <strong className="font-semibold">Cálculo no oficial.</strong> La FIVB no publica el Entry Ranking ni el
          Ranking mundial por su API pública, así que esto es una aproximación calculada a partir de los resultados
          reales de cada torneo — no coincidirá exactamente con la clasificación oficial. {activeMode.description}
        </span>
      </div>

      <div className="mb-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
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
            value={search}
            onChange={(e) => actualizar({ q: e.target.value || null })}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-slate-100 shadow-lg shadow-black/20 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-500/20"
            aria-label="Buscar jugador en la clasificación"
          />
        </div>

        <Select
          label="Temporada"
          value={filters.mode === 'global' && filters.season !== null ? String(filters.season) : ''}
          onChange={(v) => actualizar({ temporada: v || null })}
          options={[
            { value: '', label: 'Todas las temporadas' },
            ...seasons.map((s) => ({ value: String(s), label: String(s) })),
          ]}
          className={filters.mode !== 'global' ? 'pointer-events-none opacity-40' : ''}
        />

        <Select
          label="Género"
          value={filters.gender}
          onChange={(v) => actualizar({ genero: v === 'all' ? null : v })}
          options={[
            { value: 'all', label: 'Todos los géneros' },
            { value: 'M', label: 'Masculino' },
            { value: 'W', label: 'Femenino' },
          ]}
        />

        <Select
          label="Federación"
          value={federation}
          onChange={(v) => actualizar({ pais: v || null })}
          options={[
            { value: '', label: 'Todas las federaciones' },
            ...federaciones.map((code) => ({
              value: code,
              label: `${getFederationFlag(code) ? `${getFederationFlag(code)} ` : ''}${code}`,
            })),
          ]}
        />
      </div>

      {leaderboard && leaderboard.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          No hay puntos registrados con estos filtros.
        </div>
      )}

      {leaderboard && leaderboard.length > 0 && (
        <ol className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
          {leaderboard.map((entry, index) => {
            const position = index + 1;
            const share = maxPoints > 0 ? (entry.points / maxPoints) * 100 : 0;
            const bandera = getFederationFlag(entry.federationCode);
            return (
              <li
                key={entry.playerNo}
                className={`relative flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.04] ${
                  index > 0 ? 'border-t border-white/[0.05]' : ''
                }`}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-fuchsia-500/[0.10] to-transparent"
                  style={{ width: `${share}%` }}
                  aria-hidden="true"
                />
                <span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${clasesMedalla(position)}`}
                >
                  {position}
                </span>
                <div className="relative min-w-0 flex-1">
                  <Link
                    to={`/players/${entry.playerNo}`}
                    className="block truncate font-medium text-slate-200 hover:text-fuchsia-300"
                  >
                    {entry.name}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {entry.federationCode && (
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-medium text-slate-400">
                        {bandera && <span className="mr-1">{bandera}</span>}
                        {entry.federationCode}
                      </span>
                    )}
                    <span>{entry.tournamentsPlayed} torneos</span>
                    {entry.bestRank !== null && (
                      <>
                        <span>·</span>
                        <span>Mejor: {entry.bestRank}º</span>
                      </>
                    )}
                  </p>
                </div>
                <span className="relative shrink-0 text-right">
                  <span className="block font-mono text-base font-bold text-fuchsia-300">
                    {entry.points.toLocaleString('es-ES')}
                  </span>
                  <span className="block text-[11px] text-slate-600">puntos</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
