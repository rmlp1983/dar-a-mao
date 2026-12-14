/** Lint rules for TypeScript, Astro and plain JavaScript, plus security and privacy rules. */
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default [
  {
    // Build output and reports: generated, not source.
    ignores: [
      'dist/',
      'dist-fixtures/',
      '.astro/',
      'node_modules/',
      'playwright-report/',
      'test-results/',
    ],
  },
  // The recommended rule sets.
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    // The service worker runs in a worker, not a page.
    files: ['src/sw/**/*.js'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
    // Everything else can use browser and Node globals.
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Security: forbid dangerous DOM sinks and dynamic code.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Use textContent or DOM APIs.' },
        { property: 'outerHTML', message: 'Use DOM APIs.' },
        { property: 'insertAdjacentHTML', message: 'Use DOM APIs.' },
        { object: 'document', property: 'write', message: 'Not allowed.' },
        { object: 'localStorage', message: 'Privacy: never persist answers (ADR 002).' },
      ],
    },
  },
];
