import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { test, expect } from 'vitest';
import ResultsList from './ResultsList';
import type { Match } from '../../api/types';

const matches: Match[] = [
  { no: '1', noInTournament: 1, roundName: 'Pool A', roundCode: 'PA', roundPhase: 4,
    noTeamA: 'a1', noTeamB: 'b1', court: '2', localDate: '06-Feb', localTime: '08:00',
    teamAName: 'Reid/Fuller', teamBName: 'Bucknam/Karlenzig', matchPointsA: 2, matchPointsB: 1,
    sets: [{ a: 18, b: 21 }, { a: 21, b: 14 }, { a: 15, b: 8 }] },
  { no: '2', noInTournament: 26, roundName: 'Semifinals', roundCode: 'SF', roundPhase: 4,
    noTeamA: 'a2', noTeamB: 'b2', court: 'CC', localDate: '08-Feb', localTime: '09:20',
    teamAName: 'Bushby/Schumann', teamBName: 'Malki/Takuma', matchPointsA: 2, matchPointsB: 1,
    sets: [{ a: 21, b: 17 }, { a: 19, b: 21 }, { a: 15, b: 12 }] },
];

test('groups matches under their round headings in first-seen order', () => {
  render(<ResultsList matches={matches} />);
  const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
  expect(headings).toEqual(['Grupo A', 'Semifinales']);
});

test('expands a match row to reveal set scores', async () => {
  render(<ResultsList matches={matches} />);
  expect(screen.queryByText('18–21')).not.toBeInTheDocument();

  await userEvent.click(screen.getByText(/Reid\/Fuller/));

  expect(screen.getByText('18–21')).toBeInTheDocument();
  expect(screen.getByText('21–14')).toBeInTheDocument();
});
