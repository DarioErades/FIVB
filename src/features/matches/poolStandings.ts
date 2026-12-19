import type { Match } from '../../api/types';
import { isByeMatch } from './matchSlots';

export interface PoolStanding {
  teamNo: string;
  teamName: string;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  pointsWon: number;
  pointsLost: number;
}

function ratio(won: number, lost: number): number {
  if (lost === 0) return won === 0 ? 0 : Infinity;
  return won / lost;
}

/**
 * Standard beach volleyball round-robin tiebreak: matches won, then set
 * ratio, then point ratio. Works the same whether the pool has 3 teams
 * ("modified pool play") or more (plain round-robin) — the group size
 * doesn't change how ties are broken.
 */
export function computePoolStandings(poolMatches: Match[]): PoolStanding[] {
  const table = new Map<string, PoolStanding>();

  function entry(teamNo: string, teamName: string): PoolStanding | null {
    if (!teamNo) return null;
    if (!table.has(teamNo)) {
      table.set(teamNo, { teamNo, teamName, wins: 0, losses: 0, setsWon: 0, setsLost: 0, pointsWon: 0, pointsLost: 0 });
    }
    return table.get(teamNo)!;
  }

  for (const match of poolMatches) {
    if (isByeMatch(match)) continue;
    if (match.matchPointsA === null || match.matchPointsB === null) continue;
    const a = entry(match.noTeamA, match.teamAName);
    const b = entry(match.noTeamB, match.teamBName);
    if (!a || !b) continue;

    if (match.matchPointsA > match.matchPointsB) {
      a.wins += 1;
      b.losses += 1;
    } else {
      b.wins += 1;
      a.losses += 1;
    }

    a.setsWon += match.matchPointsA;
    a.setsLost += match.matchPointsB;
    b.setsWon += match.matchPointsB;
    b.setsLost += match.matchPointsA;

    for (const set of match.sets) {
      a.pointsWon += set.a;
      a.pointsLost += set.b;
      b.pointsWon += set.b;
      b.pointsLost += set.a;
    }
  }

  return [...table.values()].sort((x, y) => {
    if (y.wins !== x.wins) return y.wins - x.wins;
    const setRatioDiff = ratio(y.setsWon, y.setsLost) - ratio(x.setsWon, x.setsLost);
    if (setRatioDiff !== 0) return setRatioDiff;
    return ratio(y.pointsWon, y.pointsLost) - ratio(x.pointsWon, x.pointsLost);
  });
}
