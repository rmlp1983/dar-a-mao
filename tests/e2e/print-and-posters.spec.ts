/** F8 printing and F14 posters. */
import { expect, test } from '@playwright/test';

test('printing hides navigation and buttons and adds the page QR code', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  await expect(page.locator('.print-footer')).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-nav')).toBeHidden();
  await expect(page.locator('.quick-exit')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  const footer = page.locator('.print-footer');
  await expect(footer).toBeVisible();
  await expect(footer).toContainText('dar-a-mao.vercel.app/ajuda-urgente');
  await expect(footer.locator('svg.qr path')).toHaveAttribute('d', /^M/);
  const size = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(size).toBeGreaterThanOrEqual(16); // 12 pt
});

test('poster: QR code and text follow the municipality and need chosen', async ({ page }) => {
  await page.goto('/para-tecnicos');
  const url = page.locator('[data-poster-url]');
  await expect(url).toHaveText('dar-a-mao.vercel.app');
  const path = page.locator('[data-poster] svg.qr path');
  const before = await path.getAttribute('d');

  await page.getByLabel('Concelho (opcional)').selectOption({ label: 'Vila Nova de Gaia' });
  await expect(url).toHaveText('dar-a-mao.vercel.app/concelho/vila-nova-de-gaia');
  expect(await path.getAttribute('d')).not.toBe(before);
  await expect(page.locator('[data-poster-place-text]')).toContainText('Vila Nova de Gaia');

  await page.getByLabel('Concelho (opcional)').selectOption('');
  await page
    .getByLabel('Necessidade (opcional)')
    .selectOption({ label: 'Violência e insegurança' });
  await expect(url).toHaveText('dar-a-mao.vercel.app/ajuda/contactos-protecao');
  await expect(page.locator('[data-poster-sensitive]')).toBeVisible();

  await page.getByLabel('A5').check();
  await expect(page.locator('[data-poster]')).toHaveClass(/a5/);

  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-poster-form]')).toBeHidden();
  await expect(page.locator('h1')).toBeHidden();
  await expect(page.locator('[data-poster]')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the general poster is there, the share buttons are not', async ({ page }) => {
    await page.goto('/para-tecnicos');
    await expect(page.locator('[data-poster]')).toBeVisible();
    await expect(page.locator('[data-poster-form]')).toBeHidden();
    await expect(page.locator('[data-poster] svg.qr')).toBeVisible();
  });
});
