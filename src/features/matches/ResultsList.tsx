import { useState } from 'react';
import type { Match, Team } from '../../api/types';
import { translateRoundName } from './roundNames';
import { groupRounds, resolveMatchSlots } from './matchSlots';
import FilaPartido from './FilaPartido';

interface Props {
  matches: Match[];
  teamsByNo?: Map<string, Team>;
}

export default function ResultsList({ matches, teamsByNo }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        Todavía no hay partidos disponibles.
      </div>
    );
  }

  const slots = resolveMatchSlots(matches);

  return (
    <div className="space-y-7">
      {groupRounds(matches).map((group) => (
        <section key={group.code}>
          <h3 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
            {translateRoundName(group.name)}
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
          </h3>
          <ul className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] shadow-xl shadow-black/30">
            {group.matches.map((match, index) => (
              <FilaPartido
                key={match.no}
                partido={match}
                huecos={slots.get(match.no)}
                todosLosPartidos={matches}
                equiposPorNo={teamsByNo}
                abierto={expanded === match.no}
                alAlternar={() => setExpanded(expanded === match.no ? null : match.no)}
                conBordeSuperior={index > 0}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
