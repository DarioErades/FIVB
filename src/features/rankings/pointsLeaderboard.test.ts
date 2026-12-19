import { test, expect } from 'vitest';
import { buildPointsLeaderboard } from './pointsLeaderboard';
import type { Tournament, PlayerSummary } from '../../api/types';
import type { TeamRosterEntry } from '../players/careerAdapter';

const TODAY = '2026-08-28';

function tournament(no: string, season: number, startDate: string, gender: 'M' | 'W' = 'M'): Tournament {
  return { no, code: no, title: `Torneo ${no}`, season, startDate, endDate: startDate, gender, countryName: 'X', category: 'Future' };
}

const tournaments: Tournament[] = [
  tournament('t1', 2026, '2026-08-01'), // within last 12 months
  tournament('t2', 2025, '2025-01-01'), // outside last 12 months
  tournament('t3', 2026, '2026-07-01', 'W'),
];

const players: PlayerSummary[] = [
  { no: 'p1', firstName: 'Ana', lastName: 'Uno', federationCode: 'ESP', gender: 'W' },
  { no: 'p2', firstName: 'Beto', lastName: 'Dos', federationCode: 'BRA', gender: 'M' },
  { no: 'p3', firstName: 'Caro', lastName: 'Tres', federationCode: 'USA', gender: 'W' },
];

const roster: TeamRosterEntry[] = [
  { noTournament: 't1', noPlayer1: 'p1', noPlayer2: 'p2', rank: 1, earnedPoints: 400 },
  { noTournament: 't2', noPlayer1: 'p1', noPlayer2: 'p2', rank: 5, earnedPoints: 200 },
  { noTournament: 't3', noPlayer1: 'p3', noPlayer2: 'p1', rank: 3, earnedPoints: 320 },
];

test('global mode sums every point ever earned, honouring the season filter', () => {
  const board = buildPointsLeaderboard(roster, tournaments, players, { mode: 'global', season: null, gender: 'all' }, 100, TODAY);
  expect(board.map((e) => [e.name, e.points])).toEqual([
    ['Ana Uno', 920],
    ['Beto Dos', 600],
    ['Caro Tres', 320],
  ]);

  const filtered = buildPointsLeaderboard(roster, tournaments, players, { mode: 'global', season: 2025, gender: 'all' }, 100, TODAY);
  expect(filtered.map((e) => [e.name, e.points])).toEqual([
    ['Ana Uno', 200],
    ['Beto Dos', 200],
  ]);
});

test('ranking mode only counts tournaments from the last 12 months and ignores the season filter', () => {
  const board = buildPointsLeaderboard(roster, tournaments, players, { mode: 'ranking', season: 2025, gender: 'all' }, 100, TODAY);
  // t2 (2025-01-01) is outside the 12-month window from 2026-08-28.
  expect(board.map((e) => [e.name, e.points])).toEqual([
    ['Ana Uno', 720],
    ['Beto Dos', 400],
    ['Caro Tres', 320],
  ]);
});

test('entry mode keeps only each player\'s best N results within the last 12 months', () => {
  const manyResults: TeamRosterEntry[] = Array.from({ length: 9 }, (_, i) => ({
    noTournament: 't1',
    noPlayer1: 'p1',
    noPlayer2: 'p2',
    rank: i + 1,
    earnedPoints: 100 - i * 10,
  }));
  const manyTournaments = Array.from({ length: 9 }, (_, i) => tournament(`t${i}`, 2026, '2026-08-01'));
  manyResults.forEach((r, i) => (r.noTournament = `t${i}`));

  const board = buildPointsLeaderboard(manyResults, manyTournaments, players, { mode: 'entry', season: null, gender: 'all' }, 100, TODAY);
  const ana = board.find((e) => e.playerNo === 'p1')!;

  // Points are 100,90,80,70,60,50,40,30,20 -> best 8 = everything but the
  // lowest (20) = 100+90+80+70+60+50+40+30 = 520.
  expect(ana.points).toBe(520);
  expect(ana.tournamentsPlayed).toBe(8);
});

test('filters by gender using the tournament gender', () => {
  const board = buildPointsLeaderboard(roster, tournaments, players, { mode: 'global', season: null, gender: 'W' }, 100, TODAY);
  expect(board.map((e) => [e.name, e.points])).toEqual([
    ['Ana Uno', 320],
    ['Caro Tres', 320],
  ]);
});

test('excludes players with no points and respects the limit', () => {
  const board = buildPointsLeaderboard(roster, tournaments, players, { mode: 'global', season: null, gender: 'all' }, 1, TODAY);
  expect(board).toHaveLength(1);
  expect(board[0].name).toBe('Ana Uno');
});
