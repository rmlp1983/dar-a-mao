/**
 * Search index (F5): the same file for everyone, searched on the device by /pesquisa.
 * Rows: [kind, title, summary, url, keywords]. See src/lib/site-search.ts.
 */
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../../lib/catalog';
import { getData } from '../../lib/data/load';

/** Builds the search index from the published data. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(getData())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
