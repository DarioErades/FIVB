const RFEVB_BASE_URL = 'https://intranet.rfevb.com/webservices/rfevbcom/vplaya';

export interface RfevbRankingRow {
  IdPersona: string;
  ApellidosNombre: string;
  Puntos: string;
  PuntosSinFormato: string;
}

/** Searches the RFEVB RNVP (national beach ranking) for a surname. Returns [] when nothing matches. */
export async function fetchRfevbRanking(
  gender: 'M' | 'W',
  buscar: string,
  fechaHasta: string
): Promise<RfevbRankingRow[]> {
  const file = gender === 'W' ? 'vp-ranking-femenino.php' : 'vp-ranking-masculino.php';
  const url = `${RFEVB_BASE_URL}/${file}?fechaHasta=${encodeURIComponent(fechaHasta)}&buscar=${encodeURIComponent(buscar)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`RFEVB ranking request failed: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  try {
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Fetches the raw HTML tournament history table for an RFEVB athlete id. */
export async function fetchRfevbTournamentsHtml(idPersona: string, fechaHasta: string): Promise<string> {
  const url = `${RFEVB_BASE_URL}/vp-torneos-deportista-html.php?IdPersona=${encodeURIComponent(idPersona)}&fechaHasta=${encodeURIComponent(fechaHasta)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`RFEVB tournaments request failed: ${response.status} ${response.statusText}`);
  }
  return response.text();
}
