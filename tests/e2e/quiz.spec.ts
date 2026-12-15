/** The questionnaire (F2–F3), with and without JavaScript, and its privacy guarantees. */
import { expect, test, type Page } from '@playwright/test';

/** Neutral codes and names that must never reach the network or the URL (ADR 002). */
const SECRETS = ['1317', 'gaia', 'a1', 'alimentacao', 'comida'];

/** Opens the questionnaire from the home page and waits until its script is ready. */
async function startQuiz(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: /Preciso de ajuda hoje/ }).click();
  await expect(page).toHaveURL(/\/encontrar-ajuda$/);
  await page.locator('#quiz[data-ready]').waitFor({ state: 'attached' });
}

test.describe('questionnaire with JavaScript', () => {
  test('reaches results in 4 taps, without answers in the URL or on the network', async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await startQuiz(page); // tap 1
    requests.length = 0;

    await page.getByRole('link', { name: 'Comida' }).click(); // tap 2
    await expect(page.getByRole('heading', { name: 'Onde estás?' })).toBeFocused();
    await page.getByRole('combobox', { name: 'Concelho' }).fill('vila nova gaia');
    await page.getByRole('option', { name: /Vila Nova de Gaia/ }).click(); // tap 3
    await page.getByRole('button', { name: 'Ver ajuda' }).click(); // tap 4

    await expect(page.getByRole('heading', { name: 'A ajuda que encontrámos' })).toBeFocused();
    await expect(page.locator('[data-summary]')).toHaveText('Comida, em Vila Nova de Gaia.');
    await expect(page).toHaveURL(/\/encontrar-ajuda$/);
    await expect(page).toHaveTitle('Guia Útil — Resultados');
    // Never a dead end: the 144 is always there.
    await expect(page.locator('[data-step="results"] a[href="tel:144"]').first()).toBeVisible();

    const leaked = requests.filter((u) => {
      const path = new URL(u).pathname + new URL(u).search;
      return SECRETS.some((s) => path.toLowerCase().includes(s));
    });
    expect(leaked, 'requests revealing the answers').toEqual([]);
  });

  test('says when there is nothing local yet, and keeps national help', async ({ page }) => {
    // Corvo: the smallest municipality, with no local food support published.
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('combobox', { name: 'Concelho' }).fill('Corvo');
    // Wait for the suggestions: on a slow runner Enter would otherwise submit the typed text.
    await expect(page.getByRole('option', { name: /Corvo/ }).first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await expect(page.locator('[data-empty-local]')).toContainText(
      'Ainda não temos recursos confirmados em Corvo',
    );
    await expect(page.locator('[data-empty-local] a')).toHaveAttribute('href', '/sugerir-recurso');
  });

  test('Back (browser and button) returns to the previous question', async ({ page }) => {
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('button', { name: 'Voltar' }).click();
    await expect(page.getByRole('heading', { name: 'Com o que precisas de ajuda?' })).toBeVisible();
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('button', { name: 'Prefiro não dizer' }).click();
    await expect(page.locator('[data-summary]')).toHaveText('Comida, em todo o país.');
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Onde estás?' })).toBeVisible();
  });

  test('accepts several needs', async ({ page }) => {
    await startQuiz(page);
    await page.getByRole('button', { name: 'Preciso de ajuda com várias coisas' }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByText('Escolhe pelo menos uma opção.')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Comida' }).check();
    await page.getByRole('checkbox', { name: 'Casa ou alojamento' }).check();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByRole('button', { name: 'Prefiro não dizer' }).click();
    await expect(page.locator('[data-summary]')).toHaveText(
      'Comida e Casa ou alojamento, em todo o país.',
    );
  });

  test('asks to choose a municipality from the list', async ({ page }) => {
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('combobox', { name: 'Concelho' }).fill('xqzw');
    await expect(page.getByText('Nenhum concelho encontrado. Verifica o nome.')).toBeAttached();
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await expect(page.getByRole('alert')).toContainText('Escolhe um concelho da lista');
    await expect(page.getByRole('combobox', { name: 'Concelho' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  test('accepts an exactly typed name without using the list', async ({ page }) => {
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('combobox', { name: 'Concelho' }).fill('matosinhos');
    await page.getByRole('combobox', { name: 'Concelho' }).blur();
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await expect(page.locator('[data-summary]')).toHaveText('Comida, em Matosinhos.');
  });

  test.describe('with location allowed', () => {
    test.use({
      geolocation: { latitude: 41.08, longitude: -8.58 },
      permissions: ['geolocation'],
    });
    test('finds the municipality on the device', async ({ page }) => {
      await startQuiz(page);
      await page.getByRole('link', { name: 'Comida' }).click();
      await page.getByRole('button', { name: 'Usar a minha localização' }).click();
      await expect(page.getByRole('combobox', { name: 'Concelho' })).toHaveValue(
        'Vila Nova de Gaia',
      );
      await expect(page.locator('[data-geo-result]')).toContainText('Parece que estás em');
    });
  });

  test('filters and situations never remove the emergency lines', async ({ page }) => {
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    await page.getByRole('button', { name: 'Prefiro não dizer' }).click();
    const chip = page.getByRole('button', { name: 'Aberto agora' });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await page.getByText('Alguma destas situações se aplica? (opcional)').click();
    await page.getByRole('checkbox', { name: 'Tenho 65 anos ou mais' }).check();
    await expect(page.locator('[data-step="results"] a[href="tel:112"]').first()).toBeVisible();
    await expect(page.locator('[data-step="results"] a[href="tel:144"]').first()).toBeVisible();
  });

  test('quick exit clears the answers', async ({ page }) => {
    await page.route('https://www.ipma.pt/**', (r) =>
      r.fulfill({ status: 200, contentType: 'text/html', body: '<title>IPMA</title>' }),
    );
    await startQuiz(page);
    await page.getByRole('link', { name: 'Comida' }).click();
    expect(await page.evaluate(() => sessionStorage.getItem('gu.q'))).toContain('a1');
    await page.getByRole('link', { name: 'Sair rápido' }).click();
    await expect(page).toHaveURL(/ipma\.pt/);
  });
});

test.describe('questionnaire without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('links and a GET form with neutral codes lead to pre-built results', async ({ page }) => {
    await page.goto('/encontrar-ajuda');
    await page.getByRole('link', { name: 'Comida' }).click();
    await expect(page).toHaveURL(/\/encontrar-ajuda\/a1$/);
    await page.getByLabel('Concelho').selectOption('1317');
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await expect(page).toHaveURL(/\/resultados\?c=a1&l=1317$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('A ajuda que encontrámos');
    await expect(page.getByText('Comida, em Vila Nova de Gaia.')).toBeVisible();
    await expect(page.locator('main a[href="tel:144"]').first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test('"Prefiro não dizer" shows national help', async ({ page }) => {
    await page.goto('/encontrar-ajuda/a2');
    await page.getByRole('button', { name: 'Ver ajuda' }).click();
    await expect(page).toHaveURL(/\/resultados\?c=a2&l=0$/);
    await expect(page.getByText('Casa ou alojamento, em todo o país.')).toBeVisible();
  });

  test('sensitive needs keep a neutral title and preview', async ({ page }) => {
    await page.goto('/resultados?c=a4&l=1317');
    await expect(page).toHaveTitle('Guia Útil — Contactos');
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      'Contactos e informação útil.',
    );
  });

  test('/resultados without answers is not a dead end', async ({ page }) => {
    await page.goto('/resultados?c=zz&l=1');
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Encontrar ajuda' }),
    ).toBeVisible();
    await expect(page.locator('main a[href="tel:112"]')).toBeVisible();
  });
});

test('the several-needs layout fits 320 px with large text (WCAG 1.4.10)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/encontrar-ajuda');
  await page.evaluate(() =>
    document.documentElement.style.setProperty('font-size', '125%', 'important'),
  );
  await page.getByRole('button', { name: 'Preciso de ajuda com várias coisas' }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('typing the municipality before the list has loaded still shows suggestions', async ({
  page,
}) => {
  // Hold the municipality list until the person has already typed.
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route('**/d/concelhos.json', async (route) => {
    await held;
    await route.continue();
  });
  await startQuiz(page);
  await page.getByRole('link', { name: 'Comida' }).click();
  await page.getByRole('combobox', { name: 'Concelho' }).fill('gaia');
  release();
  await expect(page.getByRole('option', { name: /Vila Nova de Gaia/ })).toBeVisible();
});
