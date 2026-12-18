import { test, expect } from '../../fixtures/test-fixtures';
import { env } from '../../utils/env';

test.describe('Auth API', () => {
  test('login returns a token that the API accepts as valid', async ({ api }) => {
    const response = await api.postLogin(env.adminUsername, env.adminPassword);
    expect(response.status()).toBe(200);

    // The token is delivered as a cookie, not in the body.
    const setCookie = response.headers()['set-cookie'];
    expect(setCookie).toMatch(/^token=[^;]+/);
    const token = setCookie.match(/^token=([^;]+)/)![1];

    const validation = await api.validateToken(token);
    expect(validation.status()).toBe(200);
  });
});
