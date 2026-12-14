#!/usr/bin/env node
/**
 * Phase 7 — Lighthouse on the key pages (mobile, simulated slow 4G and 4× slower CPU),
 * plus the lab Apdex for page loads (T = 1 s on LCP, ADR/spec §10.1).
 * Fails if any category is below 98, or if the Apdex is below 0.94.
 *
 * Usage: node scripts/lighthouse.mjs [dir=dist-fixtures] [--runs=3] [--json=reports/lighthouse.json]
 * Starts the Chromium installed by Playwright (same flags as the E2E tests, so it also runs
 * on CI runners) and serves the build with scripts/serve.mjs.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

// Command-line options: the built folder, runs per page and where to write the JSON report.
const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) ?? 'dist-fixtures';
const runs = Number(args.find((a) => a.startsWith('--runs='))?.split('=')[1] ?? 3);
const jsonOut =
  args.find((a) => a.startsWith('--json='))?.split('=')[1] ?? 'reports/lighthouse.json';
/** Local port for the test server. */
const PORT = 4398;
/** The lowest acceptable Lighthouse score in every category. */
const MIN_SCORE = 98;
const T_MS = 1000; // Apdex target for page loads (LCP)
/** The lowest acceptable Apdex for page loads. */
const MIN_APDEX = 0.94;

/** [path, indexable]: pages marked noindex are not scored for SEO (that is intended). */
const PAGES = [
  ['/', true],
  ['/ajuda-urgente', true],
  ['/encontrar-ajuda', true],
  ['/ajuda/comida', true],
  ['/concelho/vila-nova-de-gaia', true],
  ['/recurso/cantina-exemplo-gaia', true],
  ['/apoios', true],
  ['/pesquisa', true],
  ['/sobre', true],
  ['/en', true],
  ['/en/find-help', true],
  ['/r/1317/a1', false],
];
/** The Lighthouse categories scored. */
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];

// Serve the built site locally, then give the server a moment to start.
const server = spawn(process.execPath, ['scripts/serve.mjs', String(PORT), dir], {
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 800));
// Lighthouse drives the Playwright Chromium through this debugging port.
const DEBUG_PORT = 9223;
const browser = await chromium.launch({ args: [`--remote-debugging-port=${DEBUG_PORT}`] });

// Per-page results for the JSON report, and whether any gate failed.
const results = [];
let failed = false;
try {
  for (const [path, indexable] of PAGES) {
    const samples = [];
    let scores;
    for (let i = 0; i < runs; i++) {
      const { lhr } = await lighthouse(`http://localhost:${PORT}${path}`, {
        port: DEBUG_PORT,
        output: 'json',
        logLevel: 'error',
        onlyCategories: CATEGORIES,
      });
      if (lhr.runtimeError) throw new Error(`${path}: ${lhr.runtimeError.message}`);
      const s = Object.fromEntries(
        CATEGORIES.map((c) => [c, Math.round((lhr.categories[c]?.score ?? 0) * 100)]),
      );
      // Keep the worst score of the runs: the gate must hold every time.
      scores = scores
        ? Object.fromEntries(CATEGORIES.map((c) => [c, Math.min(scores[c], s[c])]))
        : s;
      const a = lhr.audits;
      samples.push({
        lcp: a['largest-contentful-paint'].numericValue,
        fcp: a['first-contentful-paint'].numericValue,
        cls: a['cumulative-layout-shift'].numericValue,
        tbt: a['total-blocking-time'].numericValue,
        bytes: a['total-byte-weight'].numericValue,
        failing: Object.values(lhr.categories).flatMap((cat) =>
          cat.auditRefs
            .filter((r) => r.weight > 0 && (lhr.audits[r.id].score ?? 1) < 1)
            .map((r) => `${cat.id}:${r.id}`),
        ),
      });
    }
    // SEO is not gated on noindex pages.
    const gated = CATEGORIES.filter((c) => indexable || c !== 'seo');
    const low = gated.filter((c) => scores[c] < MIN_SCORE);
    if (low.length) failed = true;
    /** The worst value of a metric across the runs. */
    const worst = (k) => Math.max(...samples.map((x) => x[k]));
    results.push({ path, indexable, scores, samples, low });
    console.log(
      `${low.length ? '✗' : '✓'} ${path.padEnd(32)} ` +
        CATEGORIES.map((c) => `${c.slice(0, 4)} ${String(scores[c]).padStart(3)}`).join('  ') +
        `  LCP ${Math.round(worst('lcp'))} ms  CLS ${worst('cls').toFixed(3)}  TBT ${Math.round(worst('tbt'))} ms` +
        `  ${Math.round(samples[0].bytes / 1024)} KB` +
        (low.length
          ? `\n    below ${MIN_SCORE}: ${[...new Set(samples.flatMap((s) => s.failing))].join(', ')}`
          : ''),
    );
  }
} finally {
  await browser.close();
  server.kill();
}

// Apdex over every page load: LCP within T is satisfied, within 4T tolerating.
const lcps = results.flatMap((r) => r.samples.map((s) => s.lcp));
const satisfied = lcps.filter((v) => v <= T_MS).length;
const tolerating = lcps.filter((v) => v > T_MS && v <= 4 * T_MS).length;
const apdex = (satisfied + tolerating / 2) / lcps.length;
console.log(
  `${apdex >= MIN_APDEX ? '✓' : '✗'} Apdex (page load, LCP) ${apdex.toFixed(2)} [T=${T_MS / 1000} s] ` +
    `over ${lcps.length} loads: ${satisfied} satisfied, ${tolerating} tolerating, ` +
    `${lcps.length - satisfied - tolerating} frustrated`,
);
if (apdex < MIN_APDEX) failed = true;

mkdirSync(dirname(jsonOut), { recursive: true });
writeFileSync(jsonOut, JSON.stringify({ dir, runs, apdex, results }, null, 2));
process.exit(failed ? 1 : 0);
