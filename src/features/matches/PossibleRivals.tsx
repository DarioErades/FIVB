import { Link } from 'react-router-dom';
import type { Match, Team } from '../../api/types';
import type { SlotSource } from './matchSlots';
import { getFederationFlag } from '../../lib/countryFlags';

function TeamLabel({
  name,
  teamNo,
  teamsByNo,
}: {
  name: string;
  teamNo: string;
  teamsByNo?: Map<string, Team>;
}) {
  const team = teamsByNo?.get(teamNo);
  if (!team) return <span>{name || 'Por definir'}</span>;

  const flag = getFederationFlag(team.federationCode);
  return (
    <span>
      {flag && <span className="mr-1">{flag}</span>}
      <Link
        to={`/players/${team.player1No}`}
        className="hover:text-fuchsia-300 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {team.player1Name}
      </Link>
      <span className="mx-1 text-slate-600">/</span>
      <Link
        to={`/players/${team.player2No}`}
        className="hover:text-fuchsia-300 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {team.player2Name}
      </Link>
    </span>
  );
}

/** Shows the two candidate teams behind a "Ganador/Perdedor del partido N" slot. */
export default function PossibleRivals({
  slot,
  matches,
  teamsByNo,
}: {
  slot: SlotSource;
  matches: Match[];
  teamsByNo?: Map<string, Team>;
}) {
  if (slot.kind !== 'winner' && slot.kind !== 'loser') return null;

  const source = matches.find((m) => m.noInTournament === slot.matchNo);
  if (!source) return null;

  const label = slot.kind === 'winner' ? 'Posible ganador' : 'Posible perdedor';

  return (
    <div className="text-xs text-slate-500">
      {label} del partido {slot.matchNo}:{' '}
      <TeamLabel name={source.teamAName} teamNo={source.noTeamA} teamsByNo={teamsByNo} />
      <span className="mx-1 text-slate-600">o</span>
      <TeamLabel name={source.teamBName} teamNo={source.noTeamB} teamsByNo={teamsByNo} />
    </div>
  );
}
