import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import TournamentTable from './TournamentTable';
import type { Tournament } from '../../api/types';

const tournaments: Tournament[] = [
  { no: '1', code: 'A', title: 'BPT Futures Maunganui', season: 2026, startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future' },
];

test('clicking the star toggles favourite state via the callback', async () => {
  const onToggleFavorite = vi.fn();
  render(
    <MemoryRouter>
      <TournamentTable tournaments={tournaments} isFavorite={() => false} onToggleFavorite={onToggleFavorite} />
    </MemoryRouter>
  );

  await userEvent.click(screen.getByRole('button', { name: /añadir bpt futures maunganui a favoritos/i }));
  expect(onToggleFavorite).toHaveBeenCalledWith('1');
});
