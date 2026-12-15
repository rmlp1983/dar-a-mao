/** F9 — Offline after the first visit (service worker, ADR 003). */
import { expect, test, type Page } from '@playwright/test';

/** Waits until the service worker has cached the pages needed offline and controls the page. */
async function waitForPrecache(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    // Pages the offline tests open.
    const needed = [
      '/ajuda-urgente',
      '/encontrar-ajuda',
      '/d/cartoes',
      '/d/concelhos.json',
      '/sem-ligacao',
    ];
    for (let i = 0; i < 100; i++) {
      // Only open an existing build cache: caches.open() would recreate a deleted one.
      const name = (await caches.keys()).find((k) => /^gu-\d/.test(k));
      const cache = name ? await caches.open(name) : undefined;
      const found = cache ? await Promise.all(needed.map((u) => cache.match(u))) : [];
      if (found.length && found.every(Boolean) && navigator.serviceWorker.controller) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('precache did not finish');
  });
}

test('works offline after the first visit, and says so', async ({ page, context }) => {
  await page.goto('/');
  await waitForPrecache(page);
  await context.setOffline(true);

  await page.goto('/ajuda-urgente');
  await expect(page.getByRole('heading', { level: 1, name: 'Ajuda urgente' })).toBeVisible();
  const note = page.locator('[data-offline]');
  await expect(note).toBeVisible();
  await expect(note).toContainText('Sem internet');
  await expect(note).toContainText('112 e o 144');

  // The questionnaire runs entirely from the saved copy.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/encontrar-ajuda');
  await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
  await page.getByRole('link', { name: 'Comida' }).click();
  await page.getByRole('combobox', { name: 'Concelho' }).fill('Lisboa');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Ver ajuda' }).click();
  await expect(page.getByRole('heading', { name: 'A ajuda que encontrámos' })).toBeVisible();
  await expect(page.locator('[data-step="results"] a[href="tel:144"]').first()).toBeVisible();
  await expect(page.locator('[data-load-error]')).toBeHidden();
  // The local cards were never downloaded: say so, instead of a false "no local services".
  await expect(page.locator('[data-local-unavailable]')).toBeVisible();
  await expect(page.locator('[data-empty-local]')).toBeHidden();

  // A page never saved: a clear offline page with the emergency numbers.
  await page.goto('/concelho/braga');
  await expect(page.getByRole('heading', { name: 'Não tens ligação à internet' })).toBeVisible();
  await expect(page.locator('main a[href="tel:112"]')).toBeVisible();

  await context.setOffline(false);
  await page.goto('/ajuda-urgente');
  await expect(page.locator('[data-offline]')).toBeHidden();
});

test('local services work offline once the questionnaire was opened online', async ({
  page,
  context,
}) => {
  await page.goto('/encontrar-ajuda');
  await waitForPrecache(page);
  // The questionnaire downloads the local cards (the same file for everyone) and the worker keeps
  // them, also on this very first visit, before the worker controlled the page.
  await page.evaluate(async () => {
    for (let i = 0; i < 100; i++) {
      const name = (await caches.keys()).find((k) => /^gu-\d/.test(k));
      if (name && (await (await caches.open(name)).match('/d/cartoes-locais.json'))) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('local cards were not saved');
  });
  await context.setOffline(true);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/encontrar-ajuda');
  await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
  await page.getByRole('link', { name: 'Dinheiro e contas' }).click();
  await page.getByRole('combobox', { name: 'Concelho' }).fill('Vila Nova de Gaia');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Ver ajuda' }).click();
  await expect(page.getByRole('heading', { name: 'A ajuda que encontrámos' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Atendimento social em Arcozelo (Gaia)' }),
  ).toBeVisible();
  await expect(page.locator('[data-local-unavailable]')).toBeHidden();
  await context.setOffline(false);
});

test('search works offline on the saved part, and says local services are missing', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await waitForPrecache(page);
  await context.setOffline(true);
  await page.goto('/pesquisa');
  const box = page.getByRole('searchbox', { name: 'O que procuras?' });
  await box.fill('fome');
  await expect(page.locator('[data-search-results] a').first()).toHaveText('Comida');
  // The search status, not the offline banner (also a status) at the top of the page.
  await expect(page.locator('[data-search-status]')).toContainText(
    'Sem internet, ainda não procurámos nos serviços locais.',
  );
  await context.setOffline(false);
});

test('never stores a page about a sensitive need, whatever its address', async ({ page }) => {
  await page.goto('/');
  await waitForPrecache(page);
  // Violence (a4) through every route to its pages, then two ordinary pages as a control.
  const visited = [
    '/encontrar-ajuda/a4',
    '/resultados?c=a4&l=1317',
    '/r/1317/a4',
    '/en/r/1317/a4',
    '/en/find-help/a4',
    '/encontrar-ajuda/a1',
    '/resultados?c=a1&l=1317',
  ];
  for (const path of visited) await page.goto(path);
  const stored = await page.evaluate(async (paths) => {
    const name = (await caches.keys()).find((k) => /^gu-\d/.test(k))!;
    const cache = await caches.open(name);
    return Promise.all(paths.map(async (path) => !!(await cache.match(path))));
  }, visited);
  expect(stored).toEqual([false, false, false, false, false, true, true]);
});

test('serves the worker without comments and with the sensitive needs from the data', async ({
  request,
}) => {
  const sw = await (await request.get('/sw.js')).text();
  expect(sw).toContain('"sensitive":["a4","contactos-protecao"]');
  expect(sw).not.toMatch(/^\s*(\/\/|\/\*)/m);
});

test('the app can be installed with a neutral name', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest.name).toBe('Guia Útil');
  expect(manifest.short_name).toBe('Guia Útil');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  const sw = await request.get('/sw.js');
  expect(sw.headers()['cache-control']).toBe('no-cache');
  expect(await sw.text()).not.toContain("version: 'dev'");
});

test('a new version deletes the copy saved by the previous one', async ({ page }) => {
  // A page without the worker, to leave behind a copy from an "older deploy".
  await page.goto('/robots.txt');
  await page.evaluate(async () => {
    const old = await caches.open('gu-older-deploy');
    await old.put('/ajuda-urgente', new Response('old copy'));
  });
  await page.goto('/');
  await waitForPrecache(page);
  const keys = await page.evaluate(async () => {
    for (let i = 0; i < 50 && (await caches.keys()).length > 1; i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return caches.keys();
  });
  expect(keys).toHaveLength(1);
  expect(keys[0]).toMatch(/^gu-\d{4}-\d{2}-\d{2}-[a-z0-9]+$/);
  // The worker changes with every build, and browsers always check for a new one.
  const a = await page.request.get('/sw.js');
  expect(a.headers()['cache-control']).toBe('no-cache');
});
