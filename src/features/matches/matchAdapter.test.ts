import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchTournamentMatches } from './matchAdapter';

function elementsFrom(xml: string): Element[] {
  return Array.from(new DOMParser().parseFromString(xml, 'application/xml').documentElement.children);
}

test('parses match list XML into typed matches with set scores, filtered by tournament', async () => {
  const xml = `<BeachMatches NbItems="1">
    <BeachMatch No="513724" NoInTournament="1" RoundName="Round 1" RoundCode="I" RoundPhase="3"
      NoTeamA="3161774" NoTeamB="3161755" Court="2" LocalDate="2026-02-05" LocalTime="11:40:00" UtcDate="2026-02-04" UtcTime="22:40:00" Status="15"
      TeamAName="Ukkelberg/Owen" TeamBName="Collins-Oldfield/Neshev"
      MatchPointsA="2" MatchPointsB="0"
      PointsTeamASet1="21" PointsTeamBSet1="13" PointsTeamASet2="21" PointsTeamBSet2="17" PointsTeamASet3="" PointsTeamBSet3=""/>
  </BeachMatches>`;
  const spy = vi.spyOn(visClient, 'visRequest').mockResolvedValue(elementsFrom(xml));

  const matches = await fetchTournamentMatches('8940');

  expect(spy).toHaveBeenCalledWith('GetBeachMatchList', expect.any(String), { NoTournament: '8940' });
  expect(matches).toEqual([
    {
      no: '513724',
      noInTournament: 1,
      roundName: 'Round 1',
      roundCode: 'I',
      roundPhase: 3,
      noTeamA: '3161774',
      noTeamB: '3161755',
      court: '2',
      localDate: '2026-02-05',
      localTime: '11:40:00',
      utcStart: '2026-02-04T22:40:00Z',
      status: '15',
      teamAName: 'Ukkelberg/Owen',
      teamBName: 'Collins-Oldfield/Neshev',
      matchPointsA: 2,
      matchPointsB: 0,
      sets: [{ a: 21, b: 13 }, { a: 21, b: 17 }],
    },
  ]);
});

test('treats the placeholder team number 0 as "no team decided yet"', async () => {
  const xml = `<BeachMatches NbItems="1">
    <BeachMatch No="9" NoInTournament="28" RoundName="Final 1st Place" RoundCode="F1" RoundPhase="4"
      NoTeamA="0" NoTeamB="0" TeamAName="" TeamBName="" MatchPointsA="" MatchPointsB=""/>
  </BeachMatches>`;
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(elementsFrom(xml));

  const [match] = await fetchTournamentMatches('9142');

  expect(match.noTeamA).toBe('');
  expect(match.noTeamB).toBe('');
  expect(match.matchPointsA).toBeNull();
});
