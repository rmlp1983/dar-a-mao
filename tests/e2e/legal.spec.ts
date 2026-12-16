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

test('the name of the person responsible always links to their public profile', async ({
  page,
}) => {
  for (const path of ['/privacidade', '/aviso-legal', '/sobre']) {
    await page.goto(path);
    await expect(
      page.locator('main').getByRole('link', { name: 'Ricardo Pereira' }),
    ).toHaveAttribute('href', 'https://www.linkedin.com/in/ricardo-pereira-03385914a/');
  }
});

test('every page points to the public address dar-a-mao.pt', async ({ page }) => {
  await page.goto('/sobre');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://dar-a-mao.pt/sobre',
  );
});

test('contributions get the same licences, and the municipality data is credited', async ({
  page,
}) => {
  await page.goto('/contribuir');
  await expect(page.locator('main')).toContainText('fica com a mesma licença do guia');
  await page.goto('/como-verificamos');
  await expect(page.locator('main')).toContainText('Carta Administrativa Oficial de Portugal');
  await expect(page.getByRole('link', { name: 'Direção-Geral do Território' })).toHaveAttribute(
    'href',
    'https://www.dgterritorio.gov.pt/',
  );
  // The CC BY dataset of the Lojas and Espaços Cidadão is credited, with its licence.
  await expect(
    page.getByRole('link', { name: 'Pontos de Atendimento de Serviços Públicos' }),
  ).toHaveAttribute(
    'href',
    'https://dados.gov.pt/datasets/pontos-de-atendimento-de-servicos-publicos',
  );
  await expect(page.getByRole('link', { name: 'CC BY 4.0' })).toBeVisible();
});
