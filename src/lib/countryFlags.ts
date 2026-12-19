/**
 * FIVB federation codes mostly follow the IOC's 3-letter country codes, which diverge from
 * ISO 3166-1 alpha-2/alpha-3 for a number of countries (e.g. GER, NED, SUI). This table maps
 * the FIVB/IOC code to the ISO alpha-2 code needed to build a flag emoji.
 */
const IOC_TO_ISO2: Record<string, string> = {
  AFG: 'AF', ALB: 'AL', ALG: 'DZ', AND: 'AD', ANG: 'AO', ARG: 'AR', ARM: 'AM', ARU: 'AW',
  ASA: 'AS', AUS: 'AU', AUT: 'AT', AZE: 'AZ', BAH: 'BS', BAN: 'BD', BAR: 'BB', BDI: 'BI',
  BEL: 'BE', BEN: 'BJ', BER: 'BM', BHU: 'BT', BIH: 'BA', BIZ: 'BZ', BLR: 'BY', BOL: 'BO',
  BOT: 'BW', BRA: 'BR', BRN: 'BH', BRU: 'BN', BUL: 'BG', BUR: 'BF', CAF: 'CF', CAM: 'KH',
  CAN: 'CA', CAY: 'KY', CGO: 'CG', CHA: 'TD', CHI: 'CL', CHN: 'CN', CIV: 'CI', CMR: 'CM',
  COD: 'CD', COK: 'CK', COL: 'CO', COM: 'KM', CPV: 'CV', CRC: 'CR', CRO: 'HR', CUB: 'CU',
  CYP: 'CY', CZE: 'CZ', DEN: 'DK', DJI: 'DJ', DMA: 'DM', DOM: 'DO', ECU: 'EC', EGY: 'EG',
  ERI: 'ER', ESA: 'SV', ESP: 'ES', EST: 'EE', ETH: 'ET', FIJ: 'FJ', FIN: 'FI', FRA: 'FR',
  FSM: 'FM', GAB: 'GA', GAM: 'GM', GBR: 'GB', GBS: 'GW', GEO: 'GE', GEQ: 'GQ', GER: 'DE',
  GHA: 'GH', GRE: 'GR', GRN: 'GD', GUA: 'GT', GUI: 'GN', GUM: 'GU', GUY: 'GY', HAI: 'HT',
  HKG: 'HK', HON: 'HN', HUN: 'HU', INA: 'ID', IND: 'IN', IRI: 'IR', IRL: 'IE', IRQ: 'IQ',
  ISL: 'IS', ISR: 'IL', ISV: 'VI', ITA: 'IT', IVB: 'VG', JAM: 'JM', JOR: 'JO', JPN: 'JP',
  KAZ: 'KZ', KEN: 'KE', KGZ: 'KG', KIR: 'KI', KOR: 'KR', KOS: 'XK', KSA: 'SA', KUW: 'KW',
  LAO: 'LA', LAT: 'LV', LBA: 'LY', LBN: 'LB', LBR: 'LR', LCA: 'LC', LES: 'LS', LIE: 'LI',
  LTU: 'LT', LUX: 'LU', MAD: 'MG', MAR: 'MA', MAS: 'MY', MAW: 'MW', MDA: 'MD', MDV: 'MV',
  MEX: 'MX', MGL: 'MN', MHL: 'MH', MKD: 'MK', MLI: 'ML', MLT: 'MT', MNE: 'ME', MON: 'MC',
  MOZ: 'MZ', MRI: 'MU', MTN: 'MR', MYA: 'MM', NAM: 'NA', NCA: 'NI', NED: 'NL', NEP: 'NP',
  NGR: 'NG', NIG: 'NE', NOR: 'NO', NRU: 'NR', NZL: 'NZ', OMA: 'OM', PAK: 'PK', PAN: 'PA',
  PAR: 'PY', PER: 'PE', PHI: 'PH', PLE: 'PS', PLW: 'PW', PNG: 'PG', POL: 'PL', POR: 'PT',
  PUR: 'PR', QAT: 'QA', ROU: 'RO', RSA: 'ZA', RUS: 'RU', RWA: 'RW', SAM: 'WS', SEN: 'SN',
  SEY: 'SC', SGP: 'SG', SKN: 'KN', SLE: 'SL', SLO: 'SI', SLV: 'SV', SMR: 'SM', SOL: 'SB',
  SOM: 'SO', SRB: 'RS', SRI: 'LK', SSD: 'SS', STP: 'ST', SUD: 'SD', SUI: 'CH', SUR: 'SR',
  SVK: 'SK', SWE: 'SE', SWZ: 'SZ', SYR: 'SY', TAN: 'TZ', TGA: 'TO', THA: 'TH', TJK: 'TJ',
  TKM: 'TM', TLS: 'TL', TOG: 'TG', TPE: 'TW', TTO: 'TT', TUN: 'TN', TUR: 'TR', TUV: 'TV',
  UAE: 'AE', UGA: 'UG', UKR: 'UA', URU: 'UY', USA: 'US', UZB: 'UZ', VAN: 'VU', VEN: 'VE',
  VIE: 'VN', VIN: 'VC', YEM: 'YE', ZAM: 'ZM', ZIM: 'ZW',
};

/** Builds a Unicode flag emoji from an ISO 3166-1 alpha-2 code (regional indicator symbols). */
function isoToFlagEmoji(iso2: string): string {
  const codePoints = [...iso2.toUpperCase()].map((char) => 0x1f1e6 - 65 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

/** Returns the flag emoji for a FIVB federation code, or undefined if the code is unmapped. */
export function getFederationFlag(federationCode: string | undefined | null): string | undefined {
  if (!federationCode) return undefined;
  const iso2 = IOC_TO_ISO2[federationCode.toUpperCase()];
  return iso2 ? isoToFlagEmoji(iso2) : undefined;
}

let nameToFlag: Map<string, string> | null = null;

/** Builds (once) a map from English country name to flag emoji, derived from IOC_TO_ISO2. */
function getNameToFlagMap(): Map<string, string> {
  if (nameToFlag) return nameToFlag;
  const displayNames = new Intl.DisplayNames(['en'], { type: 'region' });
  nameToFlag = new Map();
  for (const iso2 of new Set(Object.values(IOC_TO_ISO2))) {
    const name = displayNames.of(iso2);
    if (name) nameToFlag.set(name.toLowerCase(), isoToFlagEmoji(iso2));
  }
  return nameToFlag;
}

/** Returns the flag emoji for a VIS tournament country name, or undefined if unmapped. */
export function getCountryFlagByName(countryName: string | undefined | null): string | undefined {
  if (!countryName) return undefined;
  return getNameToFlagMap().get(countryName.trim().toLowerCase());
}
