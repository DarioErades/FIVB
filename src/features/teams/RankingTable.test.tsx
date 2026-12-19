import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { test, expect } from 'vitest';
import RankingTable from './RankingTable';
import type { Team } from '../../api/types';

const extra = { entryType: '0', status: '0', positionInEntry: null, seed: null };

const teams: Team[] = [
  { no: '1', noTournament: '8940', player1No: 'p1', player2No: 'p2', player1Name: 'A', player2Name: 'B', player1LastName: 'A', player2LastName: 'B', federationCode: 'AUS', rank: 3, earnedPoints: 240, ...extra },
  { no: '2', noTournament: '8940', player1No: 'p3', player2No: 'p4', player1Name: 'C', player2Name: 'D', player1LastName: 'C', player2LastName: 'D', federationCode: 'USA', rank: 1, earnedPoints: 400, ...extra },
  { no: '3', noTournament: '8940', player1No: 'p5', player2No: 'p6', player1Name: 'E', player2Name: 'F', player1LastName: 'E', player2LastName: 'F', federationCode: 'NZL', rank: null, earnedPoints: null, ...extra },
];

test('sorts ranked teams ascending by rank and excludes unranked teams', () => {
  render(<MemoryRouter><RankingTable teams={teams} /></MemoryRouter>);

  const rows = screen.getAllByRole('listitem');
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('C');
  expect(rows[0]).toHaveTextContent('400');
  expect(rows[1]).toHaveTextContent('A');
  expect(rows[1]).toHaveTextContent('240');
  expect(screen.queryByText('E')).not.toBeInTheDocument();
});
