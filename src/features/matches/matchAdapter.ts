import { visRequest, attr, attrNum } from '../../api/visClient';
import type { Match } from '../../api/types';

const FIELDS =
  'No NoInTournament RoundName RoundCode RoundPhase NoTeamA NoTeamB Court LocalDate LocalTime UtcDate UtcTime Status ' +
  'TeamAName TeamBName MatchPointsA MatchPointsB ' +
  'PointsTeamASet1 PointsTeamBSet1 PointsTeamASet2 PointsTeamBSet2 PointsTeamASet3 PointsTeamBSet3';

export async function fetchTournamentMatches(tournamentNo: string): Promise<Match[]> {
  const elements = await visRequest('GetBeachMatchList', FIELDS, { NoTournament: tournamentNo });
  return elements.map(parseMatch);
}

function utcStart(el: Element): string {
  const date = attr(el, 'UtcDate');
  const time = attr(el, 'UtcTime');
  return date && time ? `${date}T${time}Z` : '';
}

function parseMatch(el: Element): Match {
  const sets: { a: number; b: number }[] = [];
  for (let setNum = 1; setNum <= 3; setNum += 1) {
    const a = attrNum(el, `PointsTeamASet${setNum}`);
    const b = attrNum(el, `PointsTeamBSet${setNum}`);
    if (a !== null && b !== null) sets.push({ a, b });
  }

  // VIS reports "no team yet" as 0 rather than an empty attribute.
  const teamNo = (name: string) => {
    const value = attr(el, name);
    return value === '0' ? '' : value;
  };

  return {
    no: attr(el, 'No'),
    noInTournament: attrNum(el, 'NoInTournament') ?? 0,
    roundName: attr(el, 'RoundName'),
    roundCode: attr(el, 'RoundCode'),
    roundPhase: attrNum(el, 'RoundPhase'),
    noTeamA: teamNo('NoTeamA'),
    noTeamB: teamNo('NoTeamB'),
    court: attr(el, 'Court'),
    localDate: attr(el, 'LocalDate'),
    localTime: attr(el, 'LocalTime'),
    utcStart: utcStart(el),
    status: attr(el, 'Status'),
    teamAName: attr(el, 'TeamAName'),
    teamBName: attr(el, 'TeamBName'),
    matchPointsA: attrNum(el, 'MatchPointsA'),
    matchPointsB: attrNum(el, 'MatchPointsB'),
    sets,
  };
}
