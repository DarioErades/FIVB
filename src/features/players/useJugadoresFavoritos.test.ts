import { renderHook, act } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { useJugadoresFavoritos } from './useJugadoresFavoritos';

beforeEach(() => {
  localStorage.clear();
});

test('añade, persiste y elimina jugadores favoritos', () => {
  const { result } = renderHook(() => useJugadoresFavoritos());
  expect(result.current.favoritos).toEqual([]);

  act(() => {
    result.current.alternarFavorito({ no: '143192', nombre: 'Anders Mol', federacion: 'NOR' });
  });
  expect(result.current.esFavorito('143192')).toBe(true);
  expect(result.current.favoritos).toHaveLength(1);

  const { result: recargado } = renderHook(() => useJugadoresFavoritos());
  expect(recargado.current.esFavorito('143192')).toBe(true);

  act(() => {
    recargado.current.alternarFavorito({ no: '143192', nombre: 'Anders Mol', federacion: 'NOR' });
  });
  expect(recargado.current.esFavorito('143192')).toBe(false);
});
