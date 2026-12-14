import { defineConfig, devices } from '@playwright/test';

/** The real site (dist/) and the build with fake records (dist-fixtures/, npm run build:fixtures). */
const PORT = 4321;
const FIXTURES_PORT = 4322;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
    trace: 'retain-on-failure',
  },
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
