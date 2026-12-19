import { fetchRfevbRanking, fetchRfevbTournamentsHtml } from '../../api/rfevbClient';
import { hoyIso } from '../../lib/fechaLocal';
import type { PlayerDetail } from '../../api/types';

export interface RfevbRanking {
  idPersona: string;
  points: number;
}

export interface RfevbTournamentEntry {
  id: string;
  date: string;
  name: string;
  locality: string;
  rank: number | null;
  points: number;
}

/** Strips accents/diacritics (á→a, ñ→n, ...) without changing case or spacing. */
export function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function normalizeName(value: string): string {
  return stripDiacritics(value)
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** For the RFEVB torneos HTML table, which formats points the Spanish way (dot thousands, comma decimals). */
export function parseSpanishNumber(value: string): number {
  const cleaned = value.trim().replace(/\./g, '').replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * For the RFEVB ranking JSON, whose `Puntos` field is US-formatted (comma thousands,
 * e.g. "6,812") while `PuntosSinFormato` is a plain dot-decimal number ("6812.00") —
 * the two fields use different conventions, so `PuntosSinFormato` is the reliable one.
 */
export function parseRfevbRankingPoints(puntosSinFormato: string): number {
  const parsed = Number(puntosSinFormato);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function todayIsoDate(): string {
  return hoyIso();
}

/** Finds this player's RFEVB athlete id and current RNVP points by matching last name + first name. */
export async function findRfevbRanking(player: PlayerDetail, fechaHasta: string): Promise<RfevbRanking | null> {
  // The RFEVB search endpoint chokes on accented/ñ characters in `buscar` itself
  // (e.g. "jimenez" finds "JIMÉNEZ" but "jiménez" finds nothing), so the query
  // sent over the wire must be plain ASCII even though the matching below keeps accents.
  const surname = stripDiacritics(player.lastName.split(' ')[0]);
  const rows = await fetchRfevbRanking(player.gender, surname, fechaHasta);

  const targetLastName = normalizeName(player.lastName);
  const targetFirstName = normalizeName(player.firstName);

  const match = rows.find((row) => {
    const normalized = normalizeName(row.ApellidosNombre);
    return normalized.startsWith(targetLastName) && normalized.includes(targetFirstName);
  });

  if (!match) return null;
  return { idPersona: match.IdPersona, points: parseRfevbRankingPoints(match.PuntosSinFormato) };
}

export function parseRfevbTournamentsHtml(html: string, sinceDate: Date): RfevbTournamentEntry[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const rows = Array.from(doc.querySelectorAll('tbody tr'));

  return rows
    .map((row): RfevbTournamentEntry | null => {
      const cells = Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() ?? '');
      if (cells.length < 7) return null;
      const [id, date, name, locality, , rankRaw, pointsRaw] = cells;
      const rank = Number(rankRaw);
      return {
        id,
        date,
        name,
        locality,
        rank: Number.isFinite(rank) && rankRaw !== '' ? rank : null,
        points: parseSpanishNumber(pointsRaw),
      };
    })
    .filter((entry): entry is RfevbTournamentEntry => entry !== null && new Date(entry.date) >= sinceDate);
}

export async function fetchRfevbTournamentsLastYear(idPersona: string, fechaHasta: string): Promise<RfevbTournamentEntry[]> {
  const html = await fetchRfevbTournamentsHtml(idPersona, fechaHasta);
  const sinceDate = new Date(fechaHasta);
  sinceDate.setDate(sinceDate.getDate() - 365);
  return parseRfevbTournamentsHtml(html, sinceDate);
}
