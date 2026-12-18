import { test as base, Page } from '@playwright/test';
import { ApiClient } from '../utils/api-client';
import { ADMIN_STORAGE_STATE } from '../utils/env';
import { HomePage } from '../pages/HomePage';
import { ReservationPage } from '../pages/ReservationPage';
import { AdminLoginPage } from '../pages/AdminLoginPage';
import { AdminRoomPage } from '../pages/AdminPages';

/**
 * Custom fixtures: the framework's dependency-injection layer.
 *
 * A test asks for what it needs by name, e.g. `async ({ homePage, adminApi }) => ...`,
 * and Playwright builds it before the test and tears it down after. Each fixture's
 * code before `use(...)` is setup; code after is teardown.
 *
 * Tests import `test`/`expect` from THIS file instead of '@playwright/test'.
 */
type Fixtures = {
  /** Unauthenticated API client (public endpoints). */
  api: ApiClient;
  /** API client already logged in as admin. */
  adminApi: ApiClient;
  /** A browser page that is already logged in as admin (loads the saved storage state). */
  adminPage: Page;

  homePage: HomePage;
  reservationPage: ReservationPage;
  adminLoginPage: AdminLoginPage;
  adminRoomPage: AdminRoomPage;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ApiClient(request));
  },

  adminApi: async ({ request }, use) => {
    const client = new ApiClient(request);
    await client.login();
    await use(client);
  },

  // A separate browser context with the admin cookie, so a test can use both
  // `page` (anonymous visitor) and `adminPage` (admin) side by side.
  adminPage: async ({ browser }, use) => {
    const context = await browser.newContext({ storageState: ADMIN_STORAGE_STATE });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  reservationPage: async ({ page }, use) => {
    await use(new ReservationPage(page));
  },
  adminLoginPage: async ({ page }, use) => {
    await use(new AdminLoginPage(page));
  },
  adminRoomPage: async ({ adminPage }, use) => {
    await use(new AdminRoomPage(adminPage));
  },
});

export { expect } from '@playwright/test';
