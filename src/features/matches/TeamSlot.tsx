import { Link } from 'react-router-dom';
import type { Team } from '../../api/types';
import { describeSlot, type SlotSource } from './matchSlots';
import { getFederationFlag } from '../../lib/countryFlags';
import { primarySurname } from '../../lib/playerNames';
import SeedTag from '../../components/ui/SeedTag';

interface Props {
  slot: SlotSource;
  team?: Team;
  won?: boolean;
  align?: 'left' | 'right';
}

/**
 * Renders one side of a match: the two players as links when the team is known,
 * otherwise the derived placeholder ("Ganador del partido 25", "Sorteo", ...).
 */
export default function TeamSlot({ slot, team, won = false, align = 'left' }: Props) {
  if (slot.kind !== 'team') {
    return (
      <span className={`italic text-slate-500 ${align === 'right' ? 'text-right' : ''}`}>
        {describeSlot(slot)}
      </span>
    );
  }

  const nameClass = won ? 'font-semibold text-white' : 'text-slate-300';

  if (!team) {
    return <span className={nameClass}>{slot.name}</span>;
  }

  const flag = getFederationFlag(team.federationCode);

  return (
    <span className={nameClass}>
      {flag && <span className="mr-1">{flag}</span>}
      <Link
        to={`/players/${team.player1No}`}
        className="hover:text-fuchsia-300 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="hidden sm:inline">{team.player1Name}</span>
        <span className="sm:hidden">{primarySurname(team.player1LastName, team.federationCode)}</span>
      </Link>
      <span className="mx-1 text-slate-600">/</span>
      <Link
        to={`/players/${team.player2No}`}
        className="hover:text-fuchsia-300 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="hidden sm:inline">{team.player2Name}</span>
        <span className="sm:hidden">{primarySurname(team.player2LastName, team.federationCode)}</span>
      </Link>
      <SeedTag seed={team.seed} />
    </span>
  );
}
