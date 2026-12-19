import { test, expect } from 'vitest';
import { getTournamentStatus } from './tournamentStatus';
import type { Tournament } from '../../api/types';

function tournament(startDate: string, endDate: string): Tournament {
  return {
    no: '1', code: 'A', title: 'T', season: 2026, startDate, endDate,
    gender: 'M', countryName: 'X', category: 'Other',
  };
}

test('a tournament starting in the future is upcoming', () => {
  expect(getTournamentStatus(tournament('2026-09-01', '2026-09-05'), '2026-08-28')).toBe('upcoming');
});

test('a tournament already over is finished', () => {
  expect(getTournamentStatus(tournament('2026-08-01', '2026-08-05'), '2026-08-28')).toBe('finished');
});

test('a tournament spanning today is live', () => {
  expect(getTournamentStatus(tournament('2026-08-26', '2026-08-30'), '2026-08-28')).toBe('live');
});

test('the first and last day both count as live', () => {
  expect(getTournamentStatus(tournament('2026-08-28', '2026-08-30'), '2026-08-28')).toBe('live');
  expect(getTournamentStatus(tournament('2026-08-26', '2026-08-28'), '2026-08-28')).toBe('live');
});

test('a missing end date falls back to the start date', () => {
  expect(getTournamentStatus(tournament('2026-08-28', ''), '2026-08-28')).toBe('live');
  expect(getTournamentStatus(tournament('2026-08-20', ''), '2026-08-28')).toBe('finished');
});

test('a missing start date is unknown', () => {
  expect(getTournamentStatus(tournament('', ''), '2026-08-28')).toBe('unknown');
});
