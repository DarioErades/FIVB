import { useQueries } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import type { Tournament } from '../../api/types';
import { fetchTournamentMatches } from '../matches/matchAdapter';
import { formatMatchTime, isLiveMatch } from '../../lib/matchTime';
import LiveBadge from '../../components/ui/LiveBadge';
import { getTournamentStatus } from './tournamentStatus';

/** Partidos en juego ahora mismo en los torneos activos; no pinta nada si no hay ninguno. */
export default function LiveMatches({ tournaments }: { tournaments: Tournament[] }) {
  const active = tournaments.filter((t) => getTournamentStatus(t) === 'live');
  const results = useQueries({
    queries: active.map((t) => ({
      queryKey: ['tournamentMatches', t.no],
      queryFn: () => fetchTournamentMatches(t.no),
      staleTime: 1000 * 60,
      refetchInterval: 1000 * 60,
    })),
  });

  const live = active.flatMap((t, i) =>
    (results[i].data ?? []).filter((m) => isLiveMatch(m)).map((match) => ({ t, match }))
  );
  if (live.length === 0) return null;

  return (
    <section className="mb-6" aria-label="Partidos en directo">
      <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-red-300">
        <LiveBadge /> {live.length} {live.length === 1 ? 'partido' : 'partidos'}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {live.map(({ t, match }) => (
          <li key={match.no}>
            <Link
              to={`/tournament/${t.no}`}
              className="flex flex-col gap-1 rounded-xl border border-red-400/40 bg-red-500/[0.07] px-4 py-3 text-sm transition hover:bg-red-500/[0.12]"
            >
              <span className="truncate text-[11px] text-slate-500">
                {t.title} · {match.court && `Pista ${match.court} · `}
                {formatMatchTime(match)}
              </span>
              <span className="truncate text-slate-200">
                {match.teamAName} <span className="text-slate-600">vs</span> {match.teamBName}
              </span>
              {match.sets.length > 0 && (
                <span className="font-mono text-xs text-fuchsia-300">
                  {match.sets.map((s) => `${s.a}-${s.b}`).join(' · ')}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
