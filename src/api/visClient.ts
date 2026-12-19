const VIS_BASE_URL = 'https://www.fivb.org/Vis2009/XmlRequest.asmx';

const ERROR_ROOT_TAGS = new Set([
  'BadParameter',
  'BadRequestSyntax',
  'FilterParameterMissing',
  'ParameterMissing',
  'NotInNewFormat',
  'NoData',
  'parsererror',
]);

export function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function ejecutarPeticionVis(type: string, requestXml: string): Promise<Element> {
  const url = `${VIS_BASE_URL}/${type}?Request=${encodeURIComponent(requestXml)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`VIS API request failed: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;

  if (!root || ERROR_ROOT_TAGS.has(root.tagName) || doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error(`VIS API error: ${root?.tagName ?? 'Empty'} - ${root?.textContent ?? ''}`);
  }

  return root;
}

export async function visRequest(
  type: string,
  fields: string,
  filter?: Record<string, string | number>
): Promise<Element[]> {
  const filterXml = filter
    ? `<Filter ${Object.entries(filter)
        .map(([key, value]) => `${key}='${escapeXmlAttr(String(value))}'`)
        .join(' ')}/>`
    : '';
  const requestXml = `<Request Type='${escapeXmlAttr(type)}' Fields='${escapeXmlAttr(fields)}'>${filterXml}</Request>`;
  const root = await ejecutarPeticionVis(type, requestXml);
  return Array.from(root.children);
}

export async function visRequestElement(
  type: string,
  fields: string,
  atributos: Record<string, string | number>
): Promise<Element> {
  const attrsXml = Object.entries(atributos)
    .map(([clave, valor]) => `${clave}='${escapeXmlAttr(String(valor))}'`)
    .join(' ');
  const requestXml = `<Request Type='${escapeXmlAttr(type)}' ${attrsXml} Fields='${escapeXmlAttr(fields)}'/>`;
  return ejecutarPeticionVis(type, requestXml);
}

export function attr(el: Element, name: string): string {
  return el.getAttribute(name) ?? '';
}

export function attrNum(el: Element, name: string): number | null {
  const value = el.getAttribute(name);
  if (value === null || value === '') return null;
  const num = Number(value);
  return Number.isNaN(num) ? null : num;
}
