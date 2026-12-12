#!/usr/bin/env node
/**
 * F9 — Measures what the service worker downloads in the background after the first
 * visit (ADR 003): the precache list in dist/sw.js plus the hashed assets those pages
 * use. Not part of the 150 KB first-visit budget, but kept under its own limit.
 * Usage: node scripts/precache-report.mjs [dir]
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT_GZ = 250 * 1024;
const dir = process.argv[2] ?? 'dist';
const sw = readFileSync(`${dir}/sw.js`, 'utf8');
const match = sw.match(/const CONFIG = (\{.*\});/);
if (!match) throw new Error('sw.js: CONFIG not found');
const { precache } = JSON.parse(match[1]);

const gz = (buf) => gzipSync(buf, { level: 9 }).length;
const fileFor = (url) => {
  const base = url === '/' ? '/index' : url;
  for (const c of [`${dir}${url}`, `${dir}${base}.html`, `${dir}${base}.json`]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  throw new Error(`precache entry without a file: ${url}`);
};

let pages = 0;
const assets = new Set();
for (const url of precache) {
  const body = readFileSync(fileFor(url));
  pages += gz(body);
  for (const [a] of body.toString().matchAll(/\/_astro\/[^"'\s)<>]+/g)) assets.add(a);
}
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
let files = 0;
for (const a of assets) files += gz(readFileSync(`${dir}${a}`));

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const total = pages + files;
const swSize = gz(Buffer.from(sw));
console.log(
  `${total <= LIMIT_GZ && swSize <= 3072 ? '✓' : '✗'} ${dir}: precache ${kb(total)} gzip ` +
    `(${precache.length} pages and data ${kb(pages)}, ${assets.size} assets ${kb(files)}); ` +
    `sw.js ${kb(swSize)} (limits ${kb(LIMIT_GZ)} and 3 KB)`,
);
if (total > LIMIT_GZ || swSize > 3072) process.exit(1);
