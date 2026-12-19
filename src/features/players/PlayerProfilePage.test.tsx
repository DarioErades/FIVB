import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as playerAdapter from './playerAdapter';
import * as careerAdapter from './careerAdapter';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import PlayerProfilePage from './PlayerProfilePage';
import type { Tournament } from '../../api/types';

const tournament: Tournament = {
  no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026,
  startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future',
};

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/players/182395']}>
        <Routes>
          <Route path="/players/:playerNo" element={<PlayerProfilePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows player bio and career history', async () => {
  vi.spyOn(playerAdapter, 'fetchPlayer').mockResolvedValue({
    no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M',
    birthdate: null, birthPlace: null, birthCountryName: null, confederationCode: null,
    heightCm: null, weightKg: null, handedness: null,
    spikeReachCm: null, blockReachCm: null, jumpReachCm: null, standingReachCm: null,
    olympicSelections: null, worldChampSelections: null, otherSelections: null,
    photoUrl: null, instagramUrl: null, twitterUrl: null, facebookUrl: null, webSite: null,
  });
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament]);
  vi.spyOn(careerAdapter, 'fetchAllTeamRosterEntries').mockResolvedValue([
    { noTournament: '8940', noPlayer1: '182395', noPlayer2: '182396', rank: 5, earnedPoints: 240 },
  ]);

  renderPage();

  expect(await screen.findByText('Gage Basey')).toBeInTheDocument();
  expect(screen.getByText('USA')).toBeInTheDocument();
  expect(await screen.findByText('BPT Futures Mount Maunganui')).toBeInTheDocument();

  // Career row shows the finishing position and the points earned there.
  const careerRow = screen.getAllByRole('listitem').find((li) => li.textContent?.includes('BPT Futures Mount Maunganui'));
  expect(careerRow).toHaveTextContent('5º');
  expect(careerRow).toHaveTextContent('240');

  // The partners section groups the shared tournament by teammate, even when
  // that teammate isn't in the (mocked, empty here) player index yet.
  expect(await screen.findByText('Jugador #182396')).toBeInTheDocument();
});
