import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the app nav', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /torneos/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /clasificación/i })).toBeInTheDocument();
});
