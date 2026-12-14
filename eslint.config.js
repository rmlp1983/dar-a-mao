import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default [
  {
    ignores: [
      'dist/',
      'dist-fixtures/',
      '.astro/',
      'node_modules/',
      'playwright-report/',
      'test-results/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ['src/sw/**/*.js'],
    languageOptions: { globals: { ...globals.serviceworker } },
  },
  {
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
