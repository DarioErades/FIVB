import type { Match, Team } from '../../api/types';
import { byeResult, type MatchSlots } from './matchSlots';
import TeamSlot from './TeamSlot';
import PossibleRivals from './PossibleRivals';
import { formatMatchDay, formatMatchTime, isLiveMatch } from '../../lib/matchTime';
import LiveBadge from '../../components/ui/LiveBadge';

interface PropiedadesFilaPartido {
  partido: Match;
  huecos?: MatchSlots;
  todosLosPartidos: Match[];
  equiposPorNo?: Map<string, Team>;
  abierto: boolean;
  alAlternar: () => void;
  conBordeSuperior: boolean;
}

export default function FilaPartido({
  partido,
  huecos,
  todosLosPartidos,
  equiposPorNo,
  abierto,
  alAlternar,
  conBordeSuperior,
}: PropiedadesFilaPartido) {
  const bye = byeResult(partido);
  const puntosA = bye ? bye.matchPointsA : partido.matchPointsA;
  const puntosB = bye ? bye.matchPointsB : partido.matchPointsB;
  const sets = bye ? bye.sets : partido.sets;
  const ganoA = (puntosA ?? 0) > (puntosB ?? 0);
  const ganoB = (puntosB ?? 0) > (puntosA ?? 0);
  const jugado = puntosA !== null && puntosB !== null;
  const enDirecto = isLiveMatch(partido);

  function manejarClickFila(evento: React.MouseEvent<HTMLDivElement>) {
    if ((evento.target as HTMLElement).closest('a, button')) return;
    alAlternar();
  }

  return (
    <li
      className={`${conBordeSuperior ? 'border-t border-white/[0.05]' : ''}${
        enDirecto ? ' bg-red-500/[0.07] ring-1 ring-inset ring-red-400/40' : ''
      }`}
    >
      <div
        onClick={manejarClickFila}
        className="flex cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/[0.04]"
      >
        <span
          className="w-8 shrink-0 font-mono text-xs text-slate-600"
          title={`Partido ${partido.noInTournament}`}
        >
          #{partido.noInTournament}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2 sm:truncate">
          <span className="min-w-0 truncate">
            <TeamSlot
              slot={huecos?.a ?? { kind: 'unknown' }}
              team={equiposPorNo?.get(partido.noTeamA)}
              won={ganoA}
            />
          </span>
          <span className="text-xs text-slate-600">vs</span>
          <span className="min-w-0 truncate">
            <TeamSlot
              slot={huecos?.b ?? { kind: 'unknown' }}
              team={equiposPorNo?.get(partido.noTeamB)}
              won={ganoB}
            />
          </span>
        </span>

        {enDirecto && (
          <span className="flex shrink-0 items-center gap-2">
            <LiveBadge />
            {sets.length > 0 && (
              <span className="hidden font-mono text-xs text-red-200/90 sm:inline">
                {sets.map((s) => `${s.a}-${s.b}`).join(' · ')}
              </span>
            )}
          </span>
        )}

        <button
          type="button"
          onClick={alAlternar}
          aria-expanded={abierto}
          aria-label={abierto ? `Ocultar detalle del partido ${partido.noInTournament}` : `Ver detalle del partido ${partido.noInTournament}`}
          className="flex shrink-0 items-center gap-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-fuchsia-500/40"
        >
          {jugado ? (
            <span className="rounded-lg bg-white/[0.06] px-2.5 py-1 font-mono text-sm font-bold text-fuchsia-300 ring-1 ring-white/10">
              {puntosA}
              <span className="text-slate-600">:</span>
              {puntosB}
            </span>
          ) : (
            <span className="rounded-lg bg-white/[0.03] px-2.5 py-1 font-mono text-xs text-slate-500 ring-1 ring-white/[0.06]">
              {formatMatchTime(partido)}
            </span>
          )}
          <svg
            className={`h-3.5 w-3.5 text-slate-500 transition-transform ${abierto ? 'rotate-180' : ''}`}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {abierto && (
        <div className="border-t border-white/[0.05] bg-black/30 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {sets.length > 0 ? (
              sets.map((set, i) => (
                <span
                  key={i}
                  className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-slate-300"
                >
                  {set.a}–{set.b}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-600">Sin detalle de sets</span>
            )}
            <span className="ml-auto text-xs text-slate-500">
              {partido.court && `Pista ${partido.court} · `}
              {formatMatchDay(partido)} {formatMatchTime(partido)}
            </span>
          </div>
          {huecos && (
            <div className="mt-2 space-y-1">
              <PossibleRivals slot={huecos.a} matches={todosLosPartidos} teamsByNo={equiposPorNo} />
              <PossibleRivals slot={huecos.b} matches={todosLosPartidos} teamsByNo={equiposPorNo} />
            </div>
          )}
        </div>
      )}
    </li>
  );
}
