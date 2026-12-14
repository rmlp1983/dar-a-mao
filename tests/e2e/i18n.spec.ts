/** F11 languages and F12 institutional pages. */
import { expect, test } from '@playwright/test';

/** Each Portuguese page and its English version. */
const PAIRS = [
  ['/', '/en'],
  ['/ajuda-urgente', '/en/urgent-help'],
  ['/encontrar-ajuda', '/en/find-help'],
  ['/encontrar-ajuda/a1', '/en/find-help/a1'],
  ['/r/1317/a1', '/en/r/1317/a1'],
] as const;

for (const [pt, en] of PAIRS) {
  test(`${pt} and ${en} point to each other`, async ({ page }) => {
    for (const [path, lang, other] of [
      [pt, 'pt-PT', en],
      [en, 'en', pt],
    ] as const) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
      const href = (l: string) =>
        page.locator(`link[rel="alternate"][hreflang="${l}"]`).getAttribute('href');
      expect(new URL((await href('pt-PT'))!).pathname).toBe(pt);
      expect(new URL((await href('en'))!).pathname).toBe(en);
      expect(new URL((await href('x-default'))!).pathname).toBe(pt);
      const switcher = page.locator('.site-nav .lang a');
      await expect(switcher).toHaveAttribute('href', other);
    }
  });
}

test('a page only in Portuguese links to the English home page, without hreflang', async ({
  page,
}) => {
  await page.goto('/apoios');
  await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
  await expect(page.locator('.site-nav .lang a')).toHaveAttribute('href', '/en');
  await expect(page.locator('.site-nav .lang a')).not.toHaveAttribute('aria-label', /.+/);
});

test('English questionnaire without JavaScript reaches English results', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/en/find-help');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What do you need help with?');
  await page.getByRole('link', { name: 'Food' }).click();
  await expect(page).toHaveURL(/\/en\/find-help\/a1$/);
  await page.getByLabel('Municipality').selectOption({ label: 'Lisboa' });
  await page.getByRole('button', { name: 'See help' }).click();
  await expect(page).toHaveURL(/\/en\/results\?c=a1&l=\d{4}$/);
  await expect(page).toHaveTitle('Guia Útil — Results');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The help we found');
  await expect(page.locator('main')).toContainText('Food, in Lisboa.');
  await expect(page.locator('main a[href="tel:144"]')).toContainText('Call 144');
  await context.close();
});

test('English questionnaire with JavaScript', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/find-help');
  await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
  await page.getByRole('link', { name: 'Housing or shelter' }).click();
  await expect(page.getByRole('heading', { name: 'Where are you?' })).toBeFocused();
  await page.getByRole('button', { name: 'I’d rather not say' }).click();
  await expect(page.getByRole('heading', { name: 'The help we found' })).toBeFocused();
  await expect(page.locator('[data-summary]')).toHaveText(
    'Housing or shelter, anywhere in Portugal.',
  );
  await expect(page).toHaveTitle('Guia Útil — Results');
  await expect(page).toHaveURL(/\/en\/find-help$/);
});

test('English urgent help keeps 112 and 144 first', async ({ page }) => {
  await page.goto('/en/urgent-help');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Urgent help');
  await expect(page.locator('main a[href="tel:112"]').first()).toContainText('Call 112');
  await expect(page.locator('.emergency')).toContainText('In danger now?');
});

/** Institutional pages and the heading each must show. */
const INSTITUTIONAL = [
  ['/sobre', 'Sobre'],
  ['/como-verificamos', 'Como verificamos'],
  ['/privacidade', 'Privacidade'],
  ['/acessibilidade', 'Acessibilidade'],
  ['/aviso-legal', 'Aviso legal'],
  ['/contribuir', 'Contribuir'],
  ['/seguranca-online', 'Segurança online'],
] as const;

test('every institutional page exists and is linked from the footer', async ({ page }) => {
  await page.goto('/');
  for (const [path, title] of INSTITUTIONAL) {
    await expect(page.locator(`footer a[href="${path}"]`)).toHaveText(title);
    const response = await page.request.get(path);
    expect(response.status(), path).toBe(200);
  }
  await page.goto('/privacidade');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade');
});

test('the online safety page keeps a neutral tab title', async ({ page }) => {
  await page.goto('/seguranca-online');
  await expect(page).toHaveTitle('Guia Útil — Contactos');
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    'Contactos e informação útil.',
  );
});
