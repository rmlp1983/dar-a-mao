/** End-to-end and accessibility tests in a real browser, on a phone and a desktop screen. */
import { defineConfig, devices } from '@playwright/test';

/** The real site (dist/) and the build with fake records (dist-fixtures/, npm run build:fixtures). */
const PORT = 4321;
const FIXTURES_PORT = 4322;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retry once on CI, where machines are slower; never locally, so flaky tests show up.
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    // Portuguese, Lisbon time, and a trace kept when a test fails.
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
    trace: 'retain-on-failure',
  },
  // Real-site tests and fake-record tests, each on a phone and a desktop screen.
  projects: [
    {
      name: 'mobile',
      testMatch: ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts'],
      use: { ...devices['Pixel 5'], baseURL: `http://localhost:${PORT}` },
    },
    {
      name: 'desktop',
      testMatch: ['e2e/**/*.spec.ts', 'a11y/**/*.spec.ts'],
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}` },
    },
    {
      name: 'fixtures-mobile',
      testMatch: ['fixtures/**/*.spec.ts'],
      use: { ...devices['Pixel 5'], baseURL: `http://localhost:${FIXTURES_PORT}` },
    },
    {
      name: 'fixtures-desktop',
      testMatch: ['fixtures/**/*.spec.ts'],
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${FIXTURES_PORT}` },
    },
  ],
  // One local server per build, with the same headers as Vercel (scripts/serve.mjs).
  webServer: [
    {
      command: `node scripts/serve.mjs ${PORT} dist`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `node scripts/serve.mjs ${FIXTURES_PORT} dist-fixtures`,
      url: `http://localhost:${FIXTURES_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
