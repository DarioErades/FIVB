import type { Tournament, PlayerSummary } from '../../api/types';
import type { TeamRosterEntry } from '../players/careerAdapter';
import { todayIso } from '../tournaments/tournamentStatus';
import { WORLD_RANKING_WINDOW_DAYS, WORLD_RANKING_BEST_RESULTS, daysAgoIso } from './rankingRules';

export type LeaderboardMode = 'global' | 'ranking' | 'entry';

export interface LeaderboardEntry {
  playerNo: string;
  name: string;
  federationCode: string;
  points: number;
  tournamentsPlayed: number;
  bestRank: number | null;
}

export interface LeaderboardFilters {
  mode: LeaderboardMode;
  season: number | null;
  gender: 'all' | 'M' | 'W';
}

interface RawResult {
  points: number;
  rank: number | null;
  tournament: Tournament;
}

/**
 * Aggregates points per player from the raw team roster into one of three
 * views. FIVB does not publish either the Entry or the (12-month) Ranking
 * list through its public API, so 'ranking' and 'entry' here are our own
 * approximation of how those work — not the official numbers — while
 * 'global' is a plain, exact sum of every point a player has ever earned.
 */
export function buildPointsLeaderboard(
  roster: TeamRosterEntry[],
  tournaments: Tournament[],
  players: PlayerSummary[],
  filters: LeaderboardFilters,
  limit = 100,
  today: string = todayIso()
): LeaderboardEntry[] {
  const tournamentByNo = new Map(tournaments.map((t) => [t.no, t]));
  const cutoff = filters.mode === 'global' ? null : daysAgoIso(WORLD_RANKING_WINDOW_DAYS, today);
  const resultsByPlayer = new Map<string, RawResult[]>();

  for (const entry of roster) {
    const tournament = tournamentByNo.get(entry.noTournament);
    if (!tournament) continue;
    if (filters.gender !== 'all' && tournament.gender !== filters.gender) continue;
    if (filters.mode === 'global' && filters.season !== null && tournament.season !== filters.season) continue;
    if (cutoff !== null && tournament.startDate < cutoff) continue;

    const result: RawResult = { points: entry.earnedPoints ?? 0, rank: entry.rank, tournament };
    for (const playerNo of [entry.noPlayer1, entry.noPlayer2]) {
      if (!playerNo) continue;
      if (!resultsByPlayer.has(playerNo)) resultsByPlayer.set(playerNo, []);
      resultsByPlayer.get(playerNo)!.push(result);
    }
  }

  const playerByNo = new Map(players.map((p) => [p.no, p]));

  const entries: LeaderboardEntry[] = [];
  for (const [playerNo, results] of resultsByPlayer) {
    const counted = filters.mode === 'entry'
      ? [...results].sort((a, b) => b.points - a.points).slice(0, WORLD_RANKING_BEST_RESULTS)
      : results;

    const points = counted.reduce((sum, r) => sum + r.points, 0);
    if (points <= 0) continue;

    const ranks = results.map((r) => r.rank).filter((r): r is number => r !== null && r > 0);
    const player = playerByNo.get(playerNo);

    entries.push({
      playerNo,
      name: player ? `${player.firstName} ${player.lastName}`.trim() : `#${playerNo}`,
      federationCode: player?.federationCode ?? '',
      points,
      tournamentsPlayed: filters.mode === 'entry' ? counted.length : results.length,
      bestRank: ranks.length > 0 ? Math.min(...ranks) : null,
    });
  }

  return entries.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name)).slice(0, limit);
}
