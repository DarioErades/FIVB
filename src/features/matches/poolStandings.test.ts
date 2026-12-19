import { test, expect } from 'vitest';
import { computePoolStandings } from './poolStandings';
import type { Match } from '../../api/types';

function played(noTeamA: string, teamAName: string, noTeamB: string, teamBName: string, sets: [number, number][]): Match {
  const setsWon = { a: 0, b: 0 };
  for (const [a, b] of sets) {
    if (a > b) setsWon.a += 1;
    else setsWon.b += 1;
  }
  return {
    no: `${noTeamA}-${noTeamB}`, noInTournament: 1, roundName: 'Pool A', roundCode: 'PA', roundPhase: 4,
    noTeamA, noTeamB, court: '1', localDate: '', localTime: '',
    teamAName, teamBName, matchPointsA: setsWon.a, matchPointsB: setsWon.b,
    sets: sets.map(([a, b]) => ({ a, b })),
  };
}

test('ranks by matches won, then set ratio, then point ratio', () => {
  const matches: Match[] = [
    played('t1', 'A', 't2', 'B', [[21, 15], [21, 18]]), // A beats B 2-0
    played('t1', 'A', 't3', 'C', [[19, 21], [15, 21]]), // C beats A 2-0
    played('t2', 'B', 't3', 'C', [[21, 10], [21, 12]]), // B beats C 2-0
  ];

  const standings = computePoolStandings(matches);

  // Each team has 1 win / 1 loss, so the ranking comes down to set/point ratio.
  expect(standings.map((s) => s.teamNo)).toEqual(['t2', 't1', 't3']);
  expect(standings[0].wins).toBe(1);
  expect(standings[0].losses).toBe(1);
});

test('ignores matches that have not been played yet', () => {
  const notPlayed: Match = {
    no: 'x', noInTournament: 2, roundName: 'Pool A', roundCode: 'PA', roundPhase: 4,
    noTeamA: 't1', noTeamB: 't2', court: '1', localDate: '', localTime: '',
    teamAName: 'A', teamBName: 'B', matchPointsA: null, matchPointsB: null, sets: [],
  };
  expect(computePoolStandings([notPlayed])).toEqual([]);
});

test('ignores bye placeholder matches instead of crediting a phantom win/loss', () => {
  const matches: Match[] = [
    played('t1', 'A', 't2', 'B', [[21, 15], [21, 18]]), // A beats B 2-0
    {
      no: 'bye', noInTournament: 3, roundName: 'Pool A', roundCode: 'PA', roundPhase: 3,
      noTeamA: 't1', noTeamB: '-1', court: '', localDate: '', localTime: '',
      teamAName: 'A', teamBName: '', matchPointsA: 0, matchPointsB: 0, sets: [],
    },
  ];

  const standings = computePoolStandings(matches);
  expect(standings.map((s) => s.teamNo)).toEqual(['t1', 't2']);
  expect(standings.find((s) => s.teamNo === 't1')?.wins).toBe(1);
  expect(standings.find((s) => s.teamNo === 't1')?.losses).toBe(0);
});
