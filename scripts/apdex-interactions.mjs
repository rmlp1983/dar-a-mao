#!/usr/bin/env node
/**
 * Phase 7 — Lab Apdex for interactions (T = 0.1 s, spec §10.1): the time from each tap or
 * key press to the next paint (Event Timing API, the same measure as INP), in Chromium
 * with the CPU 4× slower (mid-range phone). Repeats the key journeys several times.
 *
 * Usage: node scripts/apdex-interactions.mjs [dir=dist-fixtures] [--rounds=5]
 */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--')) ?? 'dist-fixtures';
const rounds = Number(args.find((a) => a.startsWith('--rounds='))?.split('=')[1] ?? 5);
const PORT = 4396;
const BASE = `http://localhost:${PORT}`;
const T = 100;
const MIN_APDEX = 0.94;

const server = spawn(process.execPath, ['scripts/serve.mjs', String(PORT), dir], {
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();

/** Records the duration of every interaction (max over its events), like INP does. */
const OBSERVE = () => {
  const w = window;
  w.__inp = new Map();
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (!e.interactionId) continue;
      w.__inp.set(e.interactionId, Math.max(w.__inp.get(e.interactionId) ?? 0, e.duration));
    }
  }).observe({ type: 'event', durationThreshold: 16, buffered: true });
};

const JOURNEYS = {
  async quiz(page) {
    await page.goto(`${BASE}/encontrar-ajuda`);
    await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('combobox', { name: 'Concelho' }).pressSequentially('gaia', { delay: 80 });
    await page.getByRole('option', { name: /Vila Nova de Gaia/ }).click();
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await page.getByRole('heading', { name: 'A ajuda que encontrámos' }).waitFor();
    await page.getByRole('button', { name: 'Aberto agora' }).click();
    await page.getByRole('button', { name: 'Atendimento telefónico' }).click();
    await page.getByText('Alguma destas situações se aplica?').click();
    await page.getByRole('button', { name: 'Mudar respostas' }).click();
  },
  async search(page) {
    await page.goto(`${BASE}/pesquisa`);
    await page.getByRole('searchbox').pressSequentially('cantina gaia', { delay: 80 });
  },
  async menus(page) {
    await page.goto(`${BASE}/`);
    await page.getByRole('link', { name: /Preciso de ajuda hoje/ }).click();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.getByRole('button', { name: 'Preciso de ajuda com várias coisas' }).click();
    await page.getByRole('checkbox', { name: 'Comida' }).check();
  },
};

const durations = [];
const perJourney = {};
try {
  for (let i = 0; i < rounds; i++) {
    for (const [name, run] of Object.entries(JOURNEYS)) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
      await context.addInitScript(OBSERVE);
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await run(page);
      await page.waitForTimeout(300);
      const values = await page.evaluate(() => [...window.__inp.values()]);
      durations.push(...values);
      (perJourney[name] ??= []).push(...values);
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}

const apdexOf = (list) => {
  const s = list.filter((d) => d <= T).length;
  const t = list.filter((d) => d > T && d <= 4 * T).length;
  return { apdex: list.length ? (s + t / 2) / list.length : 1, s, t, f: list.length - s - t };
};
const p = (list, q) =>
  [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))] ?? 0;
for (const [name, list] of Object.entries(perJourney)) {
  const a = apdexOf(list);
  console.log(
    `  ${name.padEnd(7)} ${list.length} interactions over 16 ms; p75 ${Math.round(p(list, 0.75))} ms, ` +
      `max ${Math.round(Math.max(0, ...list))} ms, Apdex ${a.apdex.toFixed(2)}`,
  );
}
// The browser does not report interactions answered in under 16 ms. They would only raise
// the score, so they are left out: the figure is conservative.
const counted = apdexOf(durations);
console.log(
  `${counted.apdex >= MIN_APDEX ? '✓' : '✗'} Apdex (interactions) ${counted.apdex.toFixed(2)} [T=0.1 s, CPU 4×] ` +
    `over ${durations.length} interactions slower than 16 ms: ${counted.s} satisfied, ${counted.t} tolerating, ${counted.f} frustrated`,
);
process.exit(counted.apdex >= MIN_APDEX ? 0 : 1);
