import Select from '../../components/ui/Select';
import { ALL_CATEGORIES, CATEGORY_LABELS, type TournamentCategory } from './categories';
import { STATUS_LABELS } from './tournamentStatus';
import type { TournamentFilterState } from './filterTournaments';

interface Props {
  seasons: number[];
  value: TournamentFilterState;
  onChange: (next: TournamentFilterState) => void;
  soloFavoritos?: boolean;
  alCambiarSoloFavoritos?: (activo: boolean) => void;
  cantidadFavoritos?: number;
  hayFiltrosActivos?: boolean;
  alLimpiar?: () => void;
}

export default function TournamentFilters({
  seasons,
  value,
  onChange,
  soloFavoritos = false,
  alCambiarSoloFavoritos,
  cantidadFavoritos = 0,
  hayFiltrosActivos = false,
  alLimpiar,
}: Props) {
  function toggleCategory(category: TournamentCategory) {
    const next = value.categories.includes(category)
      ? value.categories.filter((c) => c !== category)
      : [...value.categories, category];
    onChange({ ...value, categories: next });
  }

  return (
    <div className="mb-7 flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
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
            placeholder="Buscar torneo o país..."
            value={value.search}
            onChange={(e) => onChange({ ...value, search: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-slate-100 shadow-lg shadow-black/20 outline-none transition placeholder:text-slate-500 hover:border-white/20 focus:border-fuchsia-400/60 focus:ring-2 focus:ring-fuchsia-500/20"
            aria-label="Buscar torneos"
          />
        </div>

        <Select
          label="Temporada"
          value={value.seasons[0] !== undefined ? String(value.seasons[0]) : ''}
          onChange={(v) => onChange({ ...value, seasons: v ? [Number(v)] : [] })}
          options={[
            { value: '', label: 'Todas las temporadas' },
            ...seasons.map((s) => ({ value: String(s), label: String(s) })),
          ]}
        />

        <Select
          label="Género"
          value={value.gender}
          onChange={(v) => onChange({ ...value, gender: v as TournamentFilterState['gender'] })}
          options={[
            { value: 'all', label: 'Todos los géneros' },
            { value: 'M', label: 'Masculino' },
            { value: 'W', label: 'Femenino' },
          ]}
        />

        <Select
          label="Estado"
          value={value.status}
          onChange={(v) => onChange({ ...value, status: v as TournamentFilterState['status'] })}
          options={[
            { value: 'all', label: 'Cualquier estado' },
            { value: 'live', label: STATUS_LABELS.live },
            { value: 'upcoming', label: STATUS_LABELS.upcoming },
            { value: 'finished', label: STATUS_LABELS.finished },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {alCambiarSoloFavoritos && (cantidadFavoritos > 0 || soloFavoritos) && (
          <button
            type="button"
            onClick={() => alCambiarSoloFavoritos(!soloFavoritos)}
            aria-pressed={soloFavoritos}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition ${
              soloFavoritos
                ? 'bg-amber-400/20 text-amber-200 ring-amber-400/50 shadow-lg shadow-amber-500/15'
                : 'bg-white/[0.03] text-slate-400 ring-white/10 hover:bg-white/[0.07] hover:text-amber-200'
            }`}
          >
            <span aria-hidden="true">★</span>
            Favoritos ({cantidadFavoritos})
          </button>
        )}

        {ALL_CATEGORIES.map((category) => {
          const active = value.categories.includes(category);
          return (
            <button
              key={category}
              type="button"
              onClick={() => toggleCategory(category)}
              aria-pressed={active}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition ${
                active
                  ? 'bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white ring-fuchsia-400/50 shadow-lg shadow-fuchsia-500/25'
                  : 'bg-white/[0.03] text-slate-400 ring-white/10 hover:bg-white/[0.07] hover:text-slate-200'
              }`}
            >
              {CATEGORY_LABELS[category]}
            </button>
          );
        })}

        {hayFiltrosActivos && alLimpiar && (
          <button
            type="button"
            onClick={alLimpiar}
            className="ml-auto rounded-full px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
          >
            Limpiar filtros
          </button>
        )}
      </div>
    </div>
  );
}
