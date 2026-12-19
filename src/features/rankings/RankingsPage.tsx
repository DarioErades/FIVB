import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTournaments } from '../tournaments/useTournaments';
import { useTeamRoster } from '../players/useTeamRoster';
import { usePlayerIndex } from '../players/usePlayerIndex';
import { buildPointsLeaderboard, type LeaderboardFilters, type LeaderboardMode } from './pointsLeaderboard';
import Select from '../../components/ui/Select';
import PageHeader from '../../components/ui/PageHeader';
import StateMessage from '../../components/ui/StateMessage';

function medalClasses(position: number): string {
  if (position === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-lg shadow-amber-500/30';
  if (position === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 shadow-lg shadow-slate-400/20';
  if (position === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950 shadow-lg shadow-orange-500/25';
  return 'bg-white/[0.06] text-slate-400 ring-1 ring-white/10';
}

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
  const tournamentsQuery = useTournaments();
  const rosterQuery = useTeamRoster();
  const playersQuery = usePlayerIndex();

  const [filters, setFilters] = useState<LeaderboardFilters>({ mode: 'global', season: null, gender: 'all' });

  const seasons = useMemo(
    () => Array.from(new Set((tournamentsQuery.data ?? []).map((t) => t.season)))
      .filter((s) => s > 0)
      .sort((a, b) => b - a),
    [tournamentsQuery.data]
  );

  const leaderboard = useMemo(() => {
    if (!tournamentsQuery.data || !rosterQuery.data || !playersQuery.data) return null;
    return buildPointsLeaderboard(rosterQuery.data, tournamentsQuery.data, playersQuery.data, filters);
  }, [tournamentsQuery.data, rosterQuery.data, playersQuery.data, filters]);

  const isLoading = tournamentsQuery.isLoading || rosterQuery.isLoading || playersQuery.isLoading;
  const isError = tournamentsQuery.isError || rosterQuery.isError || playersQuery.isError;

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
      <PageHeader
        eyebrow="Top de puntos"
        title="Clasificación"
        subtitle="Puntos ganados por cada jugador en sus torneos."
      />

      <div className="mb-4 max-w-md">
        <Select
          label="Tipo de clasificación"
          value={filters.mode}
          onChange={(v) => setFilters((f) => ({ ...f, mode: v as LeaderboardMode }))}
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

      <div className="mb-7 grid gap-3 sm:grid-cols-2 lg:max-w-lg">
        <Select
          label="Temporada"
          value={filters.mode === 'global' && filters.season !== null ? String(filters.season) : ''}
          onChange={(v) => setFilters((f) => ({ ...f, season: v ? Number(v) : null }))}
          options={[
            { value: '', label: 'Todas las temporadas' },
            ...seasons.map((s) => ({ value: String(s), label: String(s) })),
          ]}
          className={filters.mode !== 'global' ? 'pointer-events-none opacity-40' : ''}
        />
        <Select
          label="Género"
          value={filters.gender}
          onChange={(v) => setFilters((f) => ({ ...f, gender: v as LeaderboardFilters['gender'] }))}
          options={[
            { value: 'all', label: 'Todos los géneros' },
            { value: 'M', label: 'Masculino' },
            { value: 'W', label: 'Femenino' },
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
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${medalClasses(position)}`}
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
