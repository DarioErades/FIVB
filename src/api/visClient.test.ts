import { describe, test, expect, vi, beforeEach } from 'vitest';
import { visRequest, attr, attrNum } from './visClient';

describe('visRequest', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('parses a successful response into child elements', async () => {
    const xml = `<BeachTournaments NbItems="2"><BeachTournament No="1" Title="A"/><BeachTournament No="2" Title="B"/></BeachTournaments>`;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) }));

    const elements = await visRequest('GetBeachTournamentList', 'No Title');

    expect(elements).toHaveLength(2);
    expect(attr(elements[0], 'Title')).toBe('A');
  });

  test('includes a Filter element with the given attributes', async () => {
    const xml = `<BeachMatches NbItems="0"></BeachMatches>`;
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) });
    vi.stubGlobal('fetch', fetchMock);

    await visRequest('GetBeachMatchList', 'No', { NoTournament: 8940 });

    const calledUrl = fetchMock.mock.calls[0][0] as string;
    const decoded = decodeURIComponent(calledUrl);
    expect(decoded).toContain("<Filter NoTournament='8940'/>");
  });

  test('throws when the HTTP response is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, statusText: 'Server Error' }));
    await expect(visRequest('GetBeachTournamentList', 'No')).rejects.toThrow(/500/);
  });

  test('throws when VIS returns a BadParameter error document', async () => {
    const xml = `<BadParameter id="1002">Type</BadParameter>`;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(xml) }));
    await expect(visRequest('GetBeachPlayer', 'No')).rejects.toThrow(/BadParameter/);
  });
});

describe('attr / attrNum', () => {
  test('attr returns empty string for a missing attribute', () => {
    const el = new DOMParser().parseFromString('<x/>', 'application/xml').documentElement;
    expect(attr(el, 'Missing')).toBe('');
  });

  test('attrNum parses numbers and returns null for empty/missing', () => {
    const el = new DOMParser().parseFromString('<x A="21" B=""/>', 'application/xml').documentElement;
    expect(attrNum(el, 'A')).toBe(21);
    expect(attrNum(el, 'B')).toBeNull();
    expect(attrNum(el, 'C')).toBeNull();
  });
});
