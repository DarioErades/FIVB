import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchTournamentTeams } from './teamAdapter';

test('parses team list XML, filtered by tournament, including entry metadata and seed', async () => {
  const xml = `<BeachTeams NbItems="1">
    <BeachTeam No="3161616" NoTournament="8940" NoPlayer1="180742" NoPlayer2="199837"
      Player1FirstName="Lewis" Player1LastName="Jupp" Player2FirstName="Timothee" Player2LastName="Philippe"
      FederationCode="AUS" Rank="13" EarnedPointsTeam="140" Type="0" Status="0" PositionInEntry="19"
      PositionInQualification="" PositionInMainDraw="13"/>
  </BeachTeams>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const spy = vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const teams = await fetchTournamentTeams('8940');

  expect(spy).toHaveBeenCalledWith('GetBeachTeamList', expect.any(String), { NoTournament: '8940' });
  expect(teams).toEqual([
    {
      no: '3161616',
      noTournament: '8940',
      player1No: '180742',
      player2No: '199837',
      player1Name: 'Lewis Jupp',
      player2Name: 'Timothee Philippe',
      player1LastName: 'Jupp',
      player2LastName: 'Philippe',
      federationCode: 'AUS',
      rank: 13,
      earnedPoints: 140,
      entryType: '0',
      status: '0',
      positionInEntry: 19,
      seed: 13,
    },
  ]);
});

test('prefers the main-draw seed over a leftover qualification seed once a qualifier has advanced', async () => {
  // Verified on live data: a team that qualified with seed 8 in qualification
  // held main-draw seed 16 there — the field isn't cleared once they advance.
  const xml = `<BeachTeams NbItems="1">
    <BeachTeam No="1" NoTournament="8940" NoPlayer1="1" NoPlayer2="2"
      Player1FirstName="A" Player1LastName="B" Player2FirstName="C" Player2LastName="D"
      FederationCode="USA" Type="0" Status="0" PositionInQualification="8" PositionInMainDraw="16"/>
  </BeachTeams>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const [team] = await fetchTournamentTeams('8940');

  expect(team.seed).toBe(16);
});

test('falls back to the qualification seed for a team that never reached the main draw', async () => {
  const xml = `<BeachTeams NbItems="1">
    <BeachTeam No="1" NoTournament="8940" NoPlayer1="1" NoPlayer2="2"
      Player1FirstName="A" Player1LastName="B" Player2FirstName="C" Player2LastName="D"
      FederationCode="USA" Type="0" Status="0" PositionInQualification="5" PositionInMainDraw=""/>
  </BeachTeams>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(Array.from(doc.documentElement.children));

  const [team] = await fetchTournamentTeams('8940');

  expect(team.seed).toBe(5);
});
