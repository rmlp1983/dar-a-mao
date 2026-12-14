/**
 * Search index (F5), core part: the same file for everyone, searched on the device by /pesquisa
 * and saved on the first visit. Rows: [kind, title, summary, url, keywords]. See
 * src/lib/site-search.ts; the local services are in /d/pesquisa-locais.json.
 */
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../../lib/catalog';
import { getData } from '../../lib/data/load';

/** Builds the core search index from the published data. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(getData(), 'core')), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
