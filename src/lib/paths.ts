/**
 * Readable URLs for every page (ADR 002), in one place.
 *
 * Records in a sensitive category (protection, violence) get a neutral path: a short hash
 * of the id instead of the id itself, so the browser history and a shared link do not name
 * the subject ("/recurso/c-1a2b3c4d" instead of "/recurso/linha-violencia-domestica").
 * Build time only (node:crypto).
 */
import { createHash } from 'node:crypto';
import type { Category } from './data/schema';

type CategoryLike = Pick<Category, 'id' | 'slug' | 'sensitive'>;

export function isSensitive(
  categories: readonly string[],
  taxonomy: readonly CategoryLike[],
): boolean {
  return categories.some((id) => taxonomy.find((c) => c.id === id)?.sensitive);
}

/** Stable, neutral segment for a sensitive record: "c-" + 8 hex characters. */
export function neutralSegment(id: string): string {
  return `c-${createHash('sha256').update(id).digest('hex').slice(0, 8)}`;
}

function recordSegment(
  record: { id: string; categories: readonly string[] },
  taxonomy: readonly CategoryLike[],
): string {
  return isSensitive(record.categories, taxonomy) ? neutralSegment(record.id) : record.id;
}

/**
 * Public path of the page being built. With build.format "file", Astro reports
 * "/apoios.html" and "/index.html"; the host serves (and redirects to) clean URLs.
 */
export function cleanPath(pathname: string): string {
  return pathname.replace(/(\/index)?\.html$/, '') || '/';
}

export const paths = {
  home: '/',
  urgent: '/ajuda-urgente',
  quiz: '/encontrar-ajuda',
  search: '/pesquisa',
  benefits: '/apoios',
  documents: '/documentos',
  places: '/concelhos',
  suggest: '/sugerir-recurso',
  partners: '/para-tecnicos',
  about: '/sobre',
  howWeVerify: '/como-verificamos',
  privacy: '/privacidade',
  accessibility: '/acessibilidade',
  legal: '/aviso-legal',
  safety: '/seguranca-online',
  contribute: '/contribuir',
  /** Emergencies have their own page; every other need gets /ajuda/<slug>. */
  category: (c: Pick<Category, 'id' | 'slug'>) =>
    c.id === 'emergencia' ? '/ajuda-urgente' : `/ajuda/${c.slug}`,
  place: (p: { slug: string }) => `/concelho/${p.slug}`,
  placeCategory: (p: { slug: string }, c: Pick<Category, 'slug'>) =>
    `/concelho/${p.slug}/${c.slug}`,
  resource: (r: { id: string; categories: readonly string[] }, taxonomy: readonly CategoryLike[]) =>
    `/recurso/${recordSegment(r, taxonomy)}`,
  benefit: (b: { id: string; categories: readonly string[] }, taxonomy: readonly CategoryLike[]) =>
    `/apoios/${recordSegment(b, taxonomy)}`,
  document: (d: { id: string }) => `/documentos/${d.id}`,
};
