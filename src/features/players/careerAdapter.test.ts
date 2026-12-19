import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllTeamRosterEntries, getPlayerCareerEntries, buildPartnerSummaries } from './careerAdapter';
import type { CareerEntry } from './careerAdapter';
import type { Tournament } from '../../api/types';

test('fetchAllTeamRosterEntries parses the minimal roster list including rank and points', async () => {
  const doc = new DOMParser().parseFromString(
    `<BeachTeams><BeachTeam No="1" NoTournament="8940" NoPlayer1="182395" NoPlayer2="182396" Rank="5" EarnedPointsTeam="240"/></BeachTeams>`,
    'application/xml'
  );
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const roster = await fetchAllTeamRosterEntries();

  expect(roster).toEqual([{ noTournament: '8940', noPlayer1: '182395', noPlayer2: '182396', rank: 5, earnedPoints: 240 }]);
});

test('getPlayerCareerEntries finds every tournament a player appears in, with rank/points, newest season first', () => {
  const roster = [
    { noTournament: '1', noPlayer1: '182395', noPlayer2: '182396', rank: 5, earnedPoints: 240 },
    { noTournament: '2', noPlayer1: '999999', noPlayer2: '182395', rank: 1, earnedPoints: 400 },
    { noTournament: '3', noPlayer1: '111111', noPlayer2: '222222', rank: null, earnedPoints: null },
  ];
  const tournaments: Tournament[] = [
    { no: '1', code: 'A', title: 'Old', season: 2024, startDate: '2024-01-01', endDate: '2024-01-04', gender: 'M', countryName: 'X', category: 'Other' },
    { no: '2', code: 'B', title: 'New', season: 2026, startDate: '2026-01-01', endDate: '2026-01-04', gender: 'M', countryName: 'Y', category: 'Future' },
    { no: '3', code: 'C', title: 'NotPlayed', season: 2025, startDate: '2025-01-01', endDate: '2025-01-04', gender: 'M', countryName: 'Z', category: 'Other' },
  ];

  const entries = getPlayerCareerEntries('182395', roster, tournaments);

  expect(entries).toEqual([
    { tournament: tournaments[1], partnerNo: '999999', rank: 1, earnedPoints: 400 },
    { tournament: tournaments[0], partnerNo: '182396', rank: 5, earnedPoints: 240 },
  ]);
});

test('buildPartnerSummaries groups by partner and tracks the season span, sorted by most tournaments first', () => {
  const t = (no: string, season: number): Tournament => ({
    no,
    code: no,
    title: no,
    season,
    startDate: `${season}-01-01`,
    endDate: `${season}-01-04`,
    gender: 'M',
    countryName: 'X',
    category: 'Other',
  });
  const career: CareerEntry[] = [
    { tournament: t('1', 2021), partnerNo: 'A', rank: 5, earnedPoints: 240 },
    { tournament: t('2', 2026), partnerNo: 'A', rank: 1, earnedPoints: 400 },
    { tournament: t('3', 2023), partnerNo: 'B', rank: null, earnedPoints: null },
  ];

  expect(buildPartnerSummaries(career)).toEqual([
    { partnerNo: 'A', tournaments: 2, firstSeason: 2021, lastSeason: 2026 },
    { partnerNo: 'B', tournaments: 1, firstSeason: 2023, lastSeason: 2023 },
  ]);
});
