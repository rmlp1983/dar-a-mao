#!/usr/bin/env node
/**
 * Performance budgets and CSP/privacy guards on the built site (dist/).
 * Fails (exit 1) when:
 *  - home page HTML + CSS > 30 KB gzip, home JS > 30 KB gzip, home first visit > 150 KB gzip;
 *  - any page has inline <script> (other than JSON-LD), <style>, or style="" attributes;
 *  - any page loads a third-party resource (script, stylesheet, image, iframe, font, manifest).
 * See docs/plano.md (orçamentos) and docs/adr/005.
 *
 *   node scripts/check-budgets.mjs [dir] [--skip-missing]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

// The built folder to check, and whether a missing build is allowed (skipped).
const DIST = process.argv[2] ?? 'dist';
const SKIP_MISSING = process.argv.includes('--skip-missing');
const KB = 1024;
/** Size limits for the home page, gzipped. */
const BUDGET = { homeHtmlCss: 30 * KB, homeJs: 30 * KB, homeTotal: 150 * KB };

if (!existsSync(DIST)) {
  if (SKIP_MISSING) {
    console.log(`${DIST}/ not built: skipped.`);
    process.exit(0);
  }
  console.error(`${DIST}/ not found: run the build first.`);
  process.exit(1);
}

/** Gzipped size of a file, in bytes. */
const gz = (path) => gzipSync(readFileSync(path), { level: 9 }).length;
/** Every file under a folder, recursively. */
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

// Every problem found; any one fails the script.
const errors = [];
const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));

/** Local asset paths referenced by tags of a given kind. */
function refs(html) {
  const out = { css: [], js: [], img: [], external: [] };
  const tagRe = /<(script|link|img|iframe|source|video|audio)\b[^>]*>/gi;
  for (const [tag, name] of html.matchAll(tagRe)) {
    // Value of an attribute of the current tag.
    const attr = (a) => tag.match(new RegExp(`\\s${a}=["']([^"']+)["']`, 'i'))?.[1];
    const lower = name.toLowerCase();
    let url;
    if (lower === 'link') {
      const rel = attr('rel') ?? '';
      if (!/stylesheet|preload|modulepreload|icon|manifest/i.test(rel)) continue;
      url = attr('href');
      if (url && /stylesheet/i.test(rel)) out.css.push(url);
      else if (url && /modulepreload/i.test(rel)) out.js.push(url);
      else if (url) out.img.push(url);
    } else {
      url = attr('src');
      if (!url) continue;
      if (lower === 'script') out.js.push(url);
      else out.img.push(url);
    }
    if (url && /^(https?:)?\/\//i.test(url)) out.external.push(url);
  }
  return out;
}

// CSP and privacy checks on every page.
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const name = relative(DIST, file);
  for (const [tag] of html.matchAll(/<script\b[^>]*>/gi)) {
    if (!/\ssrc=/i.test(tag) && !/type=["']application\/ld\+json["']/i.test(tag)) {
      errors.push(`${name}: inline <script> breaks the CSP: ${tag}`);
    }
  }
  if (/<style\b/i.test(html)) errors.push(`${name}: inline <style> breaks the CSP`);
  if (/\sstyle=["']/i.test(html)) errors.push(`${name}: style="" attribute breaks the CSP`);
  for (const url of refs(html).external) errors.push(`${name}: third-party resource ${url}`);
}

// Home page budgets.
const home = join(DIST, 'index.html');
const homeHtml = readFileSync(home, 'utf8');
const { css, js, img } = refs(homeHtml);
/** Total gzipped size of a set of local URLs (each counted once). */
const size = (urls) =>
  [...new Set(urls)].reduce((sum, u) => {
    const p = join(DIST, u.replace(/^\//, ''));
    return existsSync(p) ? sum + gz(p) : sum;
  }, 0);
const htmlCss = gz(home) + size(css);
const jsSize = size(js);
const total = htmlCss + jsSize + size(img);

/** Checks one budget and returns its row for the table. */
const row = (label, value, budget) => {
  const ok = value <= budget;
  if (!ok) errors.push(`${label}: ${(value / KB).toFixed(1)} KB > ${(budget / KB).toFixed(0)} KB`);
  return { label, 'gzip KB': (value / KB).toFixed(1), 'budget KB': budget / KB, ok };
};
console.table([
  row('Home HTML + CSS', htmlCss, BUDGET.homeHtmlCss),
  row('Home JS', jsSize, BUDGET.homeJs),
  row('Home first visit', total, BUDGET.homeTotal),
]);

if (errors.length) {
  console.error(`\n✗ ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `✓ ${DIST}: budgets met; ${htmlFiles.length} page(s) free of inline code and third parties.`,
);
