/**
 * F4–F6 pages, tested on the build with fake records (npm run build:fixtures → dist-fixtures).
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Fails the test on any console error (CSP violations included) or uncaught error. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Serious or critical axe violations on the page, as readable lines (empty when fine). */
async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
}

test.describe('resource page (F4)', () => {
  test('shows every field, map links, checklist and structured data', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/recurso/cantina-exemplo-gaia');
    await expect(page).toHaveTitle('Guia Útil — Cantina Exemplo de Gaia');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cantina Exemplo de Gaia');
    const crumbs = page.getByRole('navigation', { name: 'Estás aqui' });
    await expect(crumbs.getByRole('link', { name: 'Comida' })).toHaveAttribute(
      'href',
      '/ajuda/comida',
    );

    await expect(page.getByText('Vila Nova de Gaia.')).toBeVisible();
    await expect(page.getByText('português, inglês.', { exact: false })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ligar 220 000 001' })).toHaveAttribute(
      'href',
      'tel:220000001',
    );
    await expect(page.getByRole('link', { name: 'Abrir no mapa' })).toHaveAttribute(
      'href',
      /openstreetmap\.org\/\?mlat=41\.12&mlon=-8\.61/,
    );
    await expect(page.getByRole('link', { name: /app de mapas/ })).toHaveAttribute(
      'href',
      'geo:41.12,-8.61',
    );
    await expect(page.getByText('Acessibilidade: Entrada sem degraus.')).toBeVisible();
    await expect(page.locator('.open-status').first()).toBeVisible();

    // Steps, then the checklist: linked document and a plain item. Ticks are never stored.
    await expect(page.locator('.steps li')).toHaveCount(2);
    const doc = page.getByRole('checkbox', { name: 'Documento de Exemplo' });
    await doc.check();
    await expect(doc).toBeChecked();
    await expect(
      page.getByRole('checkbox', { name: 'Comprovativo de morada recente' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /O que é e onde pedir: Documento de Exemplo/ }),
    ).toHaveAttribute('href', '/documentos/documento-exemplo');
    // Reading (not writing) storage to prove the ticks are never persisted.
    // eslint-disable-next-line no-restricted-properties
    expect(await page.evaluate(() => sessionStorage.length + localStorage.length)).toBe(0);

    await expect(page.getByText('Verificado em nov/2026')).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Reportar erro nesta página por email/ }),
    ).toHaveAttribute(
      'href',
      /^mailto:.*subject=Erro%20na%20p%C3%A1gina%20%2Frecurso%2Fcantina-exemplo-gaia/,
    );

    const ld = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent())!,
    );
    expect(ld['@type']).toBe('Service');
    expect(ld.url).toBe('https://dar-a-mao.vercel.app/recurso/cantina-exemplo-gaia');
    expect(ld.availableChannel[0].servicePhone.telephone).toBe('+351220000001');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://dar-a-mao.vercel.app/recurso/cantina-exemplo-gaia',
    );
    expect(errors, 'console errors (CSP included)').toEqual([]);
  });

  test('a sensitive resource has a neutral path, title and preview', async ({ page }) => {
    await page.goto('/ajuda/contactos-protecao');
    await expect(page).toHaveTitle('Guia Útil — Contactos');
    const details = page.getByRole('link', { name: 'Ver detalhes de Linha Exemplo de Proteção' });
    const href = await details.getAttribute('href');
    expect(href).toMatch(/^\/recurso\/c-[0-9a-f]{8}$/);
    await details.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page).toHaveTitle('Guia Útil — Contactos');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      'Guia Útil — Contactos',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Linha Exemplo de Proteção');
  });
});

test.describe('official sources', () => {
  test('open in a new tab, and screen readers are told', async ({ page }) => {
    for (const path of [
      '/recurso/cantina-exemplo-gaia',
      '/apoios/apoio-exemplo-renda',
      '/r/1317/a1',
    ]) {
      await page.goto(path);
      const source = page.getByRole('link', { name: 'Fonte de exemplo (abre noutro separador)' });
      await expect(source.first()).toHaveAttribute('target', '_blank');
      await expect(source.first()).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  test('of sensitive records stay in the same tab, so the quick exit leaves nothing open', async ({
    page,
  }) => {
    await page.goto('/ajuda/contactos-protecao');
    await page.getByRole('link', { name: 'Ver detalhes de Linha Exemplo de Proteção' }).click();
    const source = page.getByRole('link', { name: 'Fonte de exemplo', exact: true });
    await expect(source).toHaveCount(1);
    await expect(source).not.toHaveAttribute('target', /.*/);
    // The card in the results for the sensitive need (no municipality given).
    await page.goto('/r/0/a4');
    const onCard = page.locator('.resource-provenance a');
    await expect(onCard).toHaveCount(1);
    await expect(onCard).not.toHaveAttribute('target', /.*/);
  });
});

test.describe('need and municipality pages (F5)', () => {
  test('a need page lists national services, benefits and municipalities', async ({ page }) => {
    await page.goto('/ajuda/casa');
    await expect(page.getByRole('link', { name: 'Apoio Exemplo à Renda' })).toHaveAttribute(
      'href',
      '/apoios/apoio-exemplo-renda',
    );
    await page.goto('/ajuda/comida');
    await expect(page.getByRole('link', { name: 'Vila Nova de Gaia' })).toHaveAttribute(
      'href',
      '/concelho/vila-nova-de-gaia/comida',
    );
    await expect(
      page.getByRole('link', { name: 'Procurar ajuda no meu concelho' }),
    ).toHaveAttribute('href', '/encontrar-ajuda/a1');
  });

  test('a municipality with local services shows them, by need', async ({ page }) => {
    await page.goto('/concelho/vila-nova-de-gaia');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajuda em Vila Nova de Gaia');
    await expect(page.getByRole('heading', { name: 'Cantina Exemplo de Gaia' })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await page.goto('/concelho/vila-nova-de-gaia/comida');
    await expect(
      page.getByRole('heading', { name: 'Em Vila Nova de Gaia', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cantina Exemplo de Gaia' })).toBeVisible();
  });

  test('a municipality without local services says so and stays out of search engines', async ({
    page,
  }) => {
    await page.goto('/concelho/porto');
    await expect(
      page
        .getByText('Ainda não temos serviços locais confirmados no Porto', { exact: false })
        .or(page.getByText('Ainda não temos serviços locais confirmados em Porto')),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('a[href="tel:144"]').first()).toBeVisible();
    const res = await page.goto('/concelho/porto/comida');
    expect(res?.status()).toBe(404);
  });
});

test.describe('benefits and documents (F6)', () => {
  test('a benefit guide has the fixed sections, the notice and the disclaimer', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/apoios/apoio-exemplo-renda');
    await expect(page.getByText('Mudança anunciada.')).toBeVisible();
    const headings = await page.locator('main h2').allTextContents();
    expect(headings).toEqual([
      'O que é',
      'Quem pode pedir',
      'O que recebes',
      'Documentos',
      'Como pedir',
      'Prazos',
      'Onde pedir ajuda',
      'Fonte',
      'Encontraste um erro?',
    ]);
    await expect(
      page.getByText(
        'Esta informação é um resumo. As regras e os valores podem mudar. Confirma sempre na fonte oficial ou no atendimento.',
      ),
    ).toBeVisible();
    await expect(page.getByText('De todas as pessoas da casa.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cantina Exemplo de Gaia' })).toHaveAttribute(
      'href',
      '/recurso/cantina-exemplo-gaia',
    );
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('a document page links back to the benefits that ask for it', async ({ page }) => {
    await page.goto('/documentos');
    await page.getByRole('link', { name: 'Documento de Exemplo' }).click();
    await expect(page).toHaveURL(/\/documentos\/documento-exemplo$/);
    await expect(
      page.getByRole('heading', { name: 'Se não tiveres este documento' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Apoio Exemplo à Renda' })).toBeVisible();
  });
});

test.describe('search (F5)', () => {
  test('finds pages on the device, by synonym and with typos, without sending the words', async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await page.goto('/pesquisa');
    const box = page.getByRole('searchbox', { name: 'O que procuras?' });
    await box.fill('fome');
    await expect(page.locator('[data-search-results] a').first()).toHaveText('Comida');
    await box.fill('cantina gaya');
    await expect(page.locator('[data-search-results] a').first()).toHaveText(
      'Cantina Exemplo de Gaia',
    );
    await expect(page.getByRole('status')).toHaveText(/Encontrámos \d+ resultados?\./);
    await box.press('Enter');
    await expect(page).toHaveURL(/\/pesquisa$/);
    await box.fill('xyzzyq');
    await expect(page.getByRole('status')).toContainText('Não encontrámos nada');
    const leaked = requests.filter((u) => /fome|cantina|gay|xyzzy/i.test(u));
    expect(leaked).toEqual([]);
  });
});

test.describe('questionnaire with data', () => {
  test('shows the local card with its details link', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/encontrar-ajuda');
    await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('combobox', { name: 'Concelho' }).fill('vila nova gaia');
    await page.getByRole('option', { name: /Vila Nova de Gaia/ }).click();
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    const card = page.locator('[data-step="results"] article', {
      hasText: 'Cantina Exemplo de Gaia',
    });
    await expect(card).toBeVisible();
    await expect(card.getByRole('link', { name: /Ver detalhes/ })).toHaveAttribute(
      'href',
      '/recurso/cantina-exemplo-gaia',
    );
  });
});

/** Pages with fake data that axe also checks. */
const A11Y_PAGES = [
  '/recurso/cantina-exemplo-gaia',
  '/ajuda/comida',
  '/ajuda/contactos-protecao',
  '/concelho/vila-nova-de-gaia',
  '/concelho/vila-nova-de-gaia/comida',
  '/apoios',
  '/apoios/apoio-exemplo-renda',
  '/documentos/documento-exemplo',
  '/pesquisa',
];
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe with data (${colorScheme})`, () => {
    test.use({ colorScheme });
    for (const path of A11Y_PAGES) {
      test(`no serious or critical violations on ${path}`, async ({ page }) => {
        await page.goto(path);
        if (path === '/pesquisa') {
          await page.getByRole('searchbox').fill('comida');
          await expect(page.locator('[data-search-results] li').first()).toBeVisible();
        }
        expect(await axe(page)).toEqual([]);
      });
    }
  });
}

test('320 px wide: the resource page reflows without horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/recurso/cantina-exemplo-gaia');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test.describe('share (F8)', () => {
  test('copies a plain message with names, phones and links when Web Share is missing', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.goto('/concelho/vila-nova-de-gaia');
    await page.getByRole('button', { name: 'Partilhar estes contactos' }).click();
    await expect(page.locator('[data-share-status]')).toContainText('Mensagem copiada');
    // The Windows clipboard turns \n into \r\n.
    const text = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(text).toContain('Cantina Exemplo de Gaia\nTelefone: 220 000 001\n');
    expect(text).toContain('/recurso/cantina-exemplo-gaia');
    expect(text).toContain('112');
  });

  test('uses Web Share when there is one', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', {
        value: async (d: ShareData) => {
          (window as unknown as { shared: ShareData }).shared = d;
        },
        configurable: true,
      });
    });
    await page.goto('/recurso/cantina-exemplo-gaia');
    await page.getByRole('button', { name: 'Partilhar estes contactos' }).click();
    const shared = await page.evaluate(() => (window as unknown as { shared: ShareData }).shared);
    expect(shared.text).toMatch(
      /^Contactos de ajuda:\n\nCantina Exemplo de Gaia\nTelefone: 220 000 001\nhttp/,
    );
  });
});

test.describe('English and error reports (F10, F11)', () => {
  test('English results: interface in English, service content marked as Portuguese', async ({
    page,
  }) => {
    await page.goto('/en/r/1317/a1');
    const card = page.locator('article.resource').first();
    await expect(card.getByRole('heading', { name: 'Cantina Exemplo de Gaia' })).toHaveAttribute(
      'lang',
      'pt-PT',
    );
    await expect(card.locator('.resource-what')).toHaveAttribute('lang', 'pt-PT');
    await expect(card.getByRole('link', { name: 'Call 220 000 001' })).toBeVisible();
    await expect(card).toContainText('Weekdays, 9:00 to 17:00');
    await expect(card).toContainText('Checked in Nov 2026');
    await expect(card.getByRole('link', { name: /More details/ })).toHaveAttribute(
      'hreflang',
      'pt-PT',
    );
    await expect(page.getByRole('main')).toContainText('only available in Portuguese');
  });

  test('the Portuguese results do not mark content with another language', async ({ page }) => {
    await page.goto('/r/1317/a1');
    await expect(page.locator('article.resource [lang]')).toHaveCount(0);
  });

  test('reporting an error opens the GitHub form with the page filled in', async ({ page }) => {
    await page.goto('/recurso/cantina-exemplo-gaia');
    const href = await page.getByRole('link', { name: /Reportar no GitHub/ }).getAttribute('href');
    const url = new URL(href!);
    expect(url.searchParams.get('template')).toBe('informacao-errada.yml');
    expect(url.searchParams.get('pagina')).toBe('/recurso/cantina-exemplo-gaia');
  });
});
