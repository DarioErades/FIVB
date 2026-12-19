import { renderHook, act } from '@testing-library/react';
import { beforeEach, test, expect } from 'vitest';
import { useFavoriteTournaments } from './useFavoriteTournaments';

beforeEach(() => {
  localStorage.clear();
});

test('starts with no favourites and reports isFavorite correctly', () => {
  const { result } = renderHook(() => useFavoriteTournaments());
  expect(result.current.isFavorite('8940')).toBe(false);
});

test('toggling adds and removes a tournament, persisted to localStorage', () => {
  const { result } = renderHook(() => useFavoriteTournaments());

  act(() => result.current.toggleFavorite('8940'));
  expect(result.current.isFavorite('8940')).toBe(true);
  expect(JSON.parse(localStorage.getItem('fivb-explorer:favorite-tournaments')!)).toEqual(['8940']);

  act(() => result.current.toggleFavorite('8940'));
  expect(result.current.isFavorite('8940')).toBe(false);
});

test('a fresh hook instance picks up favourites already in storage', () => {
  localStorage.setItem('fivb-explorer:favorite-tournaments', JSON.stringify(['1', '2']));
  const { result } = renderHook(() => useFavoriteTournaments());
  expect(result.current.isFavorite('1')).toBe(true);
  expect(result.current.isFavorite('2')).toBe(true);
  expect(result.current.isFavorite('3')).toBe(false);
});
