#!/usr/bin/env node
/**
 * F9 — Measures what the service worker downloads in the background after the first
 * visit (ADR 003): the precache list in dist/sw.js plus the hashed assets those pages
 * use. Not part of the 150 KB first-visit budget, but kept under its own limit. Also checks
 * the files with every local service, downloaded on first use.
 * Usage: node scripts/precache-report.mjs [dir]
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Limit for everything the service worker downloads in the background, gzipped. */
const LIMIT_GZ = 250 * 1024;
/** Limit for each file with all the local services, downloaded on first use, gzipped. */
const LOCAL_LIMIT_GZ = 300 * 1024;
// The built folder, and the precache list read from its sw.js.
const dir = process.argv[2] ?? 'dist';
const sw = readFileSync(`${dir}/sw.js`, 'utf8');
const match = sw.match(/const CONFIG = (\{.*\});/);
if (!match) throw new Error('sw.js: CONFIG not found');
const { precache } = JSON.parse(match[1]);

/** Gzipped size of a buffer, in bytes. */
const gz = (buf) => gzipSync(buf, { level: 9 }).length;
/** The built file behind a precached URL (/x, /x.html or /x.json). */
const fileFor = (url) => {
  const base = url === '/' ? '/index' : url;
  for (const c of [`${dir}${url}`, `${dir}${base}.html`, `${dir}${base}.json`]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  throw new Error(`precache entry without a file: ${url}`);
};

// Gzipped size of the precached pages and data, and the assets they reference.
let pages = 0;
const assets = new Set();
for (const url of precache) {
  const body = readFileSync(fileFor(url));
  pages += gz(body);
  for (const [a] of body.toString().matchAll(/\/_astro\/[^"'\s)<>]+/g)) assets.add(a);
}
// Follow the imports between JavaScript chunks, as the service worker does.
const queue = [...assets];
while (queue.length) {
  const asset = queue.pop();
  if (!asset.endsWith('.js')) continue;
  for (const [, rel] of readFileSync(`${dir}${asset}`, 'utf8').matchAll(
    /["'](\.\/[\w.-]+\.js)["']/g,
  )) {
    const next = posix.join(posix.dirname(asset), rel);
    if (!assets.has(next)) {
      assets.add(next);
      queue.push(next);
    }
  }
}
// Gzipped size of all those assets.
let files = 0;
for (const a of assets) files += gz(readFileSync(`${dir}${a}`));

/** Bytes as "12.3 KB". */
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const total = pages + files;
const swSize = gz(Buffer.from(sw));
console.log(
  `${total <= LIMIT_GZ && swSize <= 3072 ? '✓' : '✗'} ${dir}: precache ${kb(total)} gzip ` +
    `(${precache.length} pages and data ${kb(pages)}, ${assets.size} assets ${kb(files)}); ` +
    `sw.js ${kb(swSize)} (limits ${kb(LIMIT_GZ)} and 3 KB)`,
);

// Files with every local service: not precached, but kept small for slow or limited connections.
let localOk = true;
for (const name of ['cartoes-locais.json', 'local-cards-en.json', 'pesquisa-locais.json']) {
  if (!existsSync(`${dir}/d/${name}`)) throw new Error(`missing file: ${dir}/d/${name}`);
  const size = gz(readFileSync(`${dir}/d/${name}`));
  if (size > LOCAL_LIMIT_GZ) localOk = false;
  console.log(
    `${size <= LOCAL_LIMIT_GZ ? '✓' : '✗'} ${dir}: /d/${name} ${kb(size)} gzip (limit ${kb(LOCAL_LIMIT_GZ)})`,
  );
}
if (total > LIMIT_GZ || swSize > 3072 || !localOk) process.exit(1);
