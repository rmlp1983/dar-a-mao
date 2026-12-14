#!/usr/bin/env node
/**
 * Builds the site with the fake records in tests/fixtures/data into dist-fixtures/,
 * with a fixed date, for the E2E tests of pages that need data (F4–F6).
 * Taxonomy and geography still come from data/.
 */
import { spawnSync } from 'node:child_process';

// Run the normal Astro build with the fake records, a separate output folder and a fixed date.
const result = spawnSync('npx', ['astro', 'build'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    DATA_DIR: 'tests/fixtures/data',
    OUT_DIR: 'dist-fixtures',
    BUILD_DATE: '2026-12-01',
  },
});
process.exit(result.status ?? 1);
