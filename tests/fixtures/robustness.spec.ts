/**
 * Phase 7 — WCAG checks that axe cannot do: reflow at 320 CSS px (= 400% zoom), text
 * spacing (1.4.12), forced colours and keyboard-only use of the main journey.
 */
import { expect, test, type Page } from '@playwright/test';

/** The pages checked. */
const PAGES = [
  '/',
  '/ajuda-urgente',
  '/encontrar-ajuda',
  '/encontrar-ajuda/a1',
  '/r/1317/a1',
  '/ajuda/comida',
  '/concelho/vila-nova-de-gaia',
  '/recurso/cantina-exemplo-gaia',
  '/apoios',
  '/apoios/apoio-exemplo-renda',
  '/documentos/documento-exemplo',
  '/pesquisa',
  '/para-tecnicos',
  '/privacidade',
  '/seguranca-online',
  '/en',
  '/en/find-help',
  '/en/urgent-help',
];

/** Whether the page scrolls sideways, and the first elements that stick out. */
async function overflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 && r.right > doc.clientWidth + 1 && !el.closest('[hidden], .visually-hidden')
        );
      })
      .slice(0, 3)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
    return { scroll: doc.scrollWidth > doc.clientWidth + 1, wide };
  });
}

for (const path of PAGES) {
  test(`400% zoom (320 px): no horizontal scroll on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    expect(await overflow(page)).toEqual({ scroll: false, wide: [] });
  });
}

test.describe('text spacing (WCAG 1.4.12)', () => {
  // The test style is injected, which the site CSP rightly refuses.
  test.use({ bypassCSP: true });
  for (const path of ['/', '/encontrar-ajuda', '/r/1317/a1', '/recurso/cantina-exemplo-gaia']) {
    test(`nothing is cut off on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(path);
      await page.addStyleTag({
        content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`,
      });
      expect(await overflow(page)).toEqual({ scroll: false, wide: [] });
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('a, button, label, h1, h2, h3, p')]
          .filter((el) => {
            if (el.closest('[hidden], .visually-hidden') || !el.offsetParent) return false;
            const s = getComputedStyle(el);
            const hides = s.overflow !== 'visible' || s.textOverflow === 'ellipsis';
            return (
              hides &&
              (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
            );
          })
          .map((el) => el.textContent?.trim().slice(0, 40)),
      );
      expect(clipped).toEqual([]);
    });
  }
});

test.describe('forced colours (Windows high contrast)', () => {
  test.use({ forcedColors: 'active' });
  test('focus stays visible and buttons keep a border', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const s = getComputedStyle(el);
      return { tag: el.tagName, outline: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(focused.outline).not.toBe('none');
    expect(focused.width).toBeGreaterThanOrEqual(2);
    const callBorder = await page
      .locator('.emergency a[href="tel:112"]')
      .evaluate((el) => getComputedStyle(el).borderStyle);
    expect(callBorder).not.toBe('none');
  });
});

test('the whole questionnaire works with the keyboard only', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/encontrar-ajuda');
  await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
  // Tab to the first need ("Comida") and open it.
  const comida = page.getByRole('link', { name: 'Comida' });
  for (let i = 0; i < 40 && !(await comida.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(comida).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Onde estás?' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Concelho' })).toBeFocused();
  await page.keyboard.type('gaia');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Concelho' })).toHaveValue('Vila Nova de Gaia');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Ver ajuda' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'A ajuda que encontrámos' })).toBeFocused();
  // The first card's call button is reachable by Tab.
  const call = page.getByRole('link', { name: 'Ligar 220 000 001' });
  for (let i = 0; i < 40 && !(await call.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(call).toBeFocused();
});
