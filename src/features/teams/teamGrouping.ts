import type { Match, Team } from '../../api/types';

export interface GroupedTeams {
  mainDraw: Team[];
  qualification: Team[];
  reserve: Team[];
  withdrawn: Team[];
}

/** VIS entry type codes observed on live data. */
const ENTRY_TYPE_RESERVE = '4';
const ENTRY_TYPE_QUALIFICATION_WILDCARD = '6';
/** Any non-zero status means the entry withdrew. */
const STATUS_ACTIVE = '0';

/**
 * Splits a tournament's teams the way the entry lists are actually laid
 * out: main draw, qualification, reserves, and withdrawn. VIS doesn't
 * publish which bracket an entry belongs to directly, so this uses the
 * matches actually played (a team seen in a main-draw match is a main-draw
 * team, etc.) and only falls back to the entry type when no matches exist
 * yet (the draw hasn't been published).
 */
export function groupTeamsByEntry(teams: Team[], matches: Match[]): GroupedTeams {
  const playedMainDraw = new Set<string>();
  const playedQualification = new Set<string>();

  for (const match of matches) {
    for (const teamNo of [match.noTeamA, match.noTeamB]) {
      if (!teamNo) continue;
      if (match.roundPhase === 4) playedMainDraw.add(teamNo);
      else if (match.roundPhase === 3) playedQualification.add(teamNo);
    }
  }

  const result: GroupedTeams = { mainDraw: [], qualification: [], reserve: [], withdrawn: [] };

  for (const team of teams) {
    if (team.status !== STATUS_ACTIVE) {
      result.withdrawn.push(team);
      continue;
    }
    if (team.entryType === ENTRY_TYPE_RESERVE) {
      result.reserve.push(team);
      continue;
    }
    if (playedMainDraw.has(team.no)) {
      result.mainDraw.push(team);
    } else if (playedQualification.has(team.no)) {
      result.qualification.push(team);
    } else {
      // No match data yet: qualification wildcards are clearly qualification
      // entries; everything else defaults to the main draw entry list.
      const bucket = team.entryType === ENTRY_TYPE_QUALIFICATION_WILDCARD ? result.qualification : result.mainDraw;
      bucket.push(team);
    }
  }

  const bySeed = (a: Team, b: Team) => (a.positionInEntry ?? Infinity) - (b.positionInEntry ?? Infinity);
  result.mainDraw.sort(bySeed);
  result.qualification.sort(bySeed);
  result.reserve.sort(bySeed);
  result.withdrawn.sort(bySeed);

  return result;
}

/** All active (non-withdrawn) teams, grouped by federation for an "entries by country" view. */
export function groupTeamsByCountry(teams: Team[]): Array<{ federationCode: string; teams: Team[] }> {
  const active = teams.filter((t) => t.status === STATUS_ACTIVE);
  const byCountry = new Map<string, Team[]>();

  for (const team of active) {
    const key = team.federationCode || '—';
    if (!byCountry.has(key)) byCountry.set(key, []);
    byCountry.get(key)!.push(team);
  }

  return [...byCountry.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([federationCode, countryTeams]) => ({
      federationCode,
      teams: [...countryTeams].sort(
        (a, b) => (a.positionInEntry ?? Infinity) - (b.positionInEntry ?? Infinity)
      ),
    }));
}
