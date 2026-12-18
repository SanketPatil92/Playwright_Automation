import { test as setup } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { ADMIN_STORAGE_STATE, env } from '../utils/env';
import { ApiClient } from '../utils/api-client';

/**
 * "setup" project: runs once before the ui/e2e projects (see `dependencies`
 * in playwright.config.ts) and saves an authenticated admin session to disk.
 *
 * We log in through the API (via ApiClient) rather than the login form: it is faster and
 * doesn't depend on the login UI (which has its own test in admin-login.spec.ts).
 * `request.storageState()` captures the `token` cookie the API sets, in the
 * same format a browser context can load via `storageState`.
 */
setup('authenticate as admin', async ({ request }) => {
  // ApiClient.login() retries transient 5xx and stores the cookie on `request`.
  await new ApiClient(request).login(env.adminUsername, env.adminPassword);

  fs.mkdirSync(path.dirname(ADMIN_STORAGE_STATE), { recursive: true });
  await request.storageState({ path: ADMIN_STORAGE_STATE });
});
