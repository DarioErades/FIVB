import type { Match } from '../api/types';

const LIVE_WINDOW_MS = 3 * 60 * 60 * 1000;
const STATUS_SCHEDULED = '1';
const STATUS_FINISHED = '15';

function start(match: Match): number | null {
  const t = match.utcStart ? Date.parse(match.utcStart) : NaN;
  return Number.isNaN(t) ? null : t;
}

/** Hora del partido en la zona horaria del navegador; si VIS no da hora UTC, la local del torneo. */
export function formatMatchTime(match: Match): string {
  const t = start(match);
  if (t === null) return match.localTime?.slice(0, 5) || '—';
  return new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

export function formatMatchDay(match: Match): string {
  const t = start(match);
  if (t === null) return match.localDate;
  return new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

/**
 * En directo = no finalizado, con los dos equipos conocidos y ya empezado.
 * Un estado intermedio (ni programado ni finalizado, p. ej. 5 o 7) cuenta como
 * en juego sin límite de tiempo; si VIS aún lo marca "programado", se usa la
 * hora de inicio (ventana de 3 h).
 */
export function isLiveMatch(match: Match, now: number = Date.now()): boolean {
  const t = start(match);
  if (t === null || t > now || match.status === STATUS_FINISHED) return false;
  if (!match.noTeamA || !match.noTeamB || match.noTeamA === '-1' || match.noTeamB === '-1') return false;
  const inProgress = Boolean(match.status) && match.status !== STATUS_SCHEDULED;
  return inProgress || now - t <= LIVE_WINDOW_MS;
}
