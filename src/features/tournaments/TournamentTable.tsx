import { Link } from 'react-router-dom';
import type { Tournament } from '../../api/types';
import { CATEGORY_LABELS, CATEGORY_BADGE_CLASSES, type TournamentCategory } from './categories';
import { getTournamentStatus, STATUS_LABELS, type TournamentStatus } from './tournamentStatus';
import { getCountryFlagByName } from '../../lib/countryFlags';
import elite16Logo from '../../assets/tournament-tiers/elite16.png';
import challengeLogo from '../../assets/tournament-tiers/challenge.png';
import futureLogo from '../../assets/tournament-tiers/future.png';

const CATEGORY_LOGOS: Partial<Record<TournamentCategory, string>> = {
  Elite16: elite16Logo,
  Challenge: challengeLogo,
  Future: futureLogo,
};

const CATEGORY_FALLBACK_ICONS: Record<TournamentCategory, string> = {
  Elite16: '🏆',
  Challenge: '🥇',
  Future: '🌱',
  NationalTour: '🏳️',
  CEV: '⭐',
  Snow: '❄️',
  Other: '🏐',
};

const STATUS_CLASSES: Record<TournamentStatus, string> = {
  live: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  upcoming: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  finished: 'bg-slate-500/15 text-slate-400 ring-slate-400/20',
  unknown: 'bg-slate-500/10 text-slate-500 ring-slate-500/20',
};

const GENDER_LABELS: Record<Tournament['gender'], string> = { M: 'Masculino', W: 'Femenino' };

const GENDER_BADGE_CLASSES: Record<Tournament['gender'], string> = {
  M: 'bg-sky-400/15 text-sky-300 ring-sky-400/30',
  W: 'bg-fuchsia-400/15 text-fuchsia-300 ring-fuchsia-400/30',
};

function formatRange(startDate: string, endDate: string): string {
  if (!startDate) return 'Fechas por confirmar';
  const start = new Date(`${startDate}T00:00:00`);
  const end = endDate ? new Date(`${endDate}T00:00:00`) : null;
  if (Number.isNaN(start.getTime())) return startDate;

  const day = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short' });
  const full = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });

  if (!end || Number.isNaN(end.getTime())) return full.format(start);
  return `${day.format(start)} – ${full.format(end)}`;
}

function TournamentIcon({ tournament }: { tournament: Tournament }) {
  const logo = CATEGORY_LOGOS[tournament.category];
  const flag = tournament.category === 'NationalTour' ? getCountryFlagByName(tournament.countryName) : undefined;

  if (logo) {
    return (
      <img
        src={logo}
        alt={CATEGORY_LABELS[tournament.category]}
        className="h-14 w-14 shrink-0 object-contain"
      />
    );
  }

  return (
    <span
      className="flex h-14 w-14 shrink-0 items-center justify-center text-4xl"
      title={CATEGORY_LABELS[tournament.category]}
      aria-hidden="true"
    >
      {flag ?? CATEGORY_FALLBACK_ICONS[tournament.category]}
    </span>
  );
}

function StatusPill({ status }: { status: TournamentStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_CLASSES[status]}`}
    >
      {status === 'live' && <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />}
      {STATUS_LABELS[status]}
    </span>
  );
}

interface Props {
  tournaments: Tournament[];
  isFavorite?: (tournamentNo: string) => boolean;
  onToggleFavorite?: (tournamentNo: string) => void;
}

export default function TournamentTable({ tournaments, isFavorite, onToggleFavorite }: Props) {
  if (tournaments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-20 text-center">
        <p className="text-slate-400">Ningún torneo coincide con los filtros.</p>
        <p className="mt-1 text-sm text-slate-600">Prueba a quitar algún filtro o cambiar la búsqueda.</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {tournaments.map((t) => {
        const status = getTournamentStatus(t);
        const favorite = isFavorite?.(t.no) ?? false;
        return (
          <li key={`${t.no}-${t.gender}`}>
            <div className="group flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 shadow-xl shadow-black/30 transition duration-200 hover:-translate-y-0.5 hover:border-fuchsia-400/30 hover:bg-white/[0.05] hover:shadow-2xl hover:shadow-fuchsia-500/10">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(t.no)}
                  aria-pressed={favorite}
                  aria-label={favorite ? `Quitar ${t.title} de favoritos` : `Añadir ${t.title} a favoritos`}
                  className="shrink-0 rounded-lg p-1.5 text-slate-600 transition hover:bg-white/10 hover:text-amber-300"
                >
                  <svg
                    viewBox="0 0 20 20"
                    className={`h-5 w-5 ${favorite ? 'fill-amber-400 text-amber-400' : 'fill-none text-current'}`}
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      d="M10 2.5l2.36 4.78 5.28.77-3.82 3.72.9 5.26L10 14.6l-4.72 2.43.9-5.26-3.82-3.72 5.28-.77L10 2.5z"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}

              <Link to={`/tournament/${t.no}`} className="flex min-w-0 flex-1 items-center gap-4">
                <TournamentIcon tournament={t} />

                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${CATEGORY_BADGE_CLASSES[t.category]}`}
                    >
                      {CATEGORY_LABELS[t.category]}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${GENDER_BADGE_CLASSES[t.gender]}`}
                    >
                      {GENDER_LABELS[t.gender]}
                    </span>
                    <StatusPill status={status} />
                  </div>
                  <h3 className="truncate font-semibold text-slate-100 transition-colors group-hover:text-white">
                    {t.title}
                  </h3>
                  <p className="mt-0.5 truncate text-sm text-slate-500">
                    {t.countryName || 'País por confirmar'} · Temporada {t.season}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-400 sm:hidden">
                    {formatRange(t.startDate, t.endDate)}
                  </p>
                </div>

                <div className="hidden shrink-0 text-right sm:block">
                  <p className="text-sm font-medium text-slate-300">{formatRange(t.startDate, t.endDate)}</p>
                </div>

                <svg
                  className="h-5 w-5 shrink-0 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-fuchsia-400"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <path d="M7.5 4.5l6 5.5-6 5.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
