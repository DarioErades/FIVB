import { describe, expect, test } from 'vitest';
import {
  buscarJugadorFivbEnIndiceEspanol,
  construirIndiceEspanolesFivb,
  type RfevbSearchResult,
} from './rfevbSearchAdapter';
import type { PlayerSummary } from '../../api/types';

const jugadoresFivb: PlayerSummary[] = [
  { no: '1', firstName: 'Pablo', lastName: 'Herrera Allepuz', federationCode: 'ESP', gender: 'M' },
  { no: '2', firstName: 'Anastasia', lastName: 'Gomez', federationCode: 'ESP', gender: 'W' },
  { no: '3', firstName: 'Ana', lastName: 'Gomez', federationCode: 'BRA', gender: 'W' },
  { no: '4', firstName: 'Pablo', lastName: 'Herrera', federationCode: 'ESP', gender: 'W' },
];

describe('cruce de jugadores RFEVB con FIVB', () => {
  const indice = construirIndiceEspanolesFivb(jugadoresFivb);

  test('cruza apellidos compuestos españoles con el mismo género', () => {
    const rfevb: RfevbSearchResult = { idPersona: '10', firstName: 'Pablo', lastName: 'Herrera', gender: 'M', points: 500 };
    expect(buscarJugadorFivbEnIndiceEspanol(rfevb, indice)?.no).toBe('1');
  });

  test('no cruza con extranjeros ni con prefijos parciales de palabra', () => {
    const rfevb: RfevbSearchResult = { idPersona: '11', firstName: 'Ana', lastName: 'Gomez', gender: 'W', points: 300 };
    expect(buscarJugadorFivbEnIndiceEspanol(rfevb, indice)).toBeNull();
  });

  test('respeta el género al cruzar', () => {
    const rfevb: RfevbSearchResult = { idPersona: '12', firstName: 'Pablo', lastName: 'Herrera', gender: 'W', points: 100 };
    expect(buscarJugadorFivbEnIndiceEspanol(rfevb, indice)?.no).toBe('4');
  });
});
