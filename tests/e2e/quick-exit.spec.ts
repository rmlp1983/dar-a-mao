/** Quick exit ("Sair rápido"): the button and double Escape leave fast and leave no trace. */
import { expect, test, type Page } from '@playwright/test';

/** The neutral site the quick exit opens (the weather service). */
const EXIT = 'https://www.ipma.pt/';

/** Serve a stub for the neutral site so tests never hit the network. */
async function stubExit(page: Page) {
  await page.route(`${EXIT}**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>IPMA</title>' }),
  );
}

/** Stores saved answers, so the test can check that leaving clears them. */
async function seedSession(page: Page) {
  await page.evaluate(() => sessionStorage.setItem('answers', 'c=a3&l=1317'));
}

test.beforeEach(async ({ page }) => {
  await stubExit(page);
});

test('button leaves, clears session storage and is not reachable with Back', async ({ page }) => {
  await page.goto('/');
  await page.goto('/ajuda-urgente');
  await seedSession(page);

  const started = Date.now();
  await page.getByRole('link', { name: 'Sair rápido' }).click();
  await page.waitForURL(EXIT);
  expect(Date.now() - started).toBeLessThan(2000); // includes test harness overhead

  // location.replace: Back skips the page we left and goes to the one before.
  await page.goBack();
  await expect(page).not.toHaveURL(/ajuda-urgente/);

  const stored = await page.evaluate(() => sessionStorage.getItem('answers'));
  expect(stored).toBeNull();
});

test('pressing Escape twice leaves the site', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  await seedSession(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.waitForURL(EXIT);
});

test('a single Escape does not leave', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/ajuda-urgente/);
});

test('exit handler runs in under 100 ms', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  // Measure from click to the navigation request, inside the page.
  const duration = await page.evaluate(async () => {
    const link = document.querySelector<HTMLAnchorElement>('a[data-quick-exit]')!;
    const t0 = performance.now();
    const done = new Promise<number>((resolve) => {
      window.addEventListener('pagehide', () => resolve(performance.now() - t0), { once: true });
      window.addEventListener('beforeunload', () => resolve(performance.now() - t0), {
        once: true,
      });
    });
    link.click();
    return done;
  });
  expect(duration).toBeLessThan(100);
});
