import { test, expect, vi } from 'vitest';
import * as visClient from '../../api/visClient';
import { fetchAllPlayerSummaries, fetchPlayer } from './playerAdapter';

function elementsFrom(xml: string): Element[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(doc.documentElement.children);
}

test('fetchAllPlayerSummaries parses the full player list', async () => {
  vi.spyOn(visClient, 'visRequest').mockResolvedValue(
    elementsFrom(`<Players><Player No="182395" FirstName="Gage" LastName="Basey" FederationCode="USA" Gender="0"/></Players>`)
  );

  const players = await fetchAllPlayerSummaries();

  expect(players).toEqual([{ no: '182395', firstName: 'Gage', lastName: 'Basey', federationCode: 'USA', gender: 'M' }]);
});

test('fetchPlayer requests a single player by No', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      text: () =>
        Promise.resolve(`<Player No="182395" FirstName="Gage" LastName="Basey" FederationCode="USA" Gender="0"/>`),
    })
  );

  const player = await fetchPlayer('182395');

  expect(player).toEqual({
    no: '182395',
    firstName: 'Gage',
    lastName: 'Basey',
    federationCode: 'USA',
    gender: 'M',
    birthdate: null,
    birthPlace: null,
    birthCountryName: null,
    confederationCode: null,
    heightCm: null,
    weightKg: null,
    handedness: null,
    spikeReachCm: null,
    blockReachCm: null,
    jumpReachCm: null,
    standingReachCm: null,
    olympicSelections: null,
    worldChampSelections: null,
    otherSelections: null,
    photoUrl: null,
    instagramUrl: null,
    twitterUrl: null,
    facebookUrl: null,
    webSite: null,
  });
});

test('fetchPlayer lanza error si VIS devuelve un documento de error o sin No', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve('<BadParameter id="1002">No</BadParameter>'),
    })
  );
  await expect(fetchPlayer('invalid')).rejects.toThrow(/BadParameter/);
});

test('fetchPlayer parses birth, physical, reach and career detail fields', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      text: () =>
        Promise.resolve(
          '<Player No="143192" FirstName="Anders Berntsen" LastName="Mol" FederationCode="NOR" Gender="0" ' +
            'Birthdate="1997-07-02" BirthPlace="Stord" BirthCountryName="Norway" ConfederationCode="CEV" ' +
            'Height="2010000" Weight="96000000" Handedness="1" ' +
            'BeachHighSpike="3550000" BeachHighBlock="3300000" BeachHighJump="" BeachHighStand="" ' +
            'BeachNbSelOG="1" BeachNbSelWC="2" BeachNbSelOther="5" ' +
            'PortraitPhotoUri="http://www.fivb.org/Vis2009/Images/GetImage.asmx?Type=Player&amp;No=143192" ' +
            'InstagramUrl="" TwitterUrl="" FacebookUrl="" WebSite=""/>'
        ),
    })
  );

  const player = await fetchPlayer('143192');

  expect(player).toMatchObject({
    birthdate: '1997-07-02',
    birthPlace: 'Stord',
    birthCountryName: 'Norway',
    confederationCode: 'CEV',
    heightCm: 201,
    weightKg: 96,
    handedness: 'right',
    spikeReachCm: 355,
    blockReachCm: 330,
    jumpReachCm: null,
    standingReachCm: null,
    olympicSelections: 1,
    worldChampSelections: 2,
    otherSelections: 5,
    photoUrl: 'http://www.fivb.org/Vis2009/Images/GetImage.asmx?Type=Player&No=143192',
  });
});
