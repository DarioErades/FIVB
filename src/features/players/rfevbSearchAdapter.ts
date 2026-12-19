import { fetchRfevbRanking } from '../../api/rfevbClient';
import { normalizeName, parseRfevbRankingPoints, stripDiacritics } from './rfevbAdapter';
import type { PlayerSummary } from '../../api/types';

export interface RfevbSearchResult {
  idPersona: string;
  firstName: string;
  lastName: string;
  gender: 'M' | 'W';
  points: number;
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** RFEVB rows look like "APELLIDOS APELLIDOS, NOMBRE" (all caps). */
function parseApellidosNombre(raw: string, gender: 'M' | 'W', idPersona: string): RfevbSearchResult {
  const [lastNameRaw, firstNameRaw = ''] = raw.split(',');
  return {
    idPersona,
    lastName: toTitleCase(lastNameRaw.trim()),
    firstName: toTitleCase(firstNameRaw.trim()),
    gender,
    points: 0,
  };
}

/** Searches the RFEVB RNVP ranking (both genders) for a name query. */
export async function searchRfevbPlayers(query: string, fechaHasta: string): Promise<RfevbSearchResult[]> {
  const term = stripDiacritics(query).trim();
  if (term.length < 2) return [];

  const [masculino, femenino] = await Promise.all([
    fetchRfevbRanking('M', term, fechaHasta),
    fetchRfevbRanking('W', term, fechaHasta),
  ]);

  const rows = [
    ...masculino.map((row) => ({ row, gender: 'M' as const })),
    ...femenino.map((row) => ({ row, gender: 'W' as const })),
  ];

  return rows.map(({ row, gender }) => ({
    ...parseApellidosNombre(row.ApellidosNombre, gender, row.IdPersona),
    points: parseRfevbRankingPoints(row.PuntosSinFormato),
  }));
}

/** Fetches the full RNVP ranking table for one gender (an empty `buscar` returns everyone, already sorted by points desc). */
export async function fetchFullRfevbRanking(gender: 'M' | 'W', fechaHasta: string): Promise<RfevbSearchResult[]> {
  const rows = await fetchRfevbRanking(gender, '', fechaHasta);
  return rows.map((row) => ({
    ...parseApellidosNombre(row.ApellidosNombre, gender, row.IdPersona),
    points: parseRfevbRankingPoints(row.PuntosSinFormato),
  }));
}

/**
 * Loose "same name" check for two already-normalized strings: exact match, or one is a
 * prefix of the other (to tolerate compound-surname formatting differences between the
 * two APIs). Requires both sides non-empty and at least 3 chars so blank/near-blank FIVB
 * records (a handful exist with no name at all) or short coincidental prefixes can't
 * match everything.
 */
function looseNameMatch(a: string, b: string): boolean {
  if (a.length < 3 || b.length < 3) return a === b;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

interface FivbNameIndexEntry {
  player: PlayerSummary;
  normLastName: string;
  normFirstName: string;
}

/**
 * Pre-normalizes the (large, ~130k entry) FIVB player list once so repeated lookups
 * (e.g. one per row of a paginated RNVP table) don't re-run Unicode normalization
 * over the whole list every time.
 */
export function buildFivbNameIndex(fivbPlayers: PlayerSummary[]): FivbNameIndexEntry[] {
  return fivbPlayers.map((player) => ({
    player,
    normLastName: normalizeName(player.lastName),
    normFirstName: normalizeName(player.firstName),
  }));
}

/** Finds the FIVB player (if any) whose name matches this RFEVB result, using a pre-built name index. */
export function findMatchingFivbPlayerInIndex(result: RfevbSearchResult, index: FivbNameIndexEntry[]): PlayerSummary | null {
  const targetLastName = normalizeName(result.lastName);
  const targetFirstName = normalizeName(result.firstName);
  const entry = index.find(
    (e) => looseNameMatch(e.normLastName, targetLastName) && looseNameMatch(e.normFirstName, targetFirstName)
  );
  return entry?.player ?? null;
}

/** Finds the FIVB player (if any) whose name matches this RFEVB result. Builds a throwaway index; prefer buildFivbNameIndex + findMatchingFivbPlayerInIndex for repeated lookups. */
export function findMatchingFivbPlayer(result: RfevbSearchResult, fivbPlayers: PlayerSummary[]): PlayerSummary | null {
  return findMatchingFivbPlayerInIndex(result, buildFivbNameIndex(fivbPlayers));
}

/** True when an RFEVB result's name already matches a player already indexed by the FIVB (avoids duplicate cards). */
export function matchesKnownFivbPlayer(result: RfevbSearchResult, fivbPlayers: PlayerSummary[]): boolean {
  return findMatchingFivbPlayer(result, fivbPlayers) !== null;
}
