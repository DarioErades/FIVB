import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { test, expect, vi } from 'vitest';
import Select from './Select';

const options = [
  { value: '', label: 'Todas' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
];

test('shows the selected option and opens the list on click', async () => {
  render(<Select value="2026" options={options} onChange={() => {}} label="Temporada" />);

  const trigger = screen.getByRole('combobox', { name: 'Temporada' });
  expect(trigger).toHaveTextContent('2026');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

  await userEvent.click(trigger);

  expect(screen.getByRole('listbox')).toBeInTheDocument();
  expect(screen.getAllByRole('option')).toHaveLength(3);
});

test('selecting an option reports it and closes the list', async () => {
  const onChange = vi.fn();
  render(<Select value="2026" options={options} onChange={onChange} label="Temporada" />);

  await userEvent.click(screen.getByRole('combobox', { name: 'Temporada' }));
  await userEvent.click(screen.getByRole('option', { name: '2025' }));

  expect(onChange).toHaveBeenCalledWith('2025');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

test('can be driven with the keyboard', async () => {
  const onChange = vi.fn();
  render(<Select value="" options={options} onChange={onChange} label="Temporada" />);

  const trigger = screen.getByRole('combobox', { name: 'Temporada' });
  trigger.focus();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('listbox')).toBeInTheDocument();

  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onChange).toHaveBeenCalledWith('2026');
});
