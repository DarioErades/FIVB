import { test, expect } from 'vitest';
import { groupTeamsByEntry, groupTeamsByCountry } from './teamGrouping';
import type { Team, Match } from '../../api/types';

function team(overrides: Partial<Team>): Team {
  return {
    no: '1', noTournament: '8940', player1No: 'p1', player2No: 'p2',
    player1Name: 'A', player2Name: 'B', player1LastName: 'A', player2LastName: 'B', federationCode: 'AUS',
    rank: null, earnedPoints: null, entryType: '0', status: '0', positionInEntry: null, seed: null,
    ...overrides,
  };
}

function match(noTeamA: string, noTeamB: string, roundPhase: number): Match {
  return {
    no: `${noTeamA}-${noTeamB}`, noInTournament: 1, roundName: '', roundCode: '', roundPhase,
    noTeamA, noTeamB, court: '', localDate: '', localTime: '',
    teamAName: '', teamBName: '', matchPointsA: null, matchPointsB: null, sets: [],
  };
}

test('withdrawn entries (non-zero status) are grouped separately regardless of type', () => {
  const teams = [team({ no: 't1', status: '3' }), team({ no: 't2', status: '4' })];
  const grouped = groupTeamsByEntry(teams, []);
  expect(grouped.withdrawn.map((t) => t.no)).toEqual(['t1', 't2']);
  expect(grouped.mainDraw).toEqual([]);
});

test('reserve entries (type 4) are grouped separately from main draw/qualification', () => {
  const teams = [team({ no: 't1', entryType: '4' })];
  const grouped = groupTeamsByEntry(teams, []);
  expect(grouped.reserve.map((t) => t.no)).toEqual(['t1']);
});

test('teams that actually played main-draw or qualification matches are classified by that', () => {
  const teams = [team({ no: 't1' }), team({ no: 't2' })];
  const matches = [match('t1', 'x', 4), match('t2', 'y', 3)];
  const grouped = groupTeamsByEntry(teams, matches);
  expect(grouped.mainDraw.map((t) => t.no)).toEqual(['t1']);
  expect(grouped.qualification.map((t) => t.no)).toEqual(['t2']);
});

test('with no match data, a qualification wildcard falls back to qualification and everything else to main draw', () => {
  const teams = [team({ no: 't1', entryType: '0' }), team({ no: 't2', entryType: '6' })];
  const grouped = groupTeamsByEntry(teams, []);
  expect(grouped.mainDraw.map((t) => t.no)).toEqual(['t1']);
  expect(grouped.qualification.map((t) => t.no)).toEqual(['t2']);
});

test('groups are sorted by entry position', () => {
  const teams = [team({ no: 't1', positionInEntry: 5 }), team({ no: 't2', positionInEntry: 1 })];
  const grouped = groupTeamsByEntry(teams, []);
  expect(grouped.mainDraw.map((t) => t.no)).toEqual(['t2', 't1']);
});

test('groupTeamsByCountry buckets active teams by federation, excluding withdrawn', () => {
  const teams = [
    team({ no: 't1', federationCode: 'USA' }),
    team({ no: 't2', federationCode: 'AUS' }),
    team({ no: 't3', federationCode: 'AUS', status: '3' }),
  ];
  const byCountry = groupTeamsByCountry(teams);
  expect(byCountry.map((c) => c.federationCode)).toEqual(['AUS', 'USA']);
  expect(byCountry[0].teams.map((t) => t.no)).toEqual(['t2']);
});
