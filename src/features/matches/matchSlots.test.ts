import { test, expect } from 'vitest';
import { resolveMatchSlots, describeSlot, groupRounds, isByeMatch, byeResult } from './matchSlots';
import type { Match } from '../../api/types';

function match(
  noInTournament: number,
  roundCode: string,
  roundName: string,
  teamAName = '',
  teamBName = ''
): Match {
  return {
    no: `m${noInTournament}`,
    noInTournament,
    roundName,
    roundCode,
    roundPhase: 4,
    noTeamA: teamAName ? `t${noInTournament}a` : '',
    noTeamB: teamBName ? `t${noInTournament}b` : '',
    court: '',
    localDate: '',
    localTime: '',
    teamAName,
    teamBName,
    matchPointsA: null,
    matchPointsB: null,
    sets: [],
  };
}

/** The live 16-team Future format observed on the FIVB API. */
function futureFormatMatches(): Match[] {
  return [
    match(1, 'PA', 'Pool A', 'Rossi/Caminati', 'Marini/Marchesan'),
    match(2, 'PA', 'Pool A', 'Hilbert/Weber', 'Korsakov/Dobcis'),
    match(9, 'PA', 'Pool A'),
    match(17, 'R12', 'Round of 12'),
    match(18, 'R12', 'Round of 12'),
    match(19, 'R12', 'Round of 12'),
    match(20, 'R12', 'Round of 12'),
    match(21, 'QF', 'Quarterfinals'),
    match(22, 'QF', 'Quarterfinals'),
    match(23, 'QF', 'Quarterfinals'),
    match(24, 'QF', 'Quarterfinals'),
    match(25, 'SF', 'Semifinals'),
    match(26, 'SF', 'Semifinals'),
    match(27, 'F3', 'Final 3rd Place'),
    match(28, 'F1', 'Final 1st Place'),
  ];
}

test('groups rounds in tournament order and flags pools', () => {
  const groups = groupRounds(futureFormatMatches());
  expect(groups.map((g) => g.code)).toEqual(['PA', 'R12', 'QF', 'SF', 'F3', 'F1']);
  expect(groups[0].isPool).toBe(true);
  expect(groups[1].isPool).toBe(false);
});

test('the final is played by the winners of the two semifinals', () => {
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m28')).toEqual({
    a: { kind: 'winner', matchNo: 25 },
    b: { kind: 'winner', matchNo: 26 },
  });
});

test('the third-place match is played by the semifinal losers', () => {
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m27')).toEqual({
    a: { kind: 'loser', matchNo: 25 },
    b: { kind: 'loser', matchNo: 26 },
  });
});

test('a round fed by exactly twice as many matches takes those winners', () => {
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m25')).toEqual({
    a: { kind: 'winner', matchNo: 21 },
    b: { kind: 'winner', matchNo: 22 },
  });
  expect(slots.get('m26')).toEqual({
    a: { kind: 'winner', matchNo: 23 },
    b: { kind: 'winner', matchNo: 24 },
  });
});

test('the first knockout round after the pools comes from the draw', () => {
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m17')).toEqual({ a: { kind: 'draw' }, b: { kind: 'draw' } });
});

test('an ambiguous feed is left undefined rather than guessed', () => {
  // Quarterfinals follow a Round of 12 with the same number of matches, so which
  // winner lands in which slot is not derivable.
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m21')).toEqual({ a: { kind: 'unknown' }, b: { kind: 'unknown' } });
});

test('known teams always win over any derivation', () => {
  const slots = resolveMatchSlots(futureFormatMatches());
  expect(slots.get('m1')).toEqual({
    a: { kind: 'team', name: 'Rossi/Caminati', teamNo: 't1a' },
    b: { kind: 'team', name: 'Marini/Marchesan', teamNo: 't1b' },
  });
});

test('a 4-match pool is a mini-bracket: winner match then loser match', () => {
  const pool = [
    match(7, 'PD', 'Pool D', 'Robinson/Reffel', 'Pelloia/Mancinelli'),
    match(8, 'PD', 'Pool D', 'Giulia/Carol', 'Svobodova/Ebertova'),
    match(15, 'PD', 'Pool D'),
    match(16, 'PD', 'Pool D'),
  ];
  const slots = resolveMatchSlots(pool);

  expect(slots.get('m15')).toEqual({
    a: { kind: 'winner', matchNo: 7 },
    b: { kind: 'winner', matchNo: 8 },
  });
  expect(slots.get('m16')).toEqual({
    a: { kind: 'loser', matchNo: 7 },
    b: { kind: 'loser', matchNo: 8 },
  });
});

test('a 3-match pool is a bye seed playing round 1\'s winner and loser', () => {
  const pool = [
    match(1, 'PA', 'Pool A', 'Levinson/Hernan', ''),
    match(5, 'PA', 'Pool A', '', 'Huerta A./Gavira'),
    match(9, 'PA', 'Pool A', '', 'Huerta A./Gavira'),
  ];
  const slots = resolveMatchSlots(pool);

  expect(slots.get('m5')).toEqual({
    a: { kind: 'loser', matchNo: 1 },
    b: { kind: 'team', name: 'Huerta A./Gavira', teamNo: 't5b' },
  });
  expect(slots.get('m9')).toEqual({
    a: { kind: 'winner', matchNo: 1 },
    b: { kind: 'team', name: 'Huerta A./Gavira', teamNo: 't9b' },
  });
});

test('qualification rounds are wired the same way', () => {
  const qualification = [
    ...Array.from({ length: 8 }, (_, i) => match(i + 1, 'I', 'Round 1')),
    ...Array.from({ length: 4 }, (_, i) => match(i + 9, 'II', 'Round 2')),
  ];
  const slots = resolveMatchSlots(qualification);

  expect(slots.get('m1')).toEqual({ a: { kind: 'draw' }, b: { kind: 'draw' } });
  expect(slots.get('m9')).toEqual({
    a: { kind: 'winner', matchNo: 1 },
    b: { kind: 'winner', matchNo: 2 },
  });
});

test('a modified 3-team pool padded with -1 placeholders is a bye, not a draw', () => {
  // VIS pads a 3-team round-robin pool to 6 match slots; the padding matches
  // carry NoTeamB="-1" (no opponent will ever be assigned), unlike the "0" it
  // uses for a genuinely undrawn slot.
  const byeMatch: Match = { ...match(3, 'PB', 'Pool B', 'Goldshmid Fisher/Gozlan'), noTeamB: '-1' };
  const slots = resolveMatchSlots([byeMatch]);

  expect(slots.get('m3')).toEqual({
    a: { kind: 'team', name: 'Goldshmid Fisher/Gozlan', teamNo: 't3a' },
    b: { kind: 'bye' },
  });
  expect(isByeMatch(byeMatch)).toBe(true);
  expect(byeResult(byeMatch)).toEqual({
    matchPointsA: 2,
    matchPointsB: 0,
    sets: [{ a: 21, b: 0 }, { a: 21, b: 0 }],
  });
});

test('describes each slot in Spanish', () => {
  expect(describeSlot({ kind: 'winner', matchNo: 45 })).toBe('Ganador del partido 45');
  expect(describeSlot({ kind: 'loser', matchNo: 12 })).toBe('Perdedor del partido 12');
  expect(describeSlot({ kind: 'draw' })).toBe('Sorteo');
  expect(describeSlot({ kind: 'bye' })).toBe('Bye');
  expect(describeSlot({ kind: 'unknown' })).toBe('Por definir');
  expect(describeSlot({ kind: 'team', name: 'Reid/Fuller', teamNo: 't1' })).toBe('Reid/Fuller');
});
