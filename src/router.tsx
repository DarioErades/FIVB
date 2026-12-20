import { createBrowserRouter } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import ErrorRuta from './components/layout/ErrorRuta';
import StateMessage from './components/ui/StateMessage';
import HomePage from './features/tournaments/HomePage';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorRuta />,
    hydrateFallbackElement: <StateMessage variant="loading">Cargando...</StateMessage>,
    children: [
      { path: '/', element: <HomePage /> },
      {
        path: '/tournament/:tournamentNo',
        lazy: async () => ({ Component: (await import('./features/tournamentDetail/TournamentDetailPage')).default }),
      },
      {
        path: '/players',
        lazy: async () => ({ Component: (await import('./features/players/PlayersSearchPage')).default }),
      },
      {
        path: '/players/:playerNo',
        lazy: async () => ({ Component: (await import('./features/players/PlayerProfilePage')).default }),
      },
      {
        path: '/players/rfevb/:idPersona',
        lazy: async () => ({ Component: (await import('./features/players/RfevbPlayerProfilePage')).default }),
      },
      {
        path: '/rankings',
        lazy: async () => ({ Component: (await import('./features/rankings/RankingsPage')).default }),
      },
      {
        path: '/rnvp',
        lazy: async () => ({ Component: (await import('./features/players/RfevbRankingPage')).default }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('./components/layout/PaginaNoEncontrada')).default }),
      },
    ],
  },
]);
