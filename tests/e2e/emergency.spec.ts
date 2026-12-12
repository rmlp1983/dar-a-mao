import { expect, test } from '@playwright/test';

const PAGES = ['/', '/ajuda-urgente', '/pagina-que-nao-existe'];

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

for (const width of [320, 600, 768, 834, 1024, 1152, 1280]) {
  test(`no horizontal overflow at ${width} px (reflow, WCAG 1.4.10)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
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

test('the quick exit never covers the emergency links', async ({ page }) => {
  for (const width of [320, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const overlaps = await page.evaluate(() => {
      const exit = document.querySelector('.quick-exit')!.getBoundingClientRect();
      return [...document.querySelectorAll('.emergency a')].some((a) => {
        const r = a.getBoundingClientRect();
        return (
          r.left < exit.right && r.right > exit.left && r.top < exit.bottom && r.bottom > exit.top
        );
      });
    });
    expect(overlaps, `width ${width}`).toBe(false);
  }
});
