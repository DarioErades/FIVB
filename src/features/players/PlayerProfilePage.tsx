import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchPlayer } from './playerAdapter';
import { usePlayerCareer } from './usePlayerCareer';
import { usePlayerIndex } from './usePlayerIndex';
import { buildPartnerSummaries } from './careerAdapter';
import { useRfevbData } from './useRfevbData';
import { CATEGORY_BADGE_CLASSES, CATEGORY_LABELS } from '../tournaments/categories';
import { WORLD_RANKING_WINDOW_DAYS, WORLD_RANKING_BEST_RESULTS, daysAgoIso } from '../rankings/rankingRules';
import { todayIso } from '../tournaments/tournamentStatus';
import StateMessage from '../../components/ui/StateMessage';
import { getFederationFlag } from '../../lib/countryFlags';
import type { PlayerDetail } from '../../api/types';

function calculateAge(birthdate: string): number {
  const birth = new Date(birthdate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const hasNotHadBirthdayThisYear =
    now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (hasNotHadBirthdayThisYear) age -= 1;
  return age;
}

function formatBirthdate(birthdate: string): string {
  return new Date(birthdate).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** The FIVB feed sometimes stores just a handle ("@name") instead of a full URL. */
function toSocialUrl(base: string, value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `${base}${value.replace(/^@/, '')}`;
}

function PlayerPhoto({ player }: { player: PlayerDetail }) {
  const [failed, setFailed] = useState(false);
  if (player.photoUrl && !failed) {
    return (
      <img
        src={player.photoUrl}
        alt={`${player.firstName} ${player.lastName}`}
        onError={() => setFailed(true)}
        className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-white/15"
      />
    );
  }
  return (
    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/40 to-cyan-400/25 text-xl font-black text-white ring-1 ring-white/15">
      {`${player.firstName.charAt(0)}${player.lastName.charAt(0)}`.toUpperCase()}
    </span>
  );
}

function rankClasses(rank: number | null): string {
  if (rank === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950';
  if (rank === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900';
  if (rank === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950';
  if (rank === null) return 'bg-white/[0.04] text-slate-600 ring-1 ring-white/10';
  return 'bg-white/[0.06] text-slate-300 ring-1 ring-white/10';
}

function StatCard({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  return (
    <div className={`rounded-xl border border-white/[0.07] bg-white/[0.025] shadow-lg shadow-black/20 ${compact ? 'p-3' : 'p-4'}`}>
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1 font-extrabold text-white ${compact ? 'text-base text-slate-300' : 'text-2xl'}`}>{value}</p>
    </div>
  );
}

export default function PlayerProfilePage() {
  const { playerNo = '' } = useParams();
  const { data: player, isLoading: playerLoading, isError: playerError, refetch } = useQuery({
    queryKey: ['player', playerNo],
    queryFn: () => fetchPlayer(playerNo),
    enabled: Boolean(playerNo),
  });
  const { data: career, isLoading: careerLoading, isError: careerError } = usePlayerCareer(playerNo);
  const rfevb = useRfevbData(player);
  const { data: playerIndex } = usePlayerIndex();

  const partners = useMemo(() => {
    if (!career) return [];
    const summaries = buildPartnerSummaries(career);
    const playerByNo = new Map((playerIndex ?? []).map((p) => [p.no, p]));
    return summaries.map((summary) => ({
      ...summary,
      partner: playerByNo.get(summary.partnerNo) ?? null,
    }));
  }, [career, playerIndex]);

  const stats = useMemo(() => {
    if (!career) return null;
    const totalPoints = career.reduce((sum, e) => sum + (e.earnedPoints ?? 0), 0);

    // FIVB's World Ranking only counts a player's best 8 results from the
    // trailing 365 days, not their full career total.
    const cutoff = daysAgoIso(WORLD_RANKING_WINDOW_DAYS, todayIso());
    const rankingPoints = career
      .filter((e) => e.tournament.startDate >= cutoff)
      .map((e) => e.earnedPoints ?? 0)
      .sort((a, b) => b - a)
      .slice(0, WORLD_RANKING_BEST_RESULTS)
      .reduce((sum, p) => sum + p, 0);

    const ranks = career.map((e) => e.rank).filter((r): r is number => r !== null && r > 0);
    const podiums = ranks.filter((r) => r <= 3).length;
    return {
      tournaments: career.length,
      rankingPoints,
      totalPoints,
      best: ranks.length > 0 ? Math.min(...ranks) : null,
      podiums,
    };
  }, [career]);

  if (playerLoading) return <StateMessage variant="loading">Cargando jugador...</StateMessage>;
  if (playerError || !player) {
    return (
      <StateMessage variant="error" onRetry={() => refetch()}>
        No se pudo cargar este jugador.
      </StateMessage>
    );
  }

  return (
    <div>
      <Link
        to="/players"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-300"
      >
        <span aria-hidden="true">←</span> Volver a jugadores
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.06] to-transparent p-6 shadow-2xl shadow-black/40">
        <PlayerPhoto key={player.no} player={player} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {player.firstName} {player.lastName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span className="rounded bg-white/[0.06] px-2 py-0.5 font-medium text-slate-300">
              {getFederationFlag(player.federationCode) && (
                <span className="mr-1">{getFederationFlag(player.federationCode)}</span>
              )}
              {player.federationCode}
            </span>
            {player.gender === 'W' ? 'Femenino' : 'Masculino'}
            {player.confederationCode && <span>· {player.confederationCode}</span>}
            {player.birthdate && (
              <span>
                · {formatBirthdate(player.birthdate)} ({calculateAge(player.birthdate)} años)
              </span>
            )}
            {(player.birthPlace || player.birthCountryName) && (
              <span>· {[player.birthPlace, player.birthCountryName].filter(Boolean).join(', ')}</span>
            )}
          </p>
          {(player.instagramUrl || player.twitterUrl || player.facebookUrl || player.webSite) && (
            <p className="mt-2 flex flex-wrap gap-3 text-xs">
              {player.instagramUrl && (
                <a
                  href={toSocialUrl('https://instagram.com/', player.instagramUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-500 hover:text-fuchsia-300"
                >
                  Instagram
                </a>
              )}
              {player.twitterUrl && (
                <a
                  href={toSocialUrl('https://twitter.com/', player.twitterUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-500 hover:text-fuchsia-300"
                >
                  Twitter
                </a>
              )}
              {player.facebookUrl && (
                <a
                  href={toSocialUrl('https://facebook.com/', player.facebookUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-500 hover:text-fuchsia-300"
                >
                  Facebook
                </a>
              )}
              {player.webSite && (
                <a
                  href={toSocialUrl('https://', player.webSite)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-500 hover:text-fuchsia-300"
                >
                  Web
                </a>
              )}
            </p>
          )}
        </div>
      </div>

      {stats && (
        <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Torneos" value={String(stats.tournaments)} />
          <StatCard label="Puntos ranking" value={stats.rankingPoints.toLocaleString('es-ES')} />
          <StatCard label="Mejor puesto" value={stats.best !== null ? `${stats.best}º` : '—'} />
          <StatCard label="Podios" value={String(stats.podiums)} />
        </div>
      )}
      {stats && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard compact label="Puntos totales carrera" value={stats.totalPoints.toLocaleString('es-ES')} />
        </div>
      )}

      {(player.heightCm || player.weightKg || player.spikeReachCm || player.blockReachCm || player.jumpReachCm || player.standingReachCm) && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {player.heightCm && <StatCard label="Altura" value={`${player.heightCm} cm`} />}
          {player.weightKg && <StatCard label="Peso" value={`${player.weightKg} kg`} />}
          {player.spikeReachCm && <StatCard label="Alcance de ataque" value={`${player.spikeReachCm} cm`} />}
          {player.blockReachCm && <StatCard label="Alcance de bloqueo" value={`${player.blockReachCm} cm`} />}
          {player.jumpReachCm && <StatCard label="Salto vertical" value={`${player.jumpReachCm} cm`} />}
          {player.standingReachCm && <StatCard label="Alcance parado" value={`${player.standingReachCm} cm`} />}
        </div>
      )}

      {(player.olympicSelections || player.worldChampSelections || player.otherSelections) && (
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {!!player.olympicSelections && <StatCard label="Juegos Olímpicos" value={String(player.olympicSelections)} />}
          {!!player.worldChampSelections && <StatCard label="Campeonatos del Mundo" value={String(player.worldChampSelections)} />}
          {!!player.otherSelections && <StatCard label="Otras selecciones" value={String(player.otherSelections)} />}
        </div>
      )}

      <h2 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
        Historial de torneos
        <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </h2>

      {careerLoading && (
        <StateMessage variant="loading" hint="Se descarga una sola vez y luego queda guardado en tu navegador.">
          Cargando historial...
        </StateMessage>
      )}
      {careerError && <StateMessage variant="error">No se pudo cargar el historial de torneos.</StateMessage>}
      {career && career.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
          No se encontró historial de torneos.
        </div>
      )}

      {career && career.length > 0 && (
        <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
          {career.map((entry, index) => (
            <li
              key={entry.tournament.no}
              className={`flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.04] ${
                index > 0 ? 'border-t border-white/[0.05]' : ''
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${rankClasses(entry.rank)}`}
              >
                {entry.rank !== null ? `${entry.rank}º` : '—'}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/tournament/${entry.tournament.no}`}
                  className="block truncate font-medium text-slate-200 hover:text-fuchsia-300"
                >
                  {entry.tournament.title}
                </Link>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span
                    className={`rounded px-1.5 py-0.5 font-semibold ring-1 ${CATEGORY_BADGE_CLASSES[entry.tournament.category]}`}
                  >
                    {CATEGORY_LABELS[entry.tournament.category]}
                  </span>
                  <span>{entry.tournament.season}</span>
                  <span>·</span>
                  <span className="truncate">{entry.tournament.countryName}</span>
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
                {entry.earnedPoints ?? 0}
                <span className="ml-1 text-xs font-normal text-slate-600">pts</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {partners.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            Parejas
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
          </h2>

          <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
            {partners.map((p, index) => {
              const years = p.firstSeason === p.lastSeason ? `${p.firstSeason}` : `${p.firstSeason}-${p.lastSeason}`;
              const name = p.partner ? `${p.partner.firstName} ${p.partner.lastName}` : `Jugador #${p.partnerNo}`;
              const content = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-slate-200 group-hover:text-white">{name}</span>
                    <span className="block text-xs text-slate-500">{years}</span>
                  </span>
                  <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
                    {p.tournaments}
                    <span className="ml-1 text-xs font-normal text-slate-600">torneos</span>
                  </span>
                </>
              );
              return (
                <li key={p.partnerNo} className={`${index > 0 ? 'border-t border-white/[0.05]' : ''}`}>
                  {p.partner ? (
                    <Link
                      to={`/players/${p.partner.no}`}
                      className="group flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.04]"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 px-4 py-3">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {rfevb.isSpanish && (
        <>
          <h2 className="mb-3 mt-8 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            RFEVB · Vóley playa nacional
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
          </h2>

          {rfevb.rankingLoading && <StateMessage variant="loading">Cargando datos de la RFEVB...</StateMessage>}
          {rfevb.rankingError && <StateMessage variant="error">No se pudo cargar el ranking de la RFEVB.</StateMessage>}

          {!rfevb.rankingLoading && !rfevb.rankingError && !rfevb.ranking && (
            <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-slate-500">
              No se encontró a este jugador en el ranking nacional (RNVP) de la RFEVB.
            </div>
          )}

          {rfevb.ranking && (
            <>
              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard label="Puntos RNVP" value={rfevb.ranking.points.toLocaleString('es-ES')} />
              </div>

              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Torneos nacionales (últimos 365 días)
              </h3>

              {rfevb.tournamentsLoading && <StateMessage variant="loading">Cargando torneos...</StateMessage>}
              {rfevb.tournamentsError && (
                <StateMessage variant="error">No se pudo cargar el historial de torneos de la RFEVB.</StateMessage>
              )}
              {rfevb.tournaments && rfevb.tournaments.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-slate-500">
                  Sin torneos nacionales en los últimos 365 días.
                </div>
              )}

              {rfevb.tournaments && rfevb.tournaments.length > 0 && (
                <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
                  {rfevb.tournaments.map((entry, index) => (
                    <li
                      key={entry.id}
                      className={`flex items-center gap-4 px-4 py-3 ${index > 0 ? 'border-t border-white/[0.05]' : ''}`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${rankClasses(entry.rank)}`}
                      >
                        {entry.rank !== null ? `${entry.rank}º` : '—'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-200">{entry.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {new Date(entry.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {entry.locality && ` · ${entry.locality}`}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-fuchsia-300">
                        {entry.points}
                        <span className="ml-1 text-xs font-normal text-slate-600">pts</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
