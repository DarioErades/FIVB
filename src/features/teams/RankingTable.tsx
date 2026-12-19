import { Link } from 'react-router-dom';
import type { Team } from '../../api/types';
import { getFederationFlag } from '../../lib/countryFlags';

function medalClasses(rank: number): string {
  if (rank === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-lg shadow-amber-500/25';
  if (rank === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 shadow-lg shadow-slate-400/20';
  if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950 shadow-lg shadow-orange-500/25';
  return 'bg-white/[0.06] text-slate-400 ring-1 ring-white/10';
}

export default function RankingTable({ teams }: { teams: Team[] }) {
  const ranked = teams
    .filter((t): t is Team & { rank: number } => t.rank !== null)
    .sort((a, b) => a.rank - b.rank);

  if (ranked.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        Todavía no hay clasificación disponible.
      </div>
    );
  }

  return (
    <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
      {ranked.map((team, index) => (
        <li
          key={team.no}
          className={`flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.04] ${
            index > 0 ? 'border-t border-white/[0.05]' : ''
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${medalClasses(team.rank)}`}
          >
            {team.rank}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">
              <Link to={`/players/${team.player1No}`} className="font-medium text-slate-200 hover:text-fuchsia-300">
                {team.player1Name}
              </Link>
              <span className="mx-1.5 text-slate-600">/</span>
              <Link to={`/players/${team.player2No}`} className="font-medium text-slate-200 hover:text-fuchsia-300">
                {team.player2Name}
              </Link>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {getFederationFlag(team.federationCode) && (
                <span className="mr-1">{getFederationFlag(team.federationCode)}</span>
              )}
              {team.federationCode}
            </p>
          </div>
          <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
            {team.earnedPoints ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-600">pts</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
