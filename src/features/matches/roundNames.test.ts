import { test, expect } from 'vitest';
import { translateRoundName } from './roundNames';

test.each([
  ['Final 1st Place', 'Final (1er puesto)'],
  ['Final 3rd Place', 'Final (3er puesto)'],
  ['Semifinals', 'Semifinales'],
  ['Quarterfinals', 'Cuartos de Final'],
  ['Round of 12', 'Ronda de 12'],
  ['Round 1', 'Ronda 1'],
  ['Pool A', 'Grupo A'],
  ['Something Unknown', 'Something Unknown'],
])('translates "%s" to "%s"', (input, expected) => {
  expect(translateRoundName(input)).toBe(expected);
});
