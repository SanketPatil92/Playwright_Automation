import { test, expect } from '../../fixtures/test-fixtures';
import { AdminNav } from '../../pages/AdminPages';
import { env } from '../../utils/env';

test.describe('Admin login', () => {
  // This test exercises the login form itself, so it deliberately does NOT use
  // the pre-authenticated `adminPage` fixture: it starts from a fresh, logged-out page.
  test('admin can log in with valid credentials', async ({ page, adminLoginPage }) => {
    await adminLoginPage.goto();
    await adminLoginPage.login(env.adminUsername, env.adminPassword);

    await expect(page).toHaveURL(/\/admin\/rooms/);
    const nav = new AdminNav(page);
    await expect(nav.reportLink).toBeVisible();
    await expect(nav.logoutButton).toBeVisible();
  });
});
