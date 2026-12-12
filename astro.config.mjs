// @ts-check
import { defineConfig } from 'astro/config';
import { unresolvedPlaceholders } from './src/config/site.ts';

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
  // ⚠ Update once the Vercel project URL (or own domain) is known.
  site: 'https://dar-a-mao.vercel.app',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    // External stylesheets keep the CSP free of 'unsafe-inline'.
    inlineStylesheets: 'never',
  },
  vite: {
    // Never inline scripts or assets as data: URLs or inline tags (strict CSP).
    build: { assetsInlineLimit: 0 },
  },
  i18n: {
    locales: ['pt', 'en'],
    defaultLocale: 'pt',
    routing: { prefixDefaultLocale: false },
  },
  devToolbar: { enabled: false },
  prefetch: false,
  integrations: [placeholderGuard()],
});
