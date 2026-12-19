import type { RoundGroup } from './matchSlots';

export type MainDrawSection = 'pools' | 'bracket' | 'ranking';

const ANCHOR_CODES = ['QF', 'SF', 'F1', 'F3'];

/**
 * Canonical bracket sizes actually used by FIVB draws. Verified live: a
 * "Round of 12" can feed a Quarterfinals round of the same size (byes from
 * the pools mean it isn't literally 2x), which breaks the doubling walk
 * below — so an exact match against this fixed set of real bracket sizes is
 * trusted even when the doubling check fails. A placement round like
 * "Classification 25-29" uses a distinct, non-standard code (its number
 * isn't one of these), so it never collides with this set.
 */
const STANDARD_ROUND_OF_CODES = new Set(['R4', 'R8', 'R12', 'R16', 'R24', 'R32', 'R64']);

/**
 * Classifies every main-draw round as pools, the real elimination bracket, or
 * a ranking/classification round (e.g. "Classification 25-29", 5th-8th place
 * playoffs) — using structure, not the round's code or name.
 *
 * VIS round codes are not a reliable signal: the same "Rxx" style prefix is
 * used both for genuine "Round of N" rounds and for classification rounds in
 * different tournament formats, so pattern-matching the code produces false
 * positives. Instead, quarterfinals/semifinals/finals are recognised by their
 * fixed codes (QF/SF/F1/F3 are consistent across every tournament observed),
 * and the bracket is then walked backwards from there: a round belongs to the
 * bracket only if it has exactly twice as many matches as the bracket round
 * immediately after it. Anything that doesn't fit that chain — regardless of
 * its code — is a ranking round.
 */
export function classifyMainDrawSections(groups: RoundGroup[]): Map<string, MainDrawSection> {
  const result = new Map<string, MainDrawSection>();
  const nonPool = groups.filter((g) => !g.isPool);

  for (const group of groups) {
    if (group.isPool) result.set(group.code, 'pools');
  }

  const anchorIndex = nonPool.findIndex((g) => ANCHOR_CODES.includes(g.code.toUpperCase()));

  if (anchorIndex === -1) {
    // No recognisable QF/SF/F1/F3 anywhere — an unusual format. Rather than
    // guess, treat every non-pool round as part of the bracket so a real
    // knockout stage is never hidden.
    for (const group of nonPool) result.set(group.code, 'bracket');
    return result;
  }

  for (const code of ANCHOR_CODES) {
    const group = nonPool.find((g) => g.code.toUpperCase() === code);
    if (group) result.set(group.code, 'bracket');
  }

  // Walk backwards from the earliest known bracket round (QF, else SF, else
  // F1), marking a preceding round as bracket only while sizes keep doubling.
  const earliestKnown =
    nonPool.find((g) => g.code.toUpperCase() === 'QF') ??
    nonPool.find((g) => g.code.toUpperCase() === 'SF') ??
    nonPool.find((g) => g.code.toUpperCase() === 'F1');

  if (earliestKnown) {
    let current = earliestKnown;
    let position = nonPool.indexOf(current);
    while (position > 0) {
      const previous = nonPool[position - 1];
      if (previous.matches.length !== 2 * current.matches.length) break;
      result.set(previous.code, 'bracket');
      current = previous;
      position -= 1;
    }
  }

  for (const group of nonPool) {
    if (!result.has(group.code)) {
      result.set(group.code, STANDARD_ROUND_OF_CODES.has(group.code.toUpperCase()) ? 'bracket' : 'ranking');
    }
  }

  return result;
}
