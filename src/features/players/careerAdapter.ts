import { visRequest, attr, attrNum } from '../../api/visClient';
import type { Tournament } from '../../api/types';

export interface TeamRosterEntry {
  noTournament: string;
  noPlayer1: string;
  noPlayer2: string;
  rank: number | null;
  earnedPoints: number | null;
}

export interface CareerEntry {
  tournament: Tournament;
  partnerNo: string;
  rank: number | null;
  earnedPoints: number | null;
}

export async function fetchAllTeamRosterEntries(): Promise<TeamRosterEntry[]> {
  const elements = await visRequest('GetBeachTeamList', 'No NoTournament NoPlayer1 NoPlayer2 Rank EarnedPointsTeam');
  return elements.map((el) => ({
    noTournament: attr(el, 'NoTournament'),
    noPlayer1: attr(el, 'NoPlayer1'),
    noPlayer2: attr(el, 'NoPlayer2'),
    rank: attrNum(el, 'Rank'),
    earnedPoints: attrNum(el, 'EarnedPointsTeam'),
  }));
}

export interface PartnerSummary {
  partnerNo: string;
  tournaments: number;
  firstSeason: number;
  lastSeason: number;
}

/** Groups a player's career entries by partner, counting shared tournaments and the season span. */
export function buildPartnerSummaries(career: CareerEntry[]): PartnerSummary[] {
  const byPartner = new Map<string, { tournaments: number; firstSeason: number; lastSeason: number }>();

  for (const entry of career) {
    const seasons = entry.tournament.season;
    const existing = byPartner.get(entry.partnerNo);
    if (existing) {
      existing.tournaments += 1;
      existing.firstSeason = Math.min(existing.firstSeason, seasons);
      existing.lastSeason = Math.max(existing.lastSeason, seasons);
    } else {
      byPartner.set(entry.partnerNo, { tournaments: 1, firstSeason: seasons, lastSeason: seasons });
    }
  }

  return Array.from(byPartner.entries())
    .map(([partnerNo, stats]) => ({ partnerNo, ...stats }))
    .sort((a, b) => b.tournaments - a.tournaments);
}

export function getPlayerCareerEntries(
  playerNo: string,
  roster: TeamRosterEntry[],
  tournaments: Tournament[]
): CareerEntry[] {
  const tournamentByNo = new Map(tournaments.map((t) => [t.no, t]));

  const entries: CareerEntry[] = [];
  for (const entry of roster) {
    let partnerNo: string | null = null;
    if (entry.noPlayer1 === playerNo) partnerNo = entry.noPlayer2;
    else if (entry.noPlayer2 === playerNo) partnerNo = entry.noPlayer1;
    if (partnerNo === null) continue;

    const tournament = tournamentByNo.get(entry.noTournament);
    if (!tournament) continue;

    entries.push({ tournament, partnerNo, rank: entry.rank, earnedPoints: entry.earnedPoints });
  }

  return entries.sort((a, b) => {
    const fechaDiff = (b.tournament.startDate || '').localeCompare(a.tournament.startDate || '');
    if (fechaDiff !== 0) return fechaDiff;
    return b.tournament.season - a.tournament.season;
  });
}
