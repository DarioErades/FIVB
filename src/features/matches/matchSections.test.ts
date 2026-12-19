import { test, expect } from 'vitest';
import { classifyMainDrawSections } from './matchSections';
import type { RoundGroup } from './matchSlots';
import type { Match } from '../../api/types';

function group(code: string, name: string, matchCount: number, isPool = false): RoundGroup {
  const matches: Match[] = Array.from({ length: matchCount }, (_, i) => ({
    no: `${code}-${i}`, noInTournament: i + 1, roundName: name, roundCode: code, roundPhase: 4,
    noTeamA: '', noTeamB: '', court: '', localDate: '', localTime: '',
    teamAName: '', teamBName: '', matchPointsA: null, matchPointsB: null, sets: [],
  }));
  return { code, name, isPool, matches };
}

test('recognises pools directly', () => {
  const groups = [group('PA', 'Pool A', 4, true)];
  expect(classifyMainDrawSections(groups).get('PA')).toBe('pools');
});

test('walks backwards from QF through rounds that keep doubling in size', () => {
  const groups = [
    group('R16', 'Round of 16', 8),
    group('QF', 'Quarterfinals', 4),
    group('SF', 'Semifinals', 2),
    group('F3', 'Final 3rd Place', 1),
    group('F1', 'Final 1st Place', 1),
  ];
  const sections = classifyMainDrawSections(groups);
  expect(sections.get('R16')).toBe('bracket');
  expect(sections.get('QF')).toBe('bracket');
  expect(sections.get('SF')).toBe('bracket');
  expect(sections.get('F3')).toBe('bracket');
  expect(sections.get('F1')).toBe('bracket');
});

test('a placement round that does not fit the doubling chain is a ranking round, regardless of its code', () => {
  const groups = [
    group('R16', 'Classification 25-32', 8), // same "R" style code, but breaks the chain
    group('QF', 'Quarterfinals', 4),
    group('SF', 'Semifinals', 2),
    group('F1', 'Final 1st Place', 1),
  ];
  const sections = classifyMainDrawSections(groups);
  // QF has 4 matches but the round before it (R16) has 8 -> exactly double -> still bracket.
  expect(sections.get('R16')).toBe('bracket');

  const groupsWithBrokenChain = [
    group('C2529', 'Classification 25-29', 3), // 3 matches: can't be exactly double of QF's 4
    group('QF', 'Quarterfinals', 4),
    group('SF', 'Semifinals', 2),
    group('F1', 'Final 1st Place', 1),
  ];
  expect(classifyMainDrawSections(groupsWithBrokenChain).get('C2529')).toBe('ranking');
});

test('a Round of 12 that does not double into Quarterfinals (byes from the pools) is still bracket', () => {
  // Verified on live data (BPT Futures Mount Maunganui): R12 and QF both have
  // 4 matches, since two QF slots come straight from the pools.
  const groups = [
    group('R12', 'Round of 12', 4),
    group('QF', 'Quarterfinals', 4),
    group('SF', 'Semifinals', 2),
    group('F3', 'Final 3rd Place', 1),
    group('F1', 'Final 1st Place', 1),
  ];
  const sections = classifyMainDrawSections(groups);
  expect(sections.get('R12')).toBe('bracket');
  expect(sections.get('QF')).toBe('bracket');
});

test('a classification round with a non-standard code stays a ranking round even next to a real bracket', () => {
  const groups = [
    group('R16', 'Round of 16', 8),
    group('QF', 'Quarterfinals', 4),
    group('SF', 'Semifinals', 2),
    group('F1', 'Final 1st Place', 1),
    group('C2529', 'Classification 25-29', 2),
  ];
  expect(classifyMainDrawSections(groups).get('C2529')).toBe('ranking');
});

test('falls back to treating every non-pool round as bracket when no QF/SF/F1/F3 anchor exists', () => {
  const groups = [group('PA', 'Pool A', 4, true), group('KOTC', 'King of the Court', 6)];
  const sections = classifyMainDrawSections(groups);
  expect(sections.get('PA')).toBe('pools');
  expect(sections.get('KOTC')).toBe('bracket');
});
