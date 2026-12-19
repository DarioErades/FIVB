import type { Match } from '../../api/types';

export type SlotSource =
  | { kind: 'team'; name: string; teamNo: string }
  | { kind: 'winner'; matchNo: number }
  | { kind: 'loser'; matchNo: number }
  | { kind: 'draw' }
  | { kind: 'bye' }
  | { kind: 'unknown' };

/**
 * VIS marks a genuine bye (no opponent will ever be assigned, e.g. a 3-team
 * "modified pool" padded to 6 match slots) with NoTeamA/NoTeamB = '-1',
 * unlike the '0' it uses for "not yet drawn". Those two are not the same
 * thing: a '-1' side never gets a team, so it must never be resolved via the
 * draw/feeder/crossover machinery below.
 */
export function isByeMatch(match: Match): boolean {
  return match.noTeamA === '-1' || match.noTeamB === '-1';
}

export interface MatchSlots {
  a: SlotSource;
  b: SlotSource;
}

export interface RoundGroup {
  code: string;
  name: string;
  isPool: boolean;
  matches: Match[];
}

/** Pool rounds use codes like PA/PB/PC/PD; every other code is a knockout round. */
function isPoolCode(code: string): boolean {
  return /^P[A-Z]?$/i.test(code);
}

/** Groups matches into rounds, ordered by where they sit in the tournament. */
export function groupRounds(matches: Match[]): RoundGroup[] {
  const byCode = new Map<string, Match[]>();
  for (const match of matches) {
    const key = match.roundCode || match.roundName;
    if (!byCode.has(key)) byCode.set(key, []);
    byCode.get(key)!.push(match);
  }

  return [...byCode.entries()]
    .map(([code, list]) => ({
      code,
      name: list[0].roundName,
      isPool: isPoolCode(code),
      matches: [...list].sort((a, b) => a.noInTournament - b.noInTournament),
    }))
    .sort((a, b) => a.matches[0].noInTournament - b.matches[0].noInTournament);
}

/**
 * Works out where each still-undecided team slot comes from.
 *
 * VIS leaves both teams blank until a match is set, and publishes no bracket
 * wiring at all, so this only fills in a slot when the structure makes it
 * certain: the finals always follow the semifinals, a round is fed by the
 * previous one whenever that round has exactly twice as many matches, and
 * within a pool every group of 4 matches is itself a mini-bracket (2 direct
 * pairings, then a winner-take-all match and a loser-placement match sharing
 * the same round code). Anything else stays 'unknown' rather than guessed at.
 */
export function resolveMatchSlots(matches: Match[]): Map<string, MatchSlots> {
  const groups = groupRounds(matches);
  const knockout = groups.filter((g) => !g.isPool);
  const byCode = new Map(groups.map((g) => [g.code.toUpperCase(), g]));

  const result = new Map<string, MatchSlots>();

  for (const group of groups) {
    const feeder = findFeeder(group, knockout, byCode);
    // Only the opening knockout round is filled straight from the draw / pool
    // standings; a later round we cannot wire up stays undefined.
    const fromDraw = group.isPool || group === knockout[0];

    group.matches.forEach((match, index) => {
      if (isByeMatch(match)) {
        result.set(match.no, {
          a: match.noTeamA === '-1' ? { kind: 'bye' } : resolveSlot(match.teamAName, match.noTeamA, null, index, 0, false, null),
          b: match.noTeamB === '-1' ? { kind: 'bye' } : resolveSlot(match.teamBName, match.noTeamB, null, index, 1, false, null),
        });
        return;
      }

      const poolFeedA = group.isPool ? poolCrossoverFeed(group, index, 0) : null;
      const poolFeedB = group.isPool ? poolCrossoverFeed(group, index, 1) : null;
      result.set(match.no, {
        a: resolveSlot(match.teamAName, match.noTeamA, feeder, index, 0, fromDraw, poolFeedA),
        b: resolveSlot(match.teamBName, match.noTeamB, feeder, index, 1, fromDraw, poolFeedB),
      });
    });
  }

  return result;
}

/**
 * Pools aren't always round robin — some are mini single-elimination brackets
 * sharing one round code, so this can't be told apart by code the way SF/F1/F3
 * can. Two shapes are known:
 *
 * - Groups of 4: the first two matches pair known teams directly, the third
 *   takes the two winners, and the fourth takes the two losers.
 * - Groups of 3: a bye seed plays the round-1 match twice more — once against
 *   its loser (for the lower pool ranks), once against its winner (for the
 *   top ranks). VIS always puts the bye seed in NoTeamB/TeamBName (given
 *   directly, even before that seed is itself assigned a team) and the
 *   round-1 result in NoTeamA/TeamAName, so only side A is ever derived here.
 */
function poolCrossoverFeed(group: RoundGroup, index: number, side: 0 | 1): SlotSource | null {
  const size = group.matches.length;

  if (size % 4 === 0) {
    const quadStart = index - (index % 4);
    const posInQuad = index - quadStart;
    if (posInQuad < 2) return null;

    const source = group.matches[quadStart + side];
    if (!source) return null;
    return posInQuad === 2
      ? { kind: 'winner', matchNo: source.noInTournament }
      : { kind: 'loser', matchNo: source.noInTournament };
  }

  if (size % 3 === 0) {
    const tripleStart = index - (index % 3);
    const posInTriple = index - tripleStart;
    if (posInTriple === 0 || side !== 0) return null;

    const source = group.matches[tripleStart];
    if (!source) return null;
    return posInTriple === 1
      ? { kind: 'loser', matchNo: source.noInTournament }
      : { kind: 'winner', matchNo: source.noInTournament };
  }

  return null;
}

interface Feeder {
  group: RoundGroup;
  takeLoser: boolean;
}

function findFeeder(
  group: RoundGroup,
  knockout: RoundGroup[],
  byCode: Map<string, RoundGroup>
): Feeder | null {
  if (group.isPool) return null;

  const code = group.code.toUpperCase();
  // Both finals are played off the semifinals, so neither follows the round
  // that simply precedes it in match order.
  if (code === 'F1' || code === 'F3') {
    const semifinals = byCode.get('SF');
    if (semifinals && semifinals.matches.length === 2 * group.matches.length) {
      return { group: semifinals, takeLoser: code === 'F3' };
    }
    return null;
  }

  const position = knockout.indexOf(group);
  const previous = position > 0 ? knockout[position - 1] : null;
  if (!previous) return null;
  if (previous.matches.length !== 2 * group.matches.length) return null;
  return { group: previous, takeLoser: false };
}

function resolveSlot(
  teamName: string,
  teamNo: string,
  feeder: Feeder | null,
  matchIndex: number,
  side: 0 | 1,
  fromDraw: boolean,
  poolFeed: SlotSource | null = null
): SlotSource {
  if (teamName) return { kind: 'team', name: teamName, teamNo };

  if (feeder) {
    const source = feeder.group.matches[matchIndex * 2 + side];
    if (!source) return { kind: 'unknown' };
    return feeder.takeLoser
      ? { kind: 'loser', matchNo: source.noInTournament }
      : { kind: 'winner', matchNo: source.noInTournament };
  }

  if (poolFeed) return poolFeed;

  return fromDraw ? { kind: 'draw' } : { kind: 'unknown' };
}

export function describeSlot(slot: SlotSource): string {
  switch (slot.kind) {
    case 'team':
      return slot.name;
    case 'winner':
      return `Ganador del partido ${slot.matchNo}`;
    case 'loser':
      return `Perdedor del partido ${slot.matchNo}`;
    case 'draw':
      return 'Sorteo';
    case 'bye':
      return 'Bye';
    default:
      return 'Por definir';
  }
}

/**
 * A bye is decided the moment it appears — there is no opponent coming, so
 * unlike a normal pending match it should be shown as a finished 2-0
 * walkover (21-0, 21-0) rather than VIS's literal 0-0 / no sets.
 */
export function byeResult(match: Match): { matchPointsA: number; matchPointsB: number; sets: { a: number; b: number }[] } | null {
  if (match.noTeamB === '-1' && match.noTeamA !== '-1') {
    return { matchPointsA: 2, matchPointsB: 0, sets: [{ a: 21, b: 0 }, { a: 21, b: 0 }] };
  }
  if (match.noTeamA === '-1' && match.noTeamB !== '-1') {
    return { matchPointsA: 0, matchPointsB: 2, sets: [{ a: 0, b: 21 }, { a: 0, b: 21 }] };
  }
  return null;
}
