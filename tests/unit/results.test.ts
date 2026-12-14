/** Choosing and ordering results for a need and a municipality (src/lib/results.ts). */
import { describe, expect, it } from 'vitest';
import geo from '../../data/geo/concelhos.json';
import type { Resource } from '../../src/lib/data/schema';
import { cardFacts, hasNoLocal, selectResults, timeZoneOf } from '../../src/lib/results';

// Real municipality codes, chosen to test local, regional (NUTS III) and district matches.
const places = geo.concelhos;
const GAIA = '1317';
const PORTO = '1312';
const ESPINHO = '0107'; // Aveiro district, same NUTS III (AMP) as Gaia
const LISBOA = '1106';
const PONTA_DELGADA = places.find((p) => p.name === 'Ponta Delgada')!.code;

/** Test-only records: names and numbers are obviously fictional. */
function r(id: string, over: Partial<Resource> = {}): Resource {
  return {
    id,
    name: id,
    shortDescription: 'Recurso fictício para testes.',
    provider: { name: 'Teste', type: 'outro' },
    categories: ['alimentacao'],
    scope: 'nacional',
    channels: [{ type: 'phone', number: '211111111', free: true, hours: 'desconhecido' }],
    cost: 'gratuito',
    emergency: false,
    available24h: false,
    sources: [],
    verification: { status: 'verificado' },
    ...over,
  } as Resource;
}

/** The fictional records the tests choose from. */
const data: Resource[] = [
  r('nacional-comida'),
  r('linha-24h', { categories: ['alimentacao', 'protecao'], available24h: true }),
  r('cantina-gaia', { scope: 'concelhio', locations: [{ concelho: GAIA }] }),
  r('cantina-porto', { scope: 'concelhio', locations: [{ concelho: PORTO }] }),
  r('rede-amp', { scope: 'regional', locations: [{ concelho: ESPINHO }] }),
  r('distrito-porto', { scope: 'distrital', locations: [{ concelho: PORTO }] }),
  r('casa-gaia', {
    categories: ['habitacao'],
    scope: 'concelhio',
    locations: [{ concelho: GAIA }],
  }),
];

/** The results for a choice, as "group:id" strings that are easy to compare. */
const ids = (sel: Parameters<typeof selectResults>[2]) =>
  selectResults(data, places, sel).map((x) => `${x.group}:${x.resource.id}`);

describe('selectResults', () => {
  it('orders 24h first, then local, regional and national', () => {
    expect(ids({ category: 'alimentacao', concelho: GAIA })).toEqual([
      'now:linha-24h',
      'local:cantina-gaia',
      'regional:distrito-porto',
      'regional:rede-amp',
      'national:nacional-comida',
    ]);
  });

  it('never mixes in other municipalities', () => {
    const list = ids({ category: 'alimentacao', concelho: GAIA });
    expect(list.join()).not.toContain('cantina-porto');
  });

  it('matches regional resources by NUTS III and district resources by district', () => {
    // Espinho is in Aveiro district but in the Porto metro area (NUTS III).
    expect(ids({ category: 'alimentacao', concelho: ESPINHO })).toEqual([
      'now:linha-24h',
      'regional:rede-amp',
      'national:nacional-comida',
    ]);
  });

  it('shows only national resources when the place is not given', () => {
    expect(ids({ category: 'alimentacao' })).toEqual(['now:linha-24h', 'national:nacional-comida']);
  });

  it('"outra" means any need', () => {
    expect(ids({ category: 'outra', concelho: GAIA })).toContain('local:casa-gaia');
  });

  it('filters by need', () => {
    expect(ids({ category: 'protecao', concelho: GAIA })).toEqual(['now:linha-24h']);
  });
});

describe('hasNoLocal', () => {
  it('is true when only national help exists', () => {
    expect(
      hasNoLocal(selectResults(data, places, { category: 'alimentacao', concelho: LISBOA })),
    ).toBe(true);
    expect(
      hasNoLocal(selectResults(data, places, { category: 'alimentacao', concelho: GAIA })),
    ).toBe(false);
  });
});

describe('timeZoneOf and cardFacts', () => {
  it('uses the Azores time zone for services located there', () => {
    expect(
      timeZoneOf(r('x', { scope: 'concelhio', locations: [{ concelho: PONTA_DELGADA }] }), places),
    ).toBe('Atlantic/Azores');
    expect(timeZoneOf(r('y'), places)).toBe('Europe/Lisbon');
  });

  it('derives filter facts', () => {
    const withAppointment = r('z', {
      channels: [
        {
          type: 'presencial',
          address: 'Rua Fictícia, 1',
          postalCode: '4400-000',
          hours: 'desconhecido',
          requiresAppointment: true,
        },
      ],
    });
    expect(cardFacts(withAppointment)).toEqual({
      phone: false,
      noAppointment: false,
      audiences: [],
    });
    expect(cardFacts(r('w')).phone).toBe(true);
  });
});
