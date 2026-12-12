import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/ajuda-urgente', '/pagina-que-nao-existe'];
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
