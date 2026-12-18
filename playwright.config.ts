import { defineConfig, devices } from '@playwright/test';
import { env } from './utils/env';

/**
 * Playwright configuration. See https://playwright.dev/docs/test-configuration
 *
 * Projects:
 *   setup → logs in once and saves admin auth state (fixtures/auth.setup.ts)
 *   api   → tests/api, HTTP only, no browser launched
 *   ui    → tests/ui, Chromium
 *   e2e   → tests/e2e, Chromium, mixes API + UI
 *
 * Run one with:  npx playwright test --project=api
 */
export default defineConfig({
  // The demo site is public and occasionally slow, so allow a bit more time.
  timeout: 45_000,
  expect: { timeout: 10_000 },

  fullyParallel: true,
  // Fail CI if someone commits `test.only`.
  forbidOnly: !!process.env.CI,
  // One retry locally, two on CI. A retry is also what triggers trace capture below.
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 2 : undefined,

  // `list` for the console, `html` for the browsable report in playwright-report/.
  reporter: [['list'], ['html', { open: 'never' }]],

  // Defaults shared by every project.
  use: {
    baseURL: env.baseURL,
    trace: 'on-first-retry', // full trace (DOM snapshots, network, console) when a test is retried
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testDir: './fixtures',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'api',
      testDir: './tests/api',
      // No browser needed: these tests only use the `request` fixture.
    },
    {
      name: 'ui',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    {
      name: 'e2e',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
  ],
});
