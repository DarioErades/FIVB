import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTournaments } from '../tournaments/useTournaments';
import { useTournamentMatches } from '../matches/useTournamentMatches';
import { useTournamentTeams } from '../teams/useTournamentTeams';
import { useFavoriteTournaments } from '../tournaments/useFavoriteTournaments';
import { CATEGORY_BADGE_CLASSES, CATEGORY_LABELS } from '../tournaments/categories';
import { getTournamentStatus, STATUS_LABELS } from '../tournaments/tournamentStatus';
import { findGenderCounterpart } from '../tournaments/genderCounterpart';
import { groupRounds } from '../matches/matchSlots';
import { classifyMainDrawSections } from '../matches/matchSections';
import { normalizeName } from '../players/rfevbAdapter';
import ResultsList from '../matches/ResultsList';
import BracketView from '../matches/BracketView';
import GroupStageView from '../matches/GroupStageView';
import TeamsTable from '../teams/TeamsTable';
import RankingTable from '../teams/RankingTable';
import StateMessage from '../../components/ui/StateMessage';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import { useTituloPagina } from '../../lib/useTituloPagina';
import type { Match, Team } from '../../api/types';

/** VIS round phases: 3 = qualification, 4 = main draw. */
const PHASE_QUALIFICATION = 3;
const PHASE_MAIN_DRAW = 4;

type Tab = 'results' | 'ranking' | 'teams';
type Phase = 'mainDraw' | 'qualification';
type ResultsView = 'list' | 'bracket';
type Section = 'all' | 'pools' | 'bracket' | 'ranking';

const TAB_LABELS: Record<Tab, string> = { results: 'Resultados', ranking: 'Clasificación', teams: 'Equipos' };
const SECTION_LABELS: Record<Section, string> = {
  all: 'Todos',
  pools: 'Fase de grupos',
  bracket: 'Cuadro',
  ranking: 'Rondas de ranking',
};

const STATUS_CLASSES = {
  live: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  upcoming: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  finished: 'bg-slate-500/15 text-slate-400 ring-slate-400/20',
  unknown: 'bg-slate-500/10 text-slate-500 ring-slate-500/20',
} as const;

function ListIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2 4h12M2 8h12M2 12h12" strokeLinecap="round" />
    </svg>
  );
}

function BracketIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2 3h4v4H2zM2 9h4v4H2zM10 6h4v4h-4z" strokeLinejoin="round" />
      <path d="M6 5h2v6h2M8 11V5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FavoriteButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      className="shrink-0 rounded-xl p-2 text-slate-500 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-amber-300"
    >
      <svg
        viewBox="0 0 20 20"
        className={`h-5 w-5 ${active ? 'fill-amber-400 text-amber-400' : 'fill-none text-current'}`}
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M10 2.5l2.36 4.78 5.28.77-3.82 3.72.9 5.26L10 14.6l-4.72 2.43.9-5.26-3.82-3.72 5.28-.77L10 2.5z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function coincideEquipo(equipo: Team | undefined, textoFallback: string, consultaNorm: string): boolean {
  if (normalizeName(textoFallback).includes(consultaNorm)) return true;
  if (!equipo) return false;
  return (
    normalizeName(equipo.player1Name).includes(consultaNorm) ||
    normalizeName(equipo.player2Name).includes(consultaNorm) ||
    equipo.federationCode.toUpperCase().includes(consultaNorm)
  );
}

function coincidePartido(partido: Match, equiposPorNo: Map<string, Team>, consultaNorm: string): boolean {
  return (
    coincideEquipo(equiposPorNo.get(partido.noTeamA), partido.teamAName, consultaNorm) ||
    coincideEquipo(equiposPorNo.get(partido.noTeamB), partido.teamBName, consultaNorm)
  );
}

export default function TournamentDetailPage() {
  const { tournamentNo = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: tournaments } = useTournaments();
  const tournament = tournaments?.find((t) => t.no === tournamentNo);
  const status = tournament ? getTournamentStatus(tournament) : null;
  useTituloPagina(tournament?.title ?? 'Torneo');

  const { data: matches, isLoading: matchesLoading, isError: matchesError, refetch: refetchMatches } =
    useTournamentMatches(tournamentNo, status === 'live');
  const { data: teams, isLoading: teamsLoading, isError: teamsError, refetch: refetchTeams } =
    useTournamentTeams(tournamentNo);
  const { isFavorite, toggleFavorite } = useFavoriteTournaments();

  const tabRaw = searchParams.get('tab');
  const tab: Tab = tabRaw === 'ranking' || tabRaw === 'teams' ? tabRaw : 'results';
  const phase: Phase = searchParams.get('fase') === 'qualification' ? 'qualification' : 'mainDraw';
  const sectionRaw = searchParams.get('seccion');
  const section: Section =
    sectionRaw === 'pools' || sectionRaw === 'bracket' || sectionRaw === 'ranking' ? sectionRaw : 'all';
  const resultsView: ResultsView = searchParams.get('vista') === 'bracket' ? 'bracket' : 'list';
  const busqueda = searchParams.get('q') ?? '';

  const actualizarParametros = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(searchParams);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (!valor) siguiente.delete(clave);
      else siguiente.set(clave, valor);
    }
    setSearchParams(siguiente, { replace: true });
  };

  const genderCounterpart = tournament ? findGenderCounterpart(tournament, tournaments ?? []) : undefined;

  const teamsByNo = useMemo(() => new Map((teams ?? []).map((t) => [t.no, t])), [teams]);
  const busquedaNorm = useMemo(() => normalizeName(busqueda), [busqueda]);

  const phaseMatches = useMemo(() => {
    if (!matches) return [];
    const wanted = phase === 'qualification' ? PHASE_QUALIFICATION : PHASE_MAIN_DRAW;
    return matches.filter((m) => m.roundPhase === wanted);
  }, [matches, phase]);

  const mainDrawGroups = useMemo(() => groupRounds(phaseMatches), [phaseMatches]);
  const mainDrawSections = useMemo(() => classifyMainDrawSections(mainDrawGroups), [mainDrawGroups]);
  const pools = useMemo(
    () => mainDrawGroups.filter((g) => g.isPool).map((g) => ({ code: g.code, name: g.name, matches: g.matches })),
    [mainDrawGroups]
  );
  const bracketMatches = useMemo(
    () => mainDrawGroups.filter((g) => mainDrawSections.get(g.code) === 'bracket').flatMap((g) => g.matches),
    [mainDrawGroups, mainDrawSections]
  );
  const rankingMatches = useMemo(
    () => mainDrawGroups.filter((g) => mainDrawSections.get(g.code) === 'ranking').flatMap((g) => g.matches),
    [mainDrawGroups, mainDrawSections]
  );

  const availableSections = useMemo<Section[]>(() => {
    if (phase !== 'mainDraw') return ['all'];
    const sections: Section[] = ['all'];
    if (pools.length > 0) sections.push('pools');
    if (bracketMatches.length > 0) sections.push('bracket');
    if (rankingMatches.length > 0) sections.push('ranking');
    return sections;
  }, [phase, pools, bracketMatches, rankingMatches]);

  const seccionActiva: Section = availableSections.includes(section) ? section : 'all';
  const partidosBase =
    seccionActiva === 'bracket' ? bracketMatches : seccionActiva === 'ranking' ? rankingMatches : phaseMatches;

  const displayedMatches = useMemo(() => {
    if (!busquedaNorm) return partidosBase;
    return partidosBase.filter((m) => coincidePartido(m, teamsByNo, busquedaNorm));
  }, [partidosBase, teamsByNo, busquedaNorm]);

  const poolsFiltrados = useMemo(() => {
    if (!busquedaNorm) return pools;
    return pools
      .map((pool) => ({
        ...pool,
        matches: pool.matches.filter((m) => coincidePartido(m, teamsByNo, busquedaNorm)),
      }))
      .filter((pool) => pool.matches.length > 0);
  }, [pools, teamsByNo, busquedaNorm]);

  const equiposFiltrados = useMemo(() => {
    if (!teams) return undefined;
    if (!busquedaNorm) return teams;
    return teams.filter((t) => coincideEquipo(t, '', busquedaNorm));
  }, [teams, busquedaNorm]);

  return (
    <div>
      <Link
        to="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-300"
      >
        <span aria-hidden="true">←</span> Volver a torneos
      </Link>

      <div className="mb-7 flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.06] to-transparent p-6 shadow-2xl shadow-black/40">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {tournament && (
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${CATEGORY_BADGE_CLASSES[tournament.category]}`}
              >
                {CATEGORY_LABELS[tournament.category]}
              </span>
            )}
            {status && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_CLASSES[status]}`}
              >
                {status === 'live' && (
                  <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
                {STATUS_LABELS[status]}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {tournament?.title ?? 'Torneo'}
          </h1>
          {tournament && (
            <p className="mt-1.5 text-sm text-slate-500">
              {tournament.countryName} · Temporada {tournament.season} ·{' '}
              {tournament.gender === 'W' ? 'Femenino' : 'Masculino'}
            </p>
          )}
          {genderCounterpart && (
            <Link
              to={`/tournament/${genderCounterpart.no}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
            >
              Ver torneo {genderCounterpart.gender === 'W' ? 'Femenino' : 'Masculino'}
            </Link>
          )}
        </div>
        <FavoriteButton active={isFavorite(tournamentNo)} onClick={() => toggleFavorite(tournamentNo)} />
      </div>

      <div className="mb-5 flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
        {(['results', 'ranking', 'teams'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => actualizarParametros({ tab: t === 'results' ? null : t })}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t
                ? 'bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-lg shadow-fuchsia-500/25'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="relative mb-6 max-w-md">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="6" />
          <path d="M13.5 13.5L17 17" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          placeholder="Filtrar por pareja o país (ej. ESP)..."
          value={busqueda}
          onChange={(e) => actualizarParametros({ q: e.target.value || null })}
          className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2 pl-10 pr-4 text-sm text-slate-100 shadow-lg shadow-black/20 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-500/20"
          aria-label="Filtrar dentro del torneo"
        />
      </div>

      {tab === 'results' && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['mainDraw', 'qualification'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => actualizarParametros({ fase: p === 'mainDraw' ? null : p, seccion: null })}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition ${
                    phase === p
                      ? 'bg-white/10 text-white ring-white/20'
                      : 'bg-transparent text-slate-500 ring-white/10 hover:text-slate-300'
                  }`}
                >
                  {p === 'mainDraw' ? 'Cuadro Principal' : 'Clasificatorio'}
                </button>
              ))}
            </div>

            {seccionActiva !== 'pools' && (
              <ToggleSwitch
                label="Vista de resultados"
                value={resultsView}
                onChange={(v) => actualizarParametros({ vista: v === 'list' ? null : v })}
                options={[
                  { value: 'list', label: 'Lista', icon: <ListIcon /> },
                  { value: 'bracket', label: 'Cuadro', icon: <BracketIcon /> },
                ]}
              />
            )}
          </div>

          {availableSections.length > 1 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {availableSections.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => actualizarParametros({ seccion: s === 'all' ? null : s })}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                    seccionActiva === s
                      ? 'bg-white/10 text-white ring-white/20'
                      : 'bg-transparent text-slate-500 ring-white/[0.07] hover:text-slate-300'
                  }`}
                >
                  {SECTION_LABELS[s]}
                </button>
              ))}
            </div>
          )}

          {matchesLoading && <StateMessage variant="loading">Cargando partidos...</StateMessage>}
          {matchesError && (
            <StateMessage variant="error" onRetry={() => refetchMatches()}>
              No se pudieron cargar los partidos.
            </StateMessage>
          )}
          {matches && seccionActiva === 'pools' && <GroupStageView pools={poolsFiltrados} teamsByNo={teamsByNo} />}
          {matches && seccionActiva !== 'pools' && resultsView === 'bracket' && (
            <BracketView matches={displayedMatches} teamsByNo={teamsByNo} />
          )}
          {matches && seccionActiva !== 'pools' && resultsView === 'list' && (
            <ResultsList matches={displayedMatches} teamsByNo={teamsByNo} />
          )}
        </div>
      )}

      {tab === 'ranking' && (
        <div>
          {teamsLoading && <StateMessage variant="loading">Cargando clasificación...</StateMessage>}
          {teamsError && (
            <StateMessage variant="error" onRetry={() => refetchTeams()}>
              No se pudo cargar la clasificación.
            </StateMessage>
          )}
          {equiposFiltrados && <RankingTable teams={equiposFiltrados} />}
        </div>
      )}

      {tab === 'teams' && (
        <div>
          {teamsLoading && <StateMessage variant="loading">Cargando equipos...</StateMessage>}
          {teamsError && (
            <StateMessage variant="error" onRetry={() => refetchTeams()}>
              No se pudieron cargar los equipos.
            </StateMessage>
          )}
          {equiposFiltrados && <TeamsTable teams={equiposFiltrados} matches={matches ?? []} />}
        </div>
      )}
    </div>
  );
}
