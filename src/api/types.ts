import type { TournamentCategory } from '../features/tournaments/categories';

export interface Tournament {
  no: string;
  code: string;
  title: string;
  season: number;
  startDate: string;
  endDate: string;
  gender: 'M' | 'W';
  countryName: string;
  category: TournamentCategory;
}

export interface PlayerSummary {
  no: string;
  firstName: string;
  lastName: string;
  federationCode: string;
  gender: 'M' | 'W';
}

export interface PlayerDetail extends PlayerSummary {
  birthdate: string | null;
  birthPlace: string | null;
  birthCountryName: string | null;
  confederationCode: string | null;
  /** Centimeters, converted from VIS's raw micrometer-scaled value. */
  heightCm: number | null;
  /** Kilograms, converted from VIS's raw microgram-scaled value. */
  weightKg: number | null;
  handedness: 'right' | 'left' | null;
  /** Reach heights in centimeters, converted from VIS's raw micrometer-scaled values. */
  spikeReachCm: number | null;
  blockReachCm: number | null;
  jumpReachCm: number | null;
  standingReachCm: number | null;
  olympicSelections: number | null;
  worldChampSelections: number | null;
  otherSelections: number | null;
  photoUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  facebookUrl: string | null;
  webSite: string | null;
}

export interface Team {
  no: string;
  noTournament: string;
  player1No: string;
  player2No: string;
  player1Name: string;
  player2Name: string;
  player1LastName: string;
  player2LastName: string;
  federationCode: string;
  rank: number | null;
  earnedPoints: number | null;
  /** Raw VIS entry type code: 0 direct entry, 1 wildcard, 4 reserve, 6 qualification wildcard. */
  entryType: string;
  /** Raw VIS status code: '0' active, anything else means withdrawn. */
  status: string;
  /** Position in the combined entry list used to seed the draw (not the final bracket seed). */
  positionInEntry: number | null;
  /** The team's actual seed number within its bracket (qualification or main draw), when seeded. */
  seed: number | null;
}

export interface Match {
  no: string;
  noInTournament: number;
  roundName: string;
  /** VIS round code: I/II (qualification), PA–PD (pools), R12, QF, SF, F3, F1. */
  roundCode: string;
  /** VIS round phase: 3 = qualification, 4 = main draw. */
  roundPhase: number | null;
  noTeamA: string;
  noTeamB: string;
  court: string;
  localDate: string;
  localTime: string;
  /** Start instant in UTC (ISO 8601), '' when VIS has no time yet. */
  utcStart?: string;
  /** Raw VIS status: '1' scheduled, '15' finished, anything else in between. */
  status?: string;
  teamAName: string;
  teamBName: string;
  matchPointsA: number | null;
  matchPointsB: number | null;
  sets: { a: number; b: number }[];
}
