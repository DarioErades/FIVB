import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Match, Team } from '../../api/types';
import { groupTeamsByEntry, groupTeamsByCountry } from './teamGrouping';
import { getFederationFlag } from '../../lib/countryFlags';
import SeedTag from '../../components/ui/SeedTag';

interface Props {
  teams: Team[];
  matches: Match[];
}

const ENTRY_TAGS: Record<string, string> = {
  '1': 'WC',
  '6': 'QWC',
};

function TeamName({ team }: { team: Team }) {
  const tag = ENTRY_TAGS[team.entryType];
  return (
    <span className="text-sm">
      <Link to={`/players/${team.player1No}`} className="font-medium text-slate-200 hover:text-fuchsia-300">
        {team.player1Name}
      </Link>
      <span className="mx-1.5 text-slate-600">/</span>
      <Link to={`/players/${team.player2No}`} className="font-medium text-slate-200 hover:text-fuchsia-300">
        {team.player2Name}
      </Link>
      <SeedTag seed={team.seed} />
      {tag && (
        <span className="ml-1.5 rounded bg-white/[0.06] px-1 py-0.5 align-middle text-[10px] font-semibold text-slate-400">
          {tag}
        </span>
      )}
    </span>
  );
}

function TeamGrid({ teams }: { teams: Team[] }) {
  if (teams.length === 0) return <p className="py-4 text-sm text-slate-600">Ninguno.</p>;

  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {teams.map((team) => (
        <li
          key={team.no}
          className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 shadow-lg shadow-black/20 transition hover:border-white/15 hover:bg-white/[0.05]"
        >
          <div className="flex items-center justify-between gap-2">
            <TeamName team={team} />
            {team.positionInEntry !== null && (
              <span className="shrink-0 font-mono text-xs text-slate-600">Nº {team.positionInEntry}</span>
            )}
          </div>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-medium text-slate-400">
              {getFederationFlag(team.federationCode) && (
                <span className="mr-1">{getFederationFlag(team.federationCode)}</span>
              )}
              {team.federationCode}
            </span>
            {team.rank !== null && <span>{team.rank}º puesto</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
        {title}
        <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
      </h3>
      {children}
    </section>
  );
}

export default function TeamsTable({ teams, matches }: Props) {
  if (teams.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-slate-500">
        No hay equipos inscritos.
      </div>
    );
  }

  const { mainDraw, qualification, reserve, withdrawn } = groupTeamsByEntry(teams, matches);
  const byCountry = groupTeamsByCountry(teams);

  return (
    <div>
      <Section title="Equipos · Cuadro Principal">
        <TeamGrid teams={mainDraw} />
      </Section>

      {qualification.length > 0 && (
        <Section title="Equipos · Clasificatorio">
          <TeamGrid teams={qualification} />
        </Section>
      )}

      {reserve.length > 0 && (
        <Section title="Equipos de Reserva">
          <TeamGrid teams={reserve} />
        </Section>
      )}

      <Section title="Inscripciones por País">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {byCountry.map(({ federationCode, teams: countryTeams }) => (
            <li
              key={federationCode}
              className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 shadow-lg shadow-black/20"
            >
              <p className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>
                  {getFederationFlag(federationCode) && (
                    <span className="mr-1">{getFederationFlag(federationCode)}</span>
                  )}
                  {federationCode}
                </span>
                <span className="text-slate-600">{countryTeams.length}</span>
              </p>
              <ul className="space-y-1">
                {countryTeams.map((team) => (
                  <li key={team.no} className="text-xs">
                    <TeamName team={team} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      {withdrawn.length > 0 && (
        <Section title="Equipos Retirados">
          <TeamGrid teams={withdrawn} />
        </Section>
      )}
    </div>
  );
}
