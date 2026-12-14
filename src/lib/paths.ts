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

/** The category fields needed to build a path. */
type CategoryLike = Pick<Category, 'id' | 'slug' | 'sensitive'>;

/** True when any of a record's categories is sensitive (e.g. protection from violence). */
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

/** The last part of a record's address: its id, or a neutral code when sensitive. */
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

/** Page addresses of the site. Prefer these over hand-written URLs, so a change is made once. */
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
  /** A municipality page, e.g. /concelho/porto. */
  place: (p: { slug: string }) => `/concelho/${p.slug}`,
  /** The help for one need in one municipality, e.g. /concelho/porto/comida. */
  placeCategory: (p: { slug: string }, c: Pick<Category, 'slug'>) =>
    `/concelho/${p.slug}/${c.slug}`,
  resource: (r: { id: string; categories: readonly string[] }, taxonomy: readonly CategoryLike[]) =>
    `/recurso/${recordSegment(r, taxonomy)}`,
  benefit: (b: { id: string; categories: readonly string[] }, taxonomy: readonly CategoryLike[]) =>
    `/apoios/${recordSegment(b, taxonomy)}`,
  /** A document explanation page, e.g. /documentos/cartao-de-cidadao. */
  document: (d: { id: string }) => `/documentos/${d.id}`,
};
