import { test, expect } from 'vitest';
import { classifyTournament } from './categories';

test.each([
  ['BPT Elite João Pessoa', '51', 'Elite16'],
  ['BPT Challenge Bhubaneswar', '52', 'Challenge'],
  ['BPT Futures Mount Maunganui', '53', 'Future'],
  ['German Beach Tour', '15', 'NationalTour'],
  ['Czech National Tour', '15', 'NationalTour'],
])('classifies "%s" (type %s) as %s using the VIS type code', (title, type, expected) => {
  expect(classifyTournament(title, type)).toBe(expected);
});

test('the type code wins over misleading wording in the title', () => {
  // A national tour whose name contains "Challenge" must stay a national tour.
  expect(classifyTournament('Beach Challenge Series', '15')).toBe('NationalTour');
});

test.each([
  ['BPT Elite16 Hamburg', 'Elite16'],
  ['CEV U20 - Vilnius', 'CEV'],
  ['Snow Volleyball World Tour', 'Snow'],
  ['Estonian Beach Volleyball Tour 2013', 'NationalTour'],
  ['Torneo Sudamericano - João Pessoa', 'Other'],
])('falls back to the title when the type code is unknown: "%s" -> %s', (title, expected) => {
  expect(classifyTournament(title, '999')).toBe(expected);
});

test('works without a type code at all', () => {
  expect(classifyTournament('BPT Futures Madrid')).toBe('Future');
});
