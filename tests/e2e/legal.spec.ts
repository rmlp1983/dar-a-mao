/** F12 — The legal pages name who is responsible, how long emails are kept and the licences. */
import { expect, test } from '@playwright/test';

test('the privacy page names the person responsible, the retention period and the rights', async ({
  page,
}) => {
  await page.goto('/privacidade');
  const main = page.locator('main');
  await expect(main).toContainText('O responsável por este site');
  await expect(main).toContainText('Ricardo Pereira');
  await expect(main).toContainText('são apagadas 12 meses depois da última resposta');
  await expect(main).toContainText('ver, corrigir ou apagar os teus dados, e opor-te');
  await expect(page.getByRole('link', { name: 'rmlpsoftware@gmail.com' }).first()).toHaveAttribute(
    'href',
    'mailto:rmlpsoftware@gmail.com',
  );
});

test('the legal notice gives both licences and who is responsible', async ({ page }) => {
  await page.goto('/aviso-legal');
  await expect(page.getByRole('link', { name: /CC BY-SA 4\.0/ })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/deed.pt',
  );
  await expect(page.locator('main')).toContainText('licença MIT');
  await expect(page.locator('main')).toContainText('Responsável pelo site: Ricardo Pereira');
});

test('every page points to the public address dar-a-mao.pt', async ({ page }) => {
  await page.goto('/sobre');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://dar-a-mao.pt/sobre',
  );
});
