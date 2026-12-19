import { visRequest, attr, attrNum } from '../../api/visClient';
import type { PlayerSummary, PlayerDetail } from '../../api/types';

const SUMMARY_FIELDS = 'No FirstName LastName FederationCode Gender';
const DETAIL_FIELDS =
  `${SUMMARY_FIELDS} Birthdate BirthPlace BirthCountryName ConfederationCode Height Weight Handedness ` +
  'BeachHighSpike BeachHighBlock BeachHighJump BeachHighStand ' +
  'BeachNbSelOG BeachNbSelWC BeachNbSelOther ' +
  'PortraitPhotoUri InstagramUrl TwitterUrl FacebookUrl WebSite';
const VIS_BASE_URL = 'https://www.fivb.org/Vis2009/XmlRequest.asmx';

export async function fetchAllPlayerSummaries(): Promise<PlayerSummary[]> {
  const elements = await visRequest('GetPlayerList', SUMMARY_FIELDS);
  return elements.map(parsePlayerSummary);
}

export async function fetchPlayer(playerNo: string): Promise<PlayerDetail> {
  const requestXml = `<Request Type='GetPlayer' No='${playerNo}' Fields='${DETAIL_FIELDS}'/>`;
  const url = `${VIS_BASE_URL}/GetPlayer?Request=${encodeURIComponent(requestXml)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`VIS API request failed: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  return parsePlayerDetail(doc.documentElement);
}

function parsePlayerSummary(el: Element): PlayerSummary {
  return {
    no: attr(el, 'No'),
    firstName: attr(el, 'FirstName'),
    lastName: attr(el, 'LastName'),
    federationCode: attr(el, 'FederationCode'),
    gender: attr(el, 'Gender') === '1' ? 'W' : 'M',
  };
}

function attrOrNull(el: Element, name: string): string | null {
  const value = attr(el, name);
  return value === '' ? null : value;
}

function parseHandedness(el: Element): 'right' | 'left' | null {
  const value = attr(el, 'Handedness');
  if (value === '1') return 'right';
  if (value === '2') return 'left';
  return null;
}

/** VIS stores height/weight/reach as the real-world value (meters or kilograms) scaled by 1e6. */
function attrScaledCm(el: Element, name: string): number | null {
  const raw = attrNum(el, name);
  return raw === null ? null : Math.round(raw / 10000);
}

function attrScaledKg(el: Element, name: string): number | null {
  const raw = attrNum(el, name);
  return raw === null ? null : Math.round(raw / 1000000);
}

function parsePlayerDetail(el: Element): PlayerDetail {
  return {
    ...parsePlayerSummary(el),
    birthdate: attrOrNull(el, 'Birthdate'),
    birthPlace: attrOrNull(el, 'BirthPlace'),
    birthCountryName: attrOrNull(el, 'BirthCountryName'),
    confederationCode: attrOrNull(el, 'ConfederationCode'),
    heightCm: attrScaledCm(el, 'Height'),
    weightKg: attrScaledKg(el, 'Weight'),
    handedness: parseHandedness(el),
    spikeReachCm: attrScaledCm(el, 'BeachHighSpike'),
    blockReachCm: attrScaledCm(el, 'BeachHighBlock'),
    jumpReachCm: attrScaledCm(el, 'BeachHighJump'),
    standingReachCm: attrScaledCm(el, 'BeachHighStand'),
    olympicSelections: attrNum(el, 'BeachNbSelOG'),
    worldChampSelections: attrNum(el, 'BeachNbSelWC'),
    otherSelections: attrNum(el, 'BeachNbSelOther'),
    photoUrl: attrOrNull(el, 'PortraitPhotoUri'),
    instagramUrl: attrOrNull(el, 'InstagramUrl'),
    twitterUrl: attrOrNull(el, 'TwitterUrl'),
    facebookUrl: attrOrNull(el, 'FacebookUrl'),
    webSite: attrOrNull(el, 'WebSite'),
  };
}
