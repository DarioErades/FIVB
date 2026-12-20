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

function aTitulo(valor: string): string {
  return valor
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1))
    .join(' ');
}

function parsearApellidosNombre(crudo: string, gender: 'M' | 'W', idPersona: string): RfevbSearchResult {
  const [apellidosCrudo, nombreCrudo = ''] = crudo.split(',');
  return {
    idPersona,
    lastName: aTitulo(apellidosCrudo.trim()),
    firstName: aTitulo(nombreCrudo.trim()),
    gender,
    points: 0,
  };
}

export async function searchRfevbPlayers(query: string, fechaHasta: string): Promise<RfevbSearchResult[]> {
  const termino = stripDiacritics(query).trim();
  if (termino.length < 2) return [];

  const [masculino, femenino] = await Promise.all([
    fetchRfevbRanking('M', termino, fechaHasta),
    fetchRfevbRanking('W', termino, fechaHasta),
  ]);

  const filas = [
    ...masculino.map((row) => ({ row, gender: 'M' as const })),
    ...femenino.map((row) => ({ row, gender: 'W' as const })),
  ];

  return filas.map(({ row, gender }) => ({
    ...parsearApellidosNombre(row.ApellidosNombre, gender, row.IdPersona),
    points: parseRfevbRankingPoints(row.PuntosSinFormato),
  }));
}

export async function fetchFullRfevbRanking(gender: 'M' | 'W', fechaHasta: string): Promise<RfevbSearchResult[]> {
  const filas = await fetchRfevbRanking(gender, '', fechaHasta);
  return filas.map((row) => ({
    ...parsearApellidosNombre(row.ApellidosNombre, gender, row.IdPersona),
    points: parseRfevbRankingPoints(row.PuntosSinFormato),
  }));
}

// Coincide solo por igualdad exacta o límite de palabra/guion para apellidos compuestos (evita "ANA" vs "ANASTASIA").
function esPrefijoPalabra(largo: string, corto: string): boolean {
  if (!largo.startsWith(corto)) return false;
  const siguiente = largo.charAt(corto.length);
  return siguiente === ' ' || siguiente === '-';
}

function coincideNombre(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length < 2 || b.length < 2) return false;
  return esPrefijoPalabra(a, b) || esPrefijoPalabra(b, a);
}

export interface FivbNameIndexEntry {
  player: PlayerSummary;
  normLastName: string;
  normFirstName: string;
}

export type IndiceEspanolesFivb = Map<string, FivbNameIndexEntry[]>;

function claveBusqueda(genero: 'M' | 'W', apellidoNorm: string): string {
  const primerApellido = apellidoNorm.split(/[\s-]+/)[0] ?? '';
  return `${genero}:${primerApellido}`;
}

export function buildFivbNameIndex(fivbPlayers: PlayerSummary[]): FivbNameIndexEntry[] {
  return fivbPlayers.map((player) => ({
    player,
    normLastName: normalizeName(player.lastName),
    normFirstName: normalizeName(player.firstName),
  }));
}

export function construirIndiceEspanolesFivb(fivbPlayers: PlayerSummary[]): IndiceEspanolesFivb {
  const mapa: IndiceEspanolesFivb = new Map();
  for (const player of fivbPlayers) {
    if (player.federationCode !== 'ESP') continue;
    const normLastName = normalizeName(player.lastName);
    const normFirstName = normalizeName(player.firstName);
    if (!normLastName || !normFirstName) continue;

    const entrada: FivbNameIndexEntry = { player, normLastName, normFirstName };
    const clave = claveBusqueda(player.gender, normLastName);
    const lista = mapa.get(clave);
    if (lista) lista.push(entrada);
    else mapa.set(clave, [entrada]);
  }
  return mapa;
}

export function buscarJugadorFivbEnIndiceEspanol(
  resultado: RfevbSearchResult,
  indiceEspanoles: IndiceEspanolesFivb
): PlayerSummary | null {
  const apellidoObjetivo = normalizeName(resultado.lastName);
  const nombreObjetivo = normalizeName(resultado.firstName);
  if (!apellidoObjetivo || !nombreObjetivo) return null;

  const candidatos = indiceEspanoles.get(claveBusqueda(resultado.gender, apellidoObjetivo));
  if (!candidatos) return null;

  const encontrado = candidatos.find(
    (e) => coincideNombre(e.normLastName, apellidoObjetivo) && coincideNombre(e.normFirstName, nombreObjetivo)
  );
  return encontrado?.player ?? null;
}

export function findMatchingFivbPlayerInIndex(
  result: RfevbSearchResult,
  index: FivbNameIndexEntry[]
): PlayerSummary | null {
  const apellidoObjetivo = normalizeName(result.lastName);
  const nombreObjetivo = normalizeName(result.firstName);
  if (!apellidoObjetivo || !nombreObjetivo) return null;

  const encontrado = index.find(
    (e) =>
      e.player.federationCode === 'ESP' &&
      e.player.gender === result.gender &&
      coincideNombre(e.normLastName, apellidoObjetivo) &&
      coincideNombre(e.normFirstName, nombreObjetivo)
  );
  return encontrado?.player ?? null;
}

export function findMatchingFivbPlayer(
  result: RfevbSearchResult,
  fivbPlayers: PlayerSummary[]
): PlayerSummary | null {
  return buscarJugadorFivbEnIndiceEspanol(result, construirIndiceEspanolesFivb(fivbPlayers));
}

export function matchesKnownFivbPlayer(result: RfevbSearchResult, fivbPlayers: PlayerSummary[]): boolean {
  return findMatchingFivbPlayer(result, fivbPlayers) !== null;
}
