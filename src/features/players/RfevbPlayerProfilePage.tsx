import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchRfevbTournamentsLastYear, todayIsoDate } from './rfevbAdapter';
import StateMessage from '../../components/ui/StateMessage';

function rankClasses(rank: number | null): string {
  if (rank === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950';
  if (rank === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900';
  if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950';
  if (rank === null) return 'bg-white/[0.04] text-slate-600 ring-1 ring-white/10';
  return 'bg-white/[0.06] text-slate-300 ring-1 ring-white/10';
}

export default function RfevbPlayerProfilePage() {
  const { idPersona = '' } = useParams();
  const [searchParams] = useSearchParams();
  const firstName = searchParams.get('firstName') ?? '';
  const lastName = searchParams.get('lastName') ?? '';
  const points = searchParams.get('points');
  const gender = searchParams.get('gender');
  const fechaHasta = todayIsoDate();

  const {
    data: tournaments,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['rfevb-tournaments', idPersona, fechaHasta],
    queryFn: () => fetchRfevbTournamentsLastYear(idPersona, fechaHasta),
    enabled: Boolean(idPersona),
  });

  return (
    <div>
      <Link
        to="/players"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-300"
      >
        <span aria-hidden="true">←</span> Volver a jugadores
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.06] to-transparent p-6 shadow-2xl shadow-black/40">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/40 to-cyan-400/25 text-xl font-black text-white ring-1 ring-white/15">
          {`${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?'}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {firstName} {lastName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span className="rounded bg-white/[0.06] px-2 py-0.5 font-medium text-slate-300">🇪🇸 ESP</span>
            {gender === 'W' ? 'Femenino' : 'Masculino'}
            <span>· Sin ficha en la FIVB</span>
          </p>
        </div>
      </div>

      {points && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 shadow-lg shadow-black/20">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Puntos RNVP</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{Number(points).toLocaleString('es-ES')}</p>
          </div>
        </div>
      )}

      <h2 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
        Torneos nacionales (últimos 365 días)
        <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </h2>

      {isLoading && <StateMessage variant="loading">Cargando torneos...</StateMessage>}
      {isError && (
        <StateMessage variant="error" onRetry={() => refetch()}>
          No se pudo cargar el historial de torneos de la RFEVB.
        </StateMessage>
      )}
      {tournaments && tournaments.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          Sin torneos nacionales en los últimos 365 días.
        </div>
      )}

      {tournaments && tournaments.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
          {tournaments.map((entry, index) => (
            <li
              key={entry.id}
              className={`flex items-center gap-4 px-4 py-3 ${index > 0 ? 'border-t border-white/[0.05]' : ''}`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${rankClasses(entry.rank)}`}
              >
                {entry.rank !== null ? `${entry.rank}º` : '—'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-200">{entry.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {new Date(entry.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                  {entry.locality && ` · ${entry.locality}`}
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
                {entry.points}
                <span className="ml-1 text-xs font-normal text-slate-600">pts</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
