import { visRequest, attr } from '../../api/visClient';
import { classifyTournament } from './categories';
import type { Tournament } from '../../api/types';

const FIELDS = 'No Title Code Season StartDate EndDateMainDraw Gender CountryName Type';

export async function fetchAllTournaments(): Promise<Tournament[]> {
  const elements = await visRequest('GetBeachTournamentList', FIELDS);
  return elements.map(parseTournament);
}

function parseTournament(el: Element): Tournament {
  const title = attr(el, 'Title');
  return {
    no: attr(el, 'No'),
    code: attr(el, 'Code'),
    title,
    season: Number(attr(el, 'Season')) || 0,
    startDate: attr(el, 'StartDate'),
    endDate: attr(el, 'EndDateMainDraw'),
    gender: attr(el, 'Gender') === '1' ? 'W' : 'M',
    countryName: attr(el, 'CountryName'),
    category: classifyTournament(title, attr(el, 'Type')),
  };
}
