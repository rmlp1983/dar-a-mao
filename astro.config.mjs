// @ts-check
import { defineConfig } from 'astro/config';
import { unresolvedPlaceholders } from './src/config/site.ts';
import { loadDataset } from './src/lib/data/load.ts';

/**
 * Validates everything under data/ before building (secções 6 e 8).
 * Any error fails the build; warnings are printed for the verification report.
 */
function dataGuard() {
  return {
    name: 'data-guard',
    hooks: {
      'astro:build:start': () => {
        // Test fixtures must never reach a deploy (they are fake services).
        if (process.env.DATA_DIR && (process.env.VERCEL || process.env.VERCEL_ENV)) {
          throw new Error('DATA_DIR is for the E2E fixtures build only and is refused on Vercel.');
        }
        if (process.env.DATA_DIR) console.warn(`⚠ Using test records from ${process.env.DATA_DIR}`);
        const data = loadDataset();
        for (const w of data.warnings) console.warn(`⚠ ${w}`);
        if (data.errors.length) {
          throw new Error(
            `Data validation failed (${data.errors.length} error(s)). Run "npm run data:report".\n- ${data.errors.join('\n- ')}`,
          );
        }
        console.log(
          `✓ data: ${data.published.resources.length} resource(s), ${data.published.benefits.length} benefit(s) and ${data.published.documents.length} document(s) published`,
        );
      },
    },
  };
}

/** Fails production deploys while site settings still hold placeholders (never invent data). */
function placeholderGuard() {
  return {
    name: 'placeholder-guard',
    hooks: {
      'astro:build:start': () => {
        const pending = unresolvedPlaceholders();
        if (pending.length === 0) return;
        const message = `Placeholder values in src/config/site.ts: ${pending.join(', ')}`;
        if (process.env.VERCEL_ENV === 'production') throw new Error(message);
        console.warn(`⚠ ${message} (allowed outside production)`);
      },
    },
  };
}

// Static output only: no server, no adapter. See docs/adr/001 and 005.
export default defineConfig({
  // The public address: canonical URLs, security.txt, share links and poster QR codes use it.
  site: 'https://dar-a-mao.pt',
  output: 'static',
  // dist-fixtures for the E2E build with test records (npm run build:fixtures).
  outDir: process.env.OUT_DIR || 'dist',
  // Plain .html files, no trailing slashes: /sobre is served from sobre.html.
  trailingSlash: 'never',
  build: {
    format: 'file',
    // External stylesheets keep the CSP free of 'unsafe-inline'.
    inlineStylesheets: 'never',
  },
  vite: {
    // Never inline scripts or assets as data: URLs or inline tags (strict CSP).
    // One stylesheet for the whole site (phase 7): every page needs a single CSS request
    // before the first paint, and later pages reuse it from the cache.
    build: { assetsInlineLimit: 0, cssCodeSplit: false },
  },
  // Portuguese at the root (/), English under /en.
  i18n: {
    locales: ['pt', 'en'],
    defaultLocale: 'pt',
    routing: { prefixDefaultLocale: false },
  },
  // No dev toolbar or link prefetching: nothing loads that the person did not ask for.
  devToolbar: { enabled: false },
  prefetch: false,
  integrations: [placeholderGuard(), dataGuard()],
});
