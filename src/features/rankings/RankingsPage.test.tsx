import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import * as careerAdapter from '../players/careerAdapter';
import * as playerAdapter from '../players/playerAdapter';
import RankingsPage from './RankingsPage';
import type { Tournament, PlayerSummary } from '../../api/types';

const tournaments: Tournament[] = [
  { no: 't1', code: 'A', title: 'Torneo 2026', season: 2026, startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'Brasil', category: 'Elite16' },
  { no: 't2', code: 'B', title: 'Torneo 2025', season: 2025, startDate: '2025-02-05', endDate: '2025-02-08', gender: 'M', countryName: 'Brasil', category: 'Future' },
];

const players: PlayerSummary[] = [
  { no: 'p1', firstName: 'Ana', lastName: 'Uno', federationCode: 'ESP', gender: 'W' },
  { no: 'p2', firstName: 'Beto', lastName: 'Dos', federationCode: 'BRA', gender: 'M' },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <RankingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('ranks players by total points across tournaments and filters by season', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue(tournaments);
  vi.spyOn(playerAdapter, 'fetchAllPlayerSummaries').mockResolvedValue(players);
  vi.spyOn(careerAdapter, 'fetchAllTeamRosterEntries').mockResolvedValue([
    { noTournament: 't1', noPlayer1: 'p1', noPlayer2: 'p2', rank: 1, earnedPoints: 400 },
    { noTournament: 't2', noPlayer1: 'p1', noPlayer2: 'p2', rank: 9, earnedPoints: 100 },
  ]);

  renderPage();

  // Both partners earn each tournament's points, so totals aggregate across events.
  const rows = await screen.findAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(within(rows[0]).getByText('500')).toBeInTheDocument();
  expect(within(rows[0]).getByText('2 torneos')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('combobox', { name: 'Temporada' }));
  await userEvent.click(screen.getByRole('option', { name: '2025' }));

  const filtered = await screen.findAllByRole('listitem');
  expect(within(filtered[0]).getByText('100')).toBeInTheDocument();
  expect(within(filtered[0]).getByText('1 torneos')).toBeInTheDocument();
});
