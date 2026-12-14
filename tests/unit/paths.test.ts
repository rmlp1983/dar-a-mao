/** Page addresses (src/lib/paths.ts): readable for ordinary records, neutral for sensitive ones. */
import { describe, expect, it } from 'vitest';
import { loadTaxonomy } from '../../src/lib/data/load';
import { cleanPath, isSensitive, neutralSegment, paths } from '../../src/lib/paths';

// The real categories, so the sensitive one is the real one.
const taxonomy = loadTaxonomy().categories;

describe('paths', () => {
  it('uses the id for ordinary records', () => {
    expect(paths.resource({ id: 'cantina-x', categories: ['alimentacao'] }, taxonomy)).toBe(
      '/recurso/cantina-x',
    );
  });

  it('hides the id of records in a sensitive category', () => {
    const r = { id: 'linha-violencia-domestica', categories: ['protecao', 'saude'] };
    expect(isSensitive(r.categories, taxonomy)).toBe(true);
    const path = paths.resource(r, taxonomy);
    expect(path).toMatch(/^\/recurso\/c-[0-9a-f]{8}$/);
    expect(path).not.toMatch(/viol/);
    expect(path).toBe(paths.resource(r, taxonomy)); // stable between builds
    expect(neutralSegment('a')).not.toBe(neutralSegment('b'));
  });

  it('sends the emergency need to the urgent page and keeps neutral slugs', () => {
    const byId = (id: string) => taxonomy.find((c) => c.id === id)!;
    expect(paths.category(byId('emergencia'))).toBe('/ajuda-urgente');
    expect(paths.category(byId('protecao'))).toBe('/ajuda/contactos-protecao');
  });

  it('cleans the paths Astro reports with build.format "file"', () => {
    expect(cleanPath('/index.html')).toBe('/');
    expect(cleanPath('/apoios.html')).toBe('/apoios');
    expect(cleanPath('/concelho/porto/comida.html')).toBe('/concelho/porto/comida');
    expect(cleanPath('/pesquisa')).toBe('/pesquisa');
  });
});
