/**
 * Spanish players carry two surnames (e.g. "GARCIA LOPEZ") in VIS's single
 * LastName field, unlike most other federations. For compact displays this
 * trims it down to just the first (paternal) surname.
 */
export function primarySurname(lastName: string, federationCode: string | undefined | null): string {
  if (federationCode?.toUpperCase() !== 'ESP') return lastName;
  const words = lastName.trim().split(/\s+/);
  return words.length === 2 ? words[0] : lastName;
}
