import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import AppLayout from './AppLayout';

test('renders nav links to all main sections', () => {
  const router = createMemoryRouter(
    [{ element: <AppLayout />, children: [{ path: '/', element: <div>home</div> }] }],
    { initialEntries: ['/'] }
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByRole('link', { name: /torneos/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /jugadores/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /clasificación/i })).toBeInTheDocument();
});
