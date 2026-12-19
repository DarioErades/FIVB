import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTournaments } from '../tournaments/useTournaments';
import { useTournamentMatches } from '../matches/useTournamentMatches';
import { useTournamentTeams } from '../teams/useTournamentTeams';
import { useFavoriteTournaments } from '../tournaments/useFavoriteTournaments';
import { CATEGORY_BADGE_CLASSES, CATEGORY_LABELS } from '../tournaments/categories';
import { getTournamentStatus, STATUS_LABELS } from '../tournaments/tournamentStatus';
import { findGenderCounterpart } from '../tournaments/genderCounterpart';
import { groupRounds } from '../matches/matchSlots';
import { classifyMainDrawSections } from '../matches/matchSections';
import ResultsList from '../matches/ResultsList';
import BracketView from '../matches/BracketView';
import GroupStageView from '../matches/GroupStageView';
import TeamsTable from '../teams/TeamsTable';
import RankingTable from '../teams/RankingTable';
import StateMessage from '../../components/ui/StateMessage';
import ToggleSwitch from '../../components/ui/ToggleSwitch';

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

export default function TournamentDetailPage() {
  const { tournamentNo = '' } = useParams();
  const { data: tournaments } = useTournaments();
  const tournament = tournaments?.find((t) => t.no === tournamentNo);
  const status = tournament ? getTournamentStatus(tournament) : null;
  const { data: matches, isLoading: matchesLoading, isError: matchesError, refetch: refetchMatches } =
    useTournamentMatches(tournamentNo, status === 'live');
  const { data: teams, isLoading: teamsLoading, isError: teamsError, refetch: refetchTeams } =
    useTournamentTeams(tournamentNo);
  const { isFavorite, toggleFavorite } = useFavoriteTournaments();

  const [tab, setTab] = useState<Tab>('results');
  const [phase, setPhase] = useState<Phase>('mainDraw');
  const [section, setSection] = useState<Section>('all');
  const [resultsView, setResultsView] = useState<ResultsView>('list');

  const genderCounterpart = tournament ? findGenderCounterpart(tournament, tournaments ?? []) : undefined;

  const phaseMatches = useMemo(() => {
    if (!matches) return [];
    const wanted = phase === 'qualification' ? PHASE_QUALIFICATION : PHASE_MAIN_DRAW;
    return matches.filter((m) => m.roundPhase === wanted);
  }, [matches, phase]);

  // Main-draw rounds bucketed into pools / knockout bracket / other ranking
  // rounds (e.g. "Classification 25-29" placement matches), so each can be
  // shown on its own instead of all mixed together.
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
  const displayedMatches =
    seccionActiva === 'bracket' ? bracketMatches : seccionActiva === 'ranking' ? rankingMatches : phaseMatches;

  // Matches only carry team numbers, so the team list supplies the player links.
  const teamsByNo = useMemo(() => new Map((teams ?? []).map((t) => [t.no, t])), [teams]);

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

      <div className="mb-6 flex gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
        {(['results', 'ranking', 'teams'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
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

      {tab === 'results' && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['mainDraw', 'qualification'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPhase(p);
                    setSection('all');
                  }}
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
                onChange={setResultsView}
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
                  onClick={() => setSection(s)}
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
          {matches && seccionActiva === 'pools' && <GroupStageView pools={pools} teamsByNo={teamsByNo} />}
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
          {teams && <RankingTable teams={teams} />}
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
          {teams && <TeamsTable teams={teams} matches={matches ?? []} />}
        </div>
      )}
    </div>
  );
}
