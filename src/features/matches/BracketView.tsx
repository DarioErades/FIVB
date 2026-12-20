import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Match, Team } from '../../api/types';
import { translateRoundName } from './roundNames';
import { groupRounds, resolveMatchSlots, describeSlot, type SlotSource } from './matchSlots';
import { classifyMainDrawSections } from './matchSections';
import { getFederationFlag } from '../../lib/countryFlags';
import { primarySurname } from '../../lib/playerNames';
import SeedTag from '../../components/ui/SeedTag';
import { formatMatchDay, formatMatchTime, isLiveMatch } from '../../lib/matchTime';
import LiveBadge from '../../components/ui/LiveBadge';

interface Props {
  matches: Match[];
  teamsByNo?: Map<string, Team>;
}

function SlotRow({
  slot,
  team,
  points,
  won,
}: {
  slot: SlotSource;
  team?: Team;
  points: number | null;
  won: boolean;
}) {
  const label = describeSlot(slot);
  const isTeam = slot.kind === 'team';
  const flag = team ? getFederationFlag(team.federationCode) : undefined;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 text-xs ${
        won ? 'bg-gradient-to-r from-fuchsia-500/[0.12] to-transparent' : ''
      }`}
    >
      <span
        className={`min-w-0 flex-1 truncate ${
          isTeam ? (won ? 'font-semibold text-white' : 'text-slate-300') : 'italic text-slate-500'
        }`}
      >
        {isTeam && team ? (
          <>
            {flag && <span className="mr-1">{flag}</span>}
            <Link to={`/players/${team.player1No}`} className="hover:text-fuchsia-300 hover:underline">
              {primarySurname(team.player1LastName, team.federationCode)}
            </Link>
            <span className="mx-1 text-slate-600">/</span>
            <Link to={`/players/${team.player2No}`} className="hover:text-fuchsia-300 hover:underline">
              {primarySurname(team.player2LastName, team.federationCode)}
            </Link>
            <SeedTag seed={team.seed} />
          </>
        ) : (
          label
        )}
      </span>
      <span className={`shrink-0 font-mono text-xs ${won ? 'font-bold text-fuchsia-300' : 'text-slate-600'}`}>
        {points ?? '–'}
      </span>
    </div>
  );
}

export default function BracketView({ matches, teamsByNo }: Props) {
  const [abierto, setAbierto] = useState<string | null>(null);

  const allGroups = groupRounds(matches);
  const sections = classifyMainDrawSections(allGroups);
  const knockoutRounds = allGroups.filter((g) => sections.get(g.code) === 'bracket');

  if (knockoutRounds.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        Este torneo no tiene fase eliminatoria.
      </div>
    );
  }

  const slots = resolveMatchSlots(matches);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-6">
        {knockoutRounds.map((round, roundIndex) => (
          <div key={round.code} className="relative flex w-64 shrink-0 flex-col">
            <h3 className="mb-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              {translateRoundName(round.name)}
            </h3>
            <div className="flex flex-1 flex-col justify-around gap-3">
              {round.matches.map((match) => {
                const slot = slots.get(match.no);
                const aWon = (match.matchPointsA ?? 0) > (match.matchPointsB ?? 0);
                const bWon = (match.matchPointsB ?? 0) > (match.matchPointsA ?? 0);
                const live = isLiveMatch(match);
                const tieneSets = match.sets.length > 0;
                const mostrarSets = live || abierto === match.no;

                return (
                  <div key={match.no} className="relative flex items-center">
                    {roundIndex > 0 && (
                      <span
                        className="pointer-events-none absolute -left-3 top-1/2 h-px w-3 bg-white/10"
                        aria-hidden="true"
                      />
                    )}
                    <div
                      className={`w-full overflow-hidden rounded-xl border shadow-lg shadow-black/30 ${
                        live ? 'border-red-400/50 bg-red-500/[0.07]' : 'border-white/[0.07] bg-white/[0.025]'
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.05] bg-white/[0.02] px-3 py-1">
                        <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-600">
                          #{match.noInTournament}
                          {live && <LiveBadge />}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500">
                            {formatMatchDay(match)} {formatMatchTime(match)}
                            {match.court ? ` · P${match.court}` : ''}
                          </span>
                          {tieneSets && !live && (
                            <button
                              type="button"
                              onClick={() => setAbierto(abierto === match.no ? null : match.no)}
                              aria-expanded={mostrarSets}
                              aria-label={mostrarSets ? 'Ocultar sets' : 'Ver sets'}
                              className="rounded px-1 text-[10px] font-medium text-slate-500 transition hover:bg-white/10 hover:text-fuchsia-300"
                            >
                              {mostrarSets ? '▲' : 'sets'}
                            </button>
                          )}
                        </div>
                      </div>
                      <SlotRow
                        slot={slot?.a ?? { kind: 'unknown' }}
                        team={teamsByNo?.get(match.noTeamA)}
                        points={match.matchPointsA}
                        won={aWon}
                      />
                      <div className="h-px bg-white/[0.05]" />
                      <SlotRow
                        slot={slot?.b ?? { kind: 'unknown' }}
                        team={teamsByNo?.get(match.noTeamB)}
                        points={match.matchPointsB}
                        won={bWon}
                      />
                      {mostrarSets && tieneSets && (
                        <div className="flex flex-wrap gap-1.5 border-t border-white/[0.05] bg-black/30 px-3 py-1.5">
                          {match.sets.map((s, i) => (
                            <span
                              key={i}
                              className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                            >
                              {s.a}–{s.b}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {roundIndex < knockoutRounds.length - 1 && (
                      <span
                        className="pointer-events-none absolute -right-3 top-1/2 h-px w-3 bg-white/10"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
