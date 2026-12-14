/**
 * /sw.js — the service worker (src/sw/sw.js) with this build's version and precache list.
 * Every deploy changes the version, so browsers install the new worker and drop old caches.
 */
import type { APIRoute } from 'astro';
import source from '../sw/sw.js?raw';
import { getData } from '../lib/data/load';
import { benefitPath, listedCategories } from '../lib/catalog';
import { paths } from '../lib/paths';
import { cardsFile, localized } from '../i18n/routes';

/** The placeholder line in src/sw/sw.js that this endpoint replaces. */
const CONFIG_LINE =
  "const CONFIG = { version: 'dev', precache: ['/'], sensitive: ['a4', 'contactos-protecao'] };";

/** The same pages and data for everyone (ADR 003): nothing here depends on the person. */
export function precacheList(): string[] {
  const data = getData();
  return [
    paths.home,
    paths.urgent,
    paths.quiz,
    paths.search,
    paths.benefits,
    paths.documents,
    paths.places,
    paths.suggest,
    '/sem-ligacao',
    ...listedCategories(data).map((c) => paths.category(c)),
    ...data.published.benefits.map((b) => benefitPath(data, b)),
    ...data.published.documents.map((d) => paths.document(d)),
    '/d/concelhos.json',
    '/d/cartoes',
    // F11 — the English pages that exist, so they also work offline.
    localized.home.en,
    localized.urgent.en,
    localized.quiz.en,
    cardsFile.en,
    '/d/pesquisa.json',
    '/manifest.webmanifest',
    '/favicon.svg',
    '/icon-192.png',
  ];
}

/**
 * The neutral codes and slugs of the sensitive needs (data/taxonomy.yaml, sensitive: true).
 * The worker never stores a page whose address contains one of them.
 */
export function sensitiveNames(): string[] {
  return getData()
    .taxonomy.categories.filter((c) => c.sensitive)
    .flatMap((c) => [c.code, c.slug]);
}

/**
 * The worker without its comments: browsers do not need them, and the file must stay under
 * 3 KB gzipped (scripts/precache-report.mjs). Only whole comment lines and blocks are removed.
 */
export function stripComments(js: string): string {
  return js.replace(/^[ \t]*\/\*[\s\S]*?\*\/\n/gm, '').replace(/^[ \t]*\/\/.*\n/gm, '');
}

/** Serves the service worker with this build's version, precache list and sensitive names. */
export const GET: APIRoute = () => {
  if (!source.includes(CONFIG_LINE)) throw new Error('sw.js: CONFIG line not found');
  // Unique per build: the date plus a timestamp.
  const version = `${getData().today}-${Date.now().toString(36)}`;
  const config = `const CONFIG = ${JSON.stringify({
    version,
    precache: precacheList(),
    sensitive: sensitiveNames(),
  })};`;
  return new Response(stripComments(source.replace(CONFIG_LINE, config)), {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
};
