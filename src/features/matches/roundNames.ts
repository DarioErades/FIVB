const TRANSLATIONS: Array<[RegExp, string]> = [
  [/^Final 1st Place$/i, 'Final (1er puesto)'],
  [/^Final 3rd Place$/i, 'Final (3er puesto)'],
  [/^Semifinals?$/i, 'Semifinales'],
  [/^Quarterfinals?$/i, 'Cuartos de Final'],
  [/^Round of (\d+)$/i, 'Ronda de $1'],
  [/^Round (\d+)$/i, 'Ronda $1'],
  [/^Pool ([A-Z])$/i, 'Grupo $1'],
];

export function translateRoundName(roundName: string): string {
  for (const [pattern, replacement] of TRANSLATIONS) {
    if (pattern.test(roundName)) {
      return roundName.replace(pattern, replacement);
    }
  }
  return roundName;
}
