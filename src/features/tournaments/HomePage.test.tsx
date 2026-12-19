import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from './tournamentAdapter';
import HomePage from './HomePage';
import type { Tournament } from '../../api/types';

const tournaments: Tournament[] = [
  { no: '1', code: 'A', title: 'BPT Futures Maunganui', season: 2026, startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future' },
  { no: '2', code: 'B', title: 'BPT Elite João Pessoa', season: 2025, startDate: '2025-03-11', endDate: '2025-03-15', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
];

function renderHomePage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('orders live tournaments as Spain, Elite16, Challenge, Future, then the rest by date', async () => {
  const liveTournaments: Tournament[] = [
    { no: '10', code: 'F1', title: 'BPT Futures Recife', season: 2026, startDate: '2026-08-25', endDate: '2026-08-30', gender: 'M', countryName: 'Brazil', category: 'Future' },
    { no: '11', code: 'N1', title: 'National Tour Lisbon', season: 2026, startDate: '2026-08-25', endDate: '2026-08-30', gender: 'M', countryName: 'Portugal', category: 'NationalTour' },
    { no: '12', code: 'C1', title: 'BPT Challenge Tokyo', season: 2026, startDate: '2026-08-25', endDate: '2026-08-30', gender: 'W', countryName: 'Japan', category: 'Challenge' },
    { no: '13', code: 'E1', title: 'BPT Elite Doha', season: 2026, startDate: '2026-08-25', endDate: '2026-08-30', gender: 'M', countryName: 'Qatar', category: 'Elite16' },
    { no: '14', code: 'S1', title: 'Circuito Nacional Madrid', season: 2026, startDate: '2026-08-25', endDate: '2026-08-30', gender: 'W', countryName: 'Spain', category: 'NationalTour' },
  ];
  // Dates above are "live" only on this day; pin the clock so the test doesn't rot.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-08-27T12:00:00Z') });
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue(liveTournaments);
  renderHomePage();

  const items = await screen.findAllByRole('listitem');
  const titles = items.map((item) => item.textContent);

  expect(titles[0]).toContain('Circuito Nacional Madrid');
  expect(titles[1]).toContain('BPT Elite Doha');
  expect(titles[2]).toContain('BPT Challenge Tokyo');
  expect(titles[3]).toContain('BPT Futures Recife');
  expect(titles[4]).toContain('National Tour Lisbon');
});

test('lists fetched tournaments and filters by search text', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue(tournaments);
  renderHomePage();

  expect(await screen.findByText('BPT Futures Maunganui')).toBeInTheDocument();
  expect(screen.getByText('BPT Elite João Pessoa')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText(/buscar torneos/i), 'Brazil');

  expect(screen.queryByText('BPT Futures Maunganui')).not.toBeInTheDocument();
  expect(screen.getByText('BPT Elite João Pessoa')).toBeInTheDocument();
});
