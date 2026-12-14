/**
 * Emergency safety on every key page: the 112/144 bar works without JavaScript, the quick
 * exit works as a plain link, tab titles are neutral, and nothing overflows sideways.
 */
import { expect, test } from '@playwright/test';

/** Pages that must always show the emergency bar. */
const PAGES = [
  '/',
  '/ajuda-urgente',
  '/pagina-que-nao-existe',
  '/encontrar-ajuda',
  '/encontrar-ajuda/a1',
  '/resultados?c=a1&l=1317',
  '/resultados',
  '/sugerir-recurso',
];

test.describe('emergency bar without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const path of PAGES) {
    test(`is visible with tel: links on ${path}`, async ({ page }) => {
      await page.goto(path);
      const bar = page.getByRole('region', { name: 'Contactos de emergência' });
      await expect(bar).toBeVisible();
      await expect(bar.getByRole('link', { name: 'Ligar 112 — Emergência' })).toHaveAttribute(
        'href',
        'tel:112',
      );
      await expect(
        bar.getByRole('link', { name: 'Ligar 144 — Emergência Social' }),
      ).toHaveAttribute('href', 'tel:144');
      await expect(bar.getByRole('link', { name: 'Mais linhas de ajuda' })).toHaveAttribute(
        'href',
        '/ajuda-urgente',
      );
    });
  }

  test('the quick exit still works as a plain link', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Sair rápido' })).toHaveAttribute(
      'href',
      'https://www.ipma.pt/',
    );
  });
});

test('tab titles are neutral', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  await expect(page).toHaveTitle('Guia Útil — Ajuda urgente');
  await page.goto('/');
  await expect(page).toHaveTitle(/^Guia Útil/);
});

test('the emergency bar stays in view when scrolling on a tall screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ajuda-urgente');
  await page.mouse.wheel(0, 2000);
  await expect(page.getByRole('link', { name: 'Ligar 112 — Emergência' })).toBeInViewport();
});

/** Screen widths checked for horizontal overflow, from a small phone to a desktop. */
const WIDTHS = [320, 600, 768, 834, 1024, 1152, 1280];
// 100 %: default; 125 %: large text setting (also stands in for wider system fonts).
const TEXT_SIZES = ['100%', '125%'];

for (const textSize of TEXT_SIZES)
  for (const width of WIDTHS) {
    test(`no horizontal overflow at ${width} px, text ${textSize} (reflow, WCAG 1.4.10)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of PAGES) {
        await page.goto(path);
        // CSSOM, not an inline <style>: the strict CSP (served in tests too) blocks the latter.
        await page.evaluate(
          (size) => document.documentElement.style.setProperty('font-size', size, 'important'),
          textSize,
        );
        const overflow = await page.evaluate(() => {
          const inner = document.querySelector('.emergency-inner')!;
          return Math.max(
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
            inner.scrollWidth - inner.clientWidth,
          );
        });
        expect(overflow, path).toBeLessThanOrEqual(0);
      }
    });
  }

for (const textSize of TEXT_SIZES)
  test(`the quick exit never covers the emergency links, text ${textSize}`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await page.evaluate(
        (size) => document.documentElement.style.setProperty('font-size', size, 'important'),
        textSize,
      );
      const covered = await page.evaluate(() => {
        const exit = document.querySelector('.quick-exit')!.getBoundingClientRect();
        return [...document.querySelectorAll<HTMLElement>('.emergency a')]
          .filter((a) => {
            const r = a.getBoundingClientRect();
            return (
              r.left < exit.right &&
              r.right > exit.left &&
              r.top < exit.bottom &&
              r.bottom > exit.top
            );
          })
          .map((a) => a.textContent?.trim());
      });
      expect.soft(covered, `width ${width}`).toEqual([]);
    }
  });
