/** Site search (src/lib/site-search.ts) over the fake records. */
import { beforeAll, describe, expect, it } from 'vitest';
import { prepare, searchSite } from '../../src/lib/site-search';

// The fake records in tests/fixtures/data (the real data/ has none published yet).
process.env.DATA_DIR = 'tests/fixtures/data';
process.env.BUILD_DATE = '2026-12-01';

/** The prepared search index, built once before the tests. */
let index: ReturnType<typeof prepare>;
beforeAll(async () => {
  const { loadDataset } = await import('../../src/lib/data/load');
  const { buildSearchIndex } = await import('../../src/lib/catalog');
  const data = loadDataset();
  expect(data.errors).toEqual([]);
  index = prepare(buildSearchIndex(data));
});

/** The titles of the results for a query, in order. */
const titles = (q: string) => searchSite(q, index).map((h) => h.title);

describe('searchSite', () => {
  it('finds a need through a synonym', () => {
    expect(titles('fome')[0]).toBe('Comida');
    expect(titles('despejo')).toContain('Casa e alojamento');
  });

  it('forgives accents, case and small typos', () => {
    expect(titles('SAUDE')[0]).toBe('Saúde e saúde mental');
    expect(titles('matozinhos')[0]).toBe('Matosinhos');
    expect(titles('alimentaçao')[0]).toBe('Comida');
  });

  it('records inherit the words of their category', () => {
    expect(titles('refeição')).toContain('Cantina Exemplo de Gaia');
    expect(titles('renda')).toContain('Apoio Exemplo à Renda');
  });

  it('ranks the page that matches every word first', () => {
    expect(titles('cantina gaia')[0]).toBe('Cantina Exemplo de Gaia');
  });

  it('gives neutral links to sensitive records', () => {
    const hit = searchSite('proteção exemplo', index).find((h) => h.kind === 'recurso')!;
    expect(hit.url).toMatch(/^\/recurso\/c-[0-9a-f]{8}$/);
  });

  it('returns nothing for empty or unknown words', () => {
    expect(searchSite('  ', index)).toEqual([]);
    expect(searchSite('xyzzyq', index)).toEqual([]);
  });
});
