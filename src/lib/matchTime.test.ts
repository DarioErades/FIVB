import { test, expect } from 'vitest';
import type { Match } from '../api/types';
import { isLiveMatch, formatMatchTime } from './matchTime';

const base: Match = {
  no: '1', noInTournament: 1, roundName: '', roundCode: 'PA', roundPhase: 4, noTeamA: 'a', noTeamB: 'b',
  court: '1', localDate: '2026-12-12', localTime: '13:00:00', utcStart: '2026-12-12T16:00:00Z', status: '1',
  teamAName: 'A', teamBName: 'B', matchPointsA: null, matchPointsB: null, sets: [],
};
const at = (iso: string) => Date.parse(iso);

test('live only between start and +3h, never finished or unstarted', () => {
  expect(isLiveMatch(base, at('2026-12-12T15:59:00Z'))).toBe(false);
  expect(isLiveMatch(base, at('2026-12-12T16:30:00Z'))).toBe(true);
  expect(isLiveMatch(base, at('2026-12-12T19:30:00Z'))).toBe(false);
  expect(isLiveMatch({ ...base, status: '7' }, at('2026-12-12T20:30:00Z'))).toBe(true);
  expect(isLiveMatch({ ...base, status: '15', matchPointsA: 2, matchPointsB: 0 }, at('2026-12-12T17:00:00Z'))).toBe(false);
  expect(isLiveMatch({ ...base, noTeamA: '' }, at('2026-12-12T17:00:00Z'))).toBe(false);
});

test('formats the UTC instant in the viewer timezone, falling back to local time', () => {
  expect(formatMatchTime({ ...base, utcStart: '' })).toBe('13:00');
  expect(formatMatchTime(base)).toMatch(/^\d{2}:\d{2}$/);
});
