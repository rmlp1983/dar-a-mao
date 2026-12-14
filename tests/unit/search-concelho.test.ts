/** Municipality search (src/lib/search-concelho.ts): forgiving of accents, case and typos. */
import { describe, expect, it } from 'vitest';
import geo from '../../data/geo/concelhos.json';
import { distance, nearestPlace, normalize, searchPlaces } from '../../src/lib/search-concelho';

// All 308 real municipalities.
const places = geo.concelhos;
/** The name of the best match for a query. */
const first = (q: string) => searchPlaces(q, places)[0]?.name;

describe('normalize', () => {
  it('removes accents, case and punctuation', () => {
    expect(normalize('  Póvoa de Varzim! ')).toBe('povoa de varzim');
    expect(normalize('São João da Madeira')).toBe('sao joao da madeira');
  });
});

describe('distance', () => {
  it('computes edit distance with an early exit', () => {
    expect(distance('matozinhos', 'matosinhos', 2)).toBe(1);
    expect(distance('abc', 'xyzxyz', 1)).toBe(2);
  });
});

describe('searchPlaces', () => {
  it.each([
    ['vila nova gaia', 'Vila Nova de Gaia'],
    ['Vila Nova de Gaia', 'Vila Nova de Gaia'],
    ['gaia', 'Vila Nova de Gaia'],
    ['porto', 'Porto'],
    ['povoa varzim', 'Póvoa de Varzim'],
    ['matozinhos', 'Matosinhos'],
    ['lisbo', 'Lisboa'],
    ['sao joao madeira', 'São João da Madeira'],
    ['santa maria feira', 'Santa Maria da Feira'],
    ['ponta delgada', 'Ponta Delgada'],
    ['funcal', 'Funchal'],
    ['GONDOMAR', 'Gondomar'],
  ])('"%s" → %s', (q, name) => expect(first(q)).toBe(name));

  it('returns both municipalities that share a name', () => {
    const lagoa = searchPlaces('lagoa', places).filter((p) => p.name === 'Lagoa');
    expect(lagoa.map((p) => p.distrito).sort()).toHaveLength(2);
  });

  it('returns nothing for empty or nonsense queries', () => {
    expect(searchPlaces('', places)).toEqual([]);
    expect(searchPlaces('de', places)).toEqual([]);
    expect(searchPlaces('xqzwv', places)).toEqual([]);
  });

  it('limits the number of suggestions', () => {
    expect(searchPlaces('vila', places).length).toBeLessThanOrEqual(8);
  });
});

describe('nearestPlace', () => {
  it.each([
    [41.08, -8.58, 'Vila Nova de Gaia'], // south of the river, inland
    [41.1496, -8.611, 'Porto'], // Aliados
    [38.7223, -9.1393, 'Lisboa'],
    [37.7412, -25.6756, 'Ponta Delgada'],
  ])('(%f, %f) → %s', (lat, lon, name) => expect(nearestPlace(lat, lon, places)?.name).toBe(name));
});
