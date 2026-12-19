import { test, expect } from 'vitest';
import { filterTournaments, type TournamentFilterState } from './filterTournaments';
import type { Tournament } from '../../api/types';

const base: TournamentFilterState = { seasons: [], categories: [], gender: 'all', status: 'all', search: '' };
const TODAY = '2026-08-28';

const tournaments: Tournament[] = [
  { no: '1', code: 'A', title: 'BPT Futures Maunganui', season: 2026, startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future' },
  { no: '2', code: 'B', title: 'BPT Elite João Pessoa', season: 2026, startDate: '2026-08-26', endDate: '2026-08-30', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
  { no: '3', code: 'C', title: 'CEV U20 Vilnius', season: 2025, startDate: '2025-06-01', endDate: '2025-06-04', gender: 'M', countryName: 'Lithuania', category: 'CEV' },
  { no: '4', code: 'D', title: 'BPT Futures Alanya', season: 2026, startDate: '2026-10-15', endDate: '2026-10-18', gender: 'M', countryName: 'Türkiye', category: 'Future' },
];

test('returns all tournaments when no filters are set', () => {
  expect(filterTournaments(tournaments, base, TODAY)).toHaveLength(4);
});

test('filters by season', () => {
  expect(filterTournaments(tournaments, { ...base, seasons: [2025] }, TODAY).map((t) => t.no)).toEqual(['3']);
});

test('filters by category', () => {
  expect(filterTournaments(tournaments, { ...base, categories: ['Elite16'] }, TODAY).map((t) => t.no)).toEqual(['2']);
});

test('filters by gender', () => {
  expect(filterTournaments(tournaments, { ...base, gender: 'W' }, TODAY).map((t) => t.no)).toEqual(['2']);
});

test('filters by status', () => {
  expect(filterTournaments(tournaments, { ...base, status: 'live' }, TODAY).map((t) => t.no)).toEqual(['2']);
  expect(filterTournaments(tournaments, { ...base, status: 'upcoming' }, TODAY).map((t) => t.no)).toEqual(['4']);
  expect(filterTournaments(tournaments, { ...base, status: 'finished' }, TODAY).map((t) => t.no)).toEqual(['1', '3']);
});

test('filters by case-insensitive search over title and country', () => {
  expect(filterTournaments(tournaments, { ...base, search: 'brazil' }, TODAY).map((t) => t.no)).toEqual(['2']);
  expect(filterTournaments(tournaments, { ...base, search: 'maunganui' }, TODAY).map((t) => t.no)).toEqual(['1']);
});

test('combines filters with AND semantics', () => {
  expect(filterTournaments(tournaments, { ...base, seasons: [2026], gender: 'M' }, TODAY).map((t) => t.no)).toEqual(['1', '4']);
});
