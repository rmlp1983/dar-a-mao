/**
 * Search index (F5), local part: every service that is not national. The same file for everyone,
 * so nothing about the search leaves the device; fetched on the first search, then kept offline.
 */
import type { APIRoute } from 'astro';
import { buildSearchIndex } from '../../lib/catalog';
import { getData } from '../../lib/data/load';

/** Builds the local search index from the published data. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(getData(), 'local')), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
