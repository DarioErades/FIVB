import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as tournamentAdapter from '../tournaments/tournamentAdapter';
import * as matchAdapter from '../matches/matchAdapter';
import * as teamAdapter from '../teams/teamAdapter';
import TournamentDetailPage from './TournamentDetailPage';
import type { Tournament, Match, Team } from '../../api/types';

const tournament: Tournament = {
  no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026,
  startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future',
};
const matches: Match[] = [
  { no: '1', noInTournament: 1, roundName: 'Round 1', roundCode: 'I', roundPhase: 3,
    noTeamA: 'x1', noTeamB: 'x2', court: '2', localDate: '05-Feb', localTime: '11:40',
    teamAName: 'Ukkelberg/Owen', teamBName: 'Collins-Oldfield/Neshev', matchPointsA: 2, matchPointsB: 0, sets: [] },
  { no: '2', noInTournament: 1, roundName: 'Pool A', roundCode: 'PA', roundPhase: 4,
    noTeamA: 't1', noTeamB: 'x3', court: 'CC', localDate: '06-Feb', localTime: '08:00',
    teamAName: 'Reid/Fuller', teamBName: 'Bucknam/Karlenzig', matchPointsA: 2, matchPointsB: 1, sets: [] },
];
const teams: Team[] = [
  { no: 't1', noTournament: '8940', player1No: 'p1', player2No: 'p2', player1Name: 'Thomas Reid', player2Name: 'Bradley Fuller', player1LastName: 'Reid', player2LastName: 'Fuller', federationCode: 'NZL', rank: 1, earnedPoints: 400, entryType: '0', status: '0', positionInEntry: 1, seed: 1 },
];

function renderPage(initialEntry = '/tournament/8940') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/tournament/:tournamentNo" element={<TournamentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows tournament title and Main Draw results by default, then switches tabs', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament]);
  vi.spyOn(matchAdapter, 'fetchTournamentMatches').mockResolvedValue(matches);
  vi.spyOn(teamAdapter, 'fetchTournamentTeams').mockResolvedValue(teams);

  renderPage();

  expect(await screen.findByText('BPT Futures Mount Maunganui')).toBeInTheDocument();
  expect(screen.getByText('Grupo A')).toBeInTheDocument();
  expect(screen.queryByText('Ronda 1')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /clasificatorio/i }));
  expect(screen.getByText('Ronda 1')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /^clasificación$/i }));
  expect(screen.getByText('Thomas Reid')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /^equipos$/i }));
  expect(screen.getAllByText('Thomas Reid').length).toBeGreaterThan(0);
});

test('shows a link to switch to the gender counterpart tournament when one exists', async () => {
  const womenTournament: Tournament = { ...tournament, no: '8941', gender: 'W' };
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament, womenTournament]);
  vi.spyOn(matchAdapter, 'fetchTournamentMatches').mockResolvedValue(matches);
  vi.spyOn(teamAdapter, 'fetchTournamentTeams').mockResolvedValue(teams);

  renderPage();

  const link = await screen.findByRole('link', { name: /ver torneo femenino/i });
  expect(link).toHaveAttribute('href', '/tournament/8941');
});

test('hides the gender counterpart link when no matching tournament exists', async () => {
  vi.spyOn(tournamentAdapter, 'fetchAllTournaments').mockResolvedValue([tournament]);
  vi.spyOn(matchAdapter, 'fetchTournamentMatches').mockResolvedValue(matches);
  vi.spyOn(teamAdapter, 'fetchTournamentTeams').mockResolvedValue(teams);

  renderPage();

  await screen.findByText('BPT Futures Mount Maunganui');
  expect(screen.queryByRole('link', { name: /ver torneo/i })).not.toBeInTheDocument();
});
