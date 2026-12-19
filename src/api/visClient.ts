const VIS_BASE_URL = 'https://www.fivb.org/Vis2009/XmlRequest.asmx';

const ERROR_ROOT_TAGS = new Set([
  'BadParameter',
  'BadRequestSyntax',
  'FilterParameterMissing',
  'ParameterMissing',
  'NotInNewFormat',
]);

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
  const requestXml = `<Request Type='${type}' Fields='${fields}'>${filterXml}</Request>`;
  const url = `${VIS_BASE_URL}/${type}?Request=${encodeURIComponent(requestXml)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`VIS API request failed: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;

  if (ERROR_ROOT_TAGS.has(root.tagName)) {
    throw new Error(`VIS API error: ${root.tagName} - ${root.textContent}`);
  }

  return Array.from(root.children);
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
