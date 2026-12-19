import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllTournaments } from './tournamentAdapter';

test('parses tournament list XML into typed, categorized tournaments', async () => {
  const xml = `<BeachTournaments NbItems="2">
    <BeachTournament No="8940" Title="BPT Futures Mount Maunganui" Code="MNZL2026" Season="2026" StartDate="2026-02-05" EndDateMainDraw="2026-02-08" Gender="0" CountryName="New Zealand"/>
    <BeachTournament No="9001" Title="BPT Elite João Pessoa" Code="MJOA2026" Season="2026" StartDate="2026-03-11" EndDateMainDraw="2026-03-15" Gender="1" CountryName="Brazil"/>
  </BeachTournaments>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const tournaments = await fetchAllTournaments();

  expect(tournaments).toEqual([
    { no: '8940', code: 'MNZL2026', title: 'BPT Futures Mount Maunganui', season: 2026, startDate: '2026-02-05', endDate: '2026-02-08', gender: 'M', countryName: 'New Zealand', category: 'Future' },
    { no: '9001', code: 'MJOA2026', title: 'BPT Elite João Pessoa', season: 2026, startDate: '2026-03-11', endDate: '2026-03-15', gender: 'W', countryName: 'Brazil', category: 'Elite16' },
  ]);
});
