/** Automated accessibility check (axe, WCAG 2.2 AA) of the real pages, in light and dark mode. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** The pages checked. */
const PAGES = [
  '/',
  '/ajuda-urgente',
  '/pagina-que-nao-existe',
  '/encontrar-ajuda',
  '/encontrar-ajuda/a1',
  '/resultados?c=a1&l=1317',
  '/resultados',
  '/sugerir-recurso',
  '/ajuda/comida',
  '/ajuda/contactos-protecao',
  '/concelhos',
  '/concelho/vila-nova-de-gaia',
  '/apoios',
  '/documentos',
  '/pesquisa',
  '/para-tecnicos',
  '/sem-ligacao',
  '/en',
  '/en/urgent-help',
  '/en/find-help',
  '/en/find-help/a1',
  '/en/results?c=a1&l=1317',
  '/en/results',
  '/sobre',
  '/como-verificamos',
  '/privacidade',
  '/acessibilidade',
  '/aviso-legal',
  '/contribuir',
  '/seguranca-online',
];
/** Each page is checked in both colour schemes. */
const SCHEMES = ['light', 'dark'] as const;

for (const colorScheme of SCHEMES) {
  test.describe(`axe (${colorScheme})`, () => {
    test.use({ colorScheme });
    for (const path of PAGES) {
      test(`no serious or critical violations on ${path}`, async ({ page }) => {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const blocking = violations.filter(
          (v) => v.impact === 'serious' || v.impact === 'critical',
        );
        expect(
          blocking.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`),
          'axe violations',
        ).toEqual([]);
      });
    }
  });
}

test('keyboard: skip link is first and moves focus to main', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Saltar para o conteúdo' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('touch targets are at least 44 × 44 px', async ({ page }) => {
  await page.goto('/ajuda-urgente');
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('header a, .btn, .quick-exit')]
      .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
      .map((el) => ({ text: el.textContent?.trim(), rect: el.getBoundingClientRect() }))
      .filter(({ rect }) => rect.height < 44 || rect.width < 44)
      .map(({ text, rect }) => `${text} ${Math.round(rect.width)}×${Math.round(rect.height)}`),
  );
  expect(small).toEqual([]);
});

test.describe('questionnaire steps (with JavaScript)', () => {
  for (const colorScheme of SCHEMES) {
    test(`no serious violations on the place and results steps (${colorScheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/encontrar-ajuda');
      await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
      await page.getByRole('link', { name: 'Comida' }).click();
      await page.getByRole('combobox', { name: 'Concelho' }).fill('gaia');
      const check = async () => {
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        return violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
      };
      expect(await check(), 'place step').toEqual([]);
      await page.getByRole('option', { name: /Vila Nova de Gaia/ }).click();
      await page.getByRole('button', { name: 'Ver ajuda' }).click();
      await expect(page.getByRole('heading', { name: 'A ajuda que encontrámos' })).toBeVisible();
      expect(await check(), 'results step').toEqual([]);
    });
  }
});
