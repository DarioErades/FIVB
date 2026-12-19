import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { test, expect, vi } from 'vitest';
import * as playerAdapter from './playerAdapter';
import PlayersSearchPage from './PlayersSearchPage';

const players = [
  { no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M' as const },
  { no: '178254', firstName: 'Solomon', lastName: 'Bushby', federationCode: 'AUS', gender: 'M' as const },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PlayersSearchPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('shows a loading state, then filters players as the user types', async () => {
  vi.spyOn(playerAdapter, 'fetchAllPlayerSummaries').mockResolvedValue(players);
  renderPage();

  expect(screen.getByText(/cargando índice de jugadores/i)).toBeInTheDocument();

  await userEvent.type(await screen.findByLabelText(/buscar jugadores/i), 'bushby');

  expect(screen.queryByText('Gage Basey')).not.toBeInTheDocument();
  expect(screen.getByText('Solomon Bushby')).toBeInTheDocument();
});
