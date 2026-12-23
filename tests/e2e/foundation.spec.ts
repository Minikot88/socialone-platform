import { expect, test } from '@playwright/test';

test('Nuxt frontend serves its foundation shell over loopback HTTP', async ({ request }) => {
  const response = await request.get('/');
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('SocialOne');
});

test('Nest API health endpoint responds without a database', async ({ request }) => {
  const response = await request.get('http://127.0.0.1:3001/health');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok', service: 'socialone-api' });
});
