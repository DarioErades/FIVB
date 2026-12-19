import { createBrowserRouter } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import ErrorRuta from './components/layout/ErrorRuta';
import PaginaNoEncontrada from './components/layout/PaginaNoEncontrada';
import HomePage from './features/tournaments/HomePage';
import TournamentDetailPage from './features/tournamentDetail/TournamentDetailPage';
import PlayersSearchPage from './features/players/PlayersSearchPage';
import PlayerProfilePage from './features/players/PlayerProfilePage';
import RfevbPlayerProfilePage from './features/players/RfevbPlayerProfilePage';
import RfevbRankingPage from './features/players/RfevbRankingPage';
import RankingsPage from './features/rankings/RankingsPage';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorRuta />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/tournament/:tournamentNo', element: <TournamentDetailPage /> },
      { path: '/players', element: <PlayersSearchPage /> },
      { path: '/players/:playerNo', element: <PlayerProfilePage /> },
      { path: '/players/rfevb/:idPersona', element: <RfevbPlayerProfilePage /> },
      { path: '/rankings', element: <RankingsPage /> },
      { path: '/rnvp', element: <RfevbRankingPage /> },
      { path: '*', element: <PaginaNoEncontrada /> },
    ],
  },
]);
