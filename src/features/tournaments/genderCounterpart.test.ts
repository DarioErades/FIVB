import { test, expect } from 'vitest';
import { findGenderCounterpart } from './genderCounterpart';
import type { Tournament } from '../../api/types';

function makeTournament(overrides: Partial<Tournament>): Tournament {
  return {
    no: '1',
    code: 'CODE',
    title: 'BPT Elite Doha',
    season: 2026,
    startDate: '2026-08-25',
    endDate: '2026-08-30',
    gender: 'M',
    countryName: 'Qatar',
    category: 'Elite16',
    ...overrides,
  };
}

test('finds the opposite-gender tournament with same title, season and start date', () => {
  const men = makeTournament({ no: '1', gender: 'M' });
  const women = makeTournament({ no: '2', gender: 'W' });

  expect(findGenderCounterpart(men, [men, women])).toEqual(women);
  expect(findGenderCounterpart(women, [men, women])).toEqual(men);
});

test('returns undefined when there is no opposite-gender match', () => {
  const men = makeTournament({ no: '1', gender: 'M' });
  const otherMen = makeTournament({ no: '2', gender: 'M', title: 'Different title' });

  expect(findGenderCounterpart(men, [men, otherMen])).toBeUndefined();
});

test('returns undefined when the title is empty', () => {
  const men = makeTournament({ no: '1', gender: 'M', title: '' });
  const women = makeTournament({ no: '2', gender: 'W', title: '' });

  expect(findGenderCounterpart(men, [men, women])).toBeUndefined();
});

test('returns undefined when there are multiple ambiguous candidates', () => {
  const men = makeTournament({ no: '1', gender: 'M' });
  const women1 = makeTournament({ no: '2', gender: 'W' });
  const women2 = makeTournament({ no: '3', gender: 'W' });

  expect(findGenderCounterpart(men, [men, women1, women2])).toBeUndefined();
});

test('ignores tournaments with a different season or start date', () => {
  const men = makeTournament({ no: '1', gender: 'M' });
  const wrongSeason = makeTournament({ no: '2', gender: 'W', season: 2025 });
  const wrongDate = makeTournament({ no: '3', gender: 'W', startDate: '2026-01-01' });

  expect(findGenderCounterpart(men, [men, wrongSeason, wrongDate])).toBeUndefined();
});
