import { useState } from 'react';
import type { Match, Team } from '../../api/types';
import { translateRoundName } from './roundNames';
import { groupRounds, resolveMatchSlots, byeResult } from './matchSlots';
import TeamSlot from './TeamSlot';
import PossibleRivals from './PossibleRivals';
import { formatMatchTime, formatMatchDay, isLiveMatch } from '../../lib/matchTime';
import LiveBadge from '../../components/ui/LiveBadge';

interface Props {
  matches: Match[];
  teamsByNo?: Map<string, Team>;
}

export default function ResultsList({ matches, teamsByNo }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        Todavía no hay partidos disponibles.
      </div>
    );
  }

  const slots = resolveMatchSlots(matches);

  return (
    <div className="space-y-7">
      {groupRounds(matches).map((group) => (
        <section key={group.code}>
          <h3 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            {translateRoundName(group.name)}
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
          </h3>
          <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
            {group.matches.map((match, index) => {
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
                      {slot && (
                        <div className="mt-2 space-y-1">
                          <PossibleRivals slot={slot.a} matches={matches} teamsByNo={teamsByNo} />
                          <PossibleRivals slot={slot.b} matches={matches} teamsByNo={teamsByNo} />
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
