import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Match, Team } from '../../api/types';
import { translateRoundName } from './roundNames';
import { computePoolStandings } from './poolStandings';
import { resolveMatchSlots, byeResult } from './matchSlots';
import TeamSlot from './TeamSlot';
import PossibleRivals from './PossibleRivals';
import { formatMatchTime, formatMatchDay, isLiveMatch } from '../../lib/matchTime';
import LiveBadge from '../../components/ui/LiveBadge';
import { primarySurname } from '../../lib/playerNames';

interface Props {
  pools: Array<{ code: string; name: string; matches: Match[] }>;
  teamsByNo?: Map<string, Team>;
}

function StandingsTable({
  matches,
  teamsByNo,
}: {
  matches: Match[];
  teamsByNo?: Map<string, Team>;
}) {
  const standings = computePoolStandings(matches);
  if (standings.length === 0) return null;

  return (
    <div className="mb-3 overflow-x-auto rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
      <table className="w-full text-sm">
        <thead className="bg-white/[0.04] text-left text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-2 font-medium">#</th>
            <th className="px-4 py-2 font-medium">Equipo</th>
            <th className="px-4 py-2 text-center font-medium">PG-PP</th>
            <th className="px-4 py-2 text-center font-medium">Sets</th>
            <th className="px-4 py-2 text-center font-medium">Puntos</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {standings.map((s, i) => {
            const team = teamsByNo?.get(s.teamNo);
            return (
              <tr key={s.teamNo} className={i < 2 ? 'bg-emerald-400/[0.04]' : ''}>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{i + 1}</td>
                <td className="px-4 py-2 whitespace-nowrap">
                  {team ? (
                    <span>
                      <Link to={`/players/${team.player1No}`} className="text-slate-200 hover:text-fuchsia-300">
                        <span className="hidden sm:inline">{team.player1Name}</span>
                        <span className="sm:hidden">{primarySurname(team.player1LastName, team.federationCode)}</span>
                      </Link>
                      <span className="mx-1 text-slate-600">/</span>
                      <Link to={`/players/${team.player2No}`} className="text-slate-200 hover:text-fuchsia-300">
                        <span className="hidden sm:inline">{team.player2Name}</span>
                        <span className="sm:hidden">{primarySurname(team.player2LastName, team.federationCode)}</span>
                      </Link>
                    </span>
                  ) : (
                    <span className="text-slate-300">{s.teamName}</span>
                  )}
                </td>
                <td className="px-4 py-2 text-center font-mono text-xs text-slate-400">
                  {s.wins}-{s.losses}
                </td>
                <td className="px-4 py-2 text-center font-mono text-xs text-slate-400">
                  {s.setsWon}:{s.setsLost}
                </td>
                <td className="px-4 py-2 text-center font-mono text-xs text-slate-400">
                  {s.pointsWon}:{s.pointsLost}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PoolSection({
  pool,
  teamsByNo,
}: {
  pool: { code: string; name: string; matches: Match[] };
  teamsByNo?: Map<string, Team>;
}) {
  const [standingsOpen, setStandingsOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const slots = resolveMatchSlots(pool.matches);

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
        {translateRoundName(pool.name)}
        <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </h3>

      <button
        type="button"
        onClick={() => setStandingsOpen((open) => !open)}
        aria-expanded={standingsOpen}
        className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-fuchsia-300"
      >
        <svg
          className={`h-3 w-3 shrink-0 transition-transform ${standingsOpen ? 'rotate-90' : ''}`}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M6 3l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Clasificación {translateRoundName(pool.name)}
      </button>

      {standingsOpen && <StandingsTable matches={pool.matches} teamsByNo={teamsByNo} />}

      <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
        {pool.matches.map((match, index) => {
          const slot = slots.get(match.no);
          const bye = byeResult(match);
          const matchPointsA = bye ? bye.matchPointsA : match.matchPointsA;
          const matchPointsB = bye ? bye.matchPointsB : match.matchPointsB;
          const sets = bye ? bye.sets : match.sets;
          const aWon = (matchPointsA ?? 0) > (matchPointsB ?? 0);
          const bWon = (matchPointsB ?? 0) > (matchPointsA ?? 0);
          const played = matchPointsA !== null && matchPointsB !== null;
          const isOpen = expanded === match.no;
          const live = isLiveMatch(match);
          const matchSlots = slots.get(match.no);

          return (
            <li
              key={match.no}
              className={`${index > 0 ? 'border-t border-white/[0.05]' : ''}${live ? ' bg-red-500/[0.07] ring-1 ring-inset ring-red-400/40' : ''}`}
            >
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : match.no)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/[0.04]"
              >
                <span
                  className="w-8 shrink-0 font-mono text-xs text-slate-600"
                  title={`Partido ${match.noInTournament}`}
                >
                  #{match.noInTournament}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2 sm:truncate">
                  <span className="min-w-0 truncate">
                    <TeamSlot
                      slot={slot?.a ?? { kind: 'unknown' }}
                      team={teamsByNo?.get(match.noTeamA)}
                      won={aWon}
                    />
                  </span>
                  <span className="text-xs text-slate-600">vs</span>
                  <span className="min-w-0 truncate">
                    <TeamSlot
                      slot={slot?.b ?? { kind: 'unknown' }}
                      team={teamsByNo?.get(match.noTeamB)}
                      won={bWon}
                    />
                  </span>
                </span>
                {live && <LiveBadge />}
                {played ? (
                  <span className="shrink-0 rounded-lg bg-white/[0.06] px-2.5 py-1 font-mono text-sm font-bold text-fuchsia-300 ring-1 ring-white/10">
                    {matchPointsA}<span className="text-slate-600">:</span>{matchPointsB}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-lg bg-white/[0.03] px-2.5 py-1 font-mono text-xs text-slate-600 ring-1 ring-white/[0.06]">
                    {formatMatchTime(match)}
                  </span>
                )}
              </button>
              {isOpen && (
                <div className="border-t border-white/[0.05] bg-black/30 px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {sets.length > 0 ? (
                      sets.map((set, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-slate-300"
                        >
                          {set.a}–{set.b}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-600">Sin detalle de sets</span>
                    )}
                    <span className="ml-auto text-xs text-slate-600">
                      {match.court && `Pista ${match.court} · `}
                      {formatMatchDay(match)} {formatMatchTime(match)}
                    </span>
                  </div>
                  {matchSlots && (
                    <div className="mt-2 space-y-1">
                      <PossibleRivals slot={matchSlots.a} matches={pool.matches} teamsByNo={teamsByNo} />
                      <PossibleRivals slot={matchSlots.b} matches={pool.matches} teamsByNo={teamsByNo} />
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function GroupStageView({ pools, teamsByNo }: Props) {
  if (pools.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        Este torneo no tiene fase de grupos.
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {pools.map((pool) => (
        <PoolSection key={pool.code} pool={pool} teamsByNo={teamsByNo} />
      ))}
    </div>
  );
}
