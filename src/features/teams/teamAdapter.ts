import { visRequest, attr, attrNum } from '../../api/visClient';
import type { Team } from '../../api/types';

const FIELDS =
  'No NoTournament NoPlayer1 NoPlayer2 Player1FirstName Player1LastName Player2FirstName Player2LastName ' +
  'FederationCode Rank EarnedPointsTeam Type Status PositionInEntry PositionInQualification PositionInMainDraw';

export async function fetchTournamentTeams(tournamentNo: string): Promise<Team[]> {
  const elements = await visRequest('GetBeachTeamList', FIELDS, { NoTournament: tournamentNo });
  return elements.map(parseTeam);
}

function parseTeam(el: Element): Team {
  return {
    no: attr(el, 'No'),
    noTournament: attr(el, 'NoTournament'),
    player1No: attr(el, 'NoPlayer1'),
    player2No: attr(el, 'NoPlayer2'),
    player1Name: `${attr(el, 'Player1FirstName')} ${attr(el, 'Player1LastName')}`.trim(),
    player2Name: `${attr(el, 'Player2FirstName')} ${attr(el, 'Player2LastName')}`.trim(),
    player1LastName: attr(el, 'Player1LastName'),
    player2LastName: attr(el, 'Player2LastName'),
    federationCode: attr(el, 'FederationCode'),
    rank: attrNum(el, 'Rank'),
    earnedPoints: attrNum(el, 'EarnedPointsTeam'),
    entryType: attr(el, 'Type'),
    status: attr(el, 'Status'),
    positionInEntry: attrNum(el, 'PositionInEntry'),
    // A qualifier keeps their old qualification seed on record even after
    // reaching the main draw with a *different* seed there, so the main-draw
    // seed always takes priority when both are set (verified on live data:
    // a qualifying seed 8 that advanced held main-draw seed 16 — showing the
    // qualification number there would have been wrong).
    seed: attrNum(el, 'PositionInMainDraw') ?? attrNum(el, 'PositionInQualification'),
  };
}
