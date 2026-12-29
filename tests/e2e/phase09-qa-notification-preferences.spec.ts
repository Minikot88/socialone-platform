import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const path = '/v1/notifications/preferences';
const preference = { channel: 'in_app', notification_type: 'order.updated', enabled: true };

type Scenario = 'success' | 'write-expired' | 'read-retry';

async function mockPreferences(page: Page, scenario: Scenario, origin: string) {
  const calls: Array<{ method: string; body: unknown }> = [];
  let enabled = true;
  let reads = 0;
  await page.route('**/v1/notifications/preferences', async route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(url.pathname).toBe(path);
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET,PATCH,OPTIONS',
      'access-control-allow-headers': 'content-type,x-csrf-token',
    };
    const method = request.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    calls.push({ method, body: method === 'PATCH' ? request.postDataJSON() : null });
    if (method === 'GET') {
      reads++;
      if (scenario === 'read-retry' && reads === 1) return route.fulfill({ status: 503, headers, json: {} });
      return route.fulfill({ status: 200, headers, json: [{ ...preference, enabled }] });
    }
    if (method === 'PATCH') {
      if (scenario === 'write-expired') return route.fulfill({ status: 401, headers, json: {} });
      enabled = false;
      return route.fulfill({ status: 200, headers, json: { ...preference, enabled } });
    }
    return route.fulfill({ status: 405, headers, json: {} });
  });
  return calls;
}

test('English notification preferences has localized controls and accessible toggle', async ({ page, baseURL }) => {
  const calls = await mockPreferences(page, 'success', new URL(baseURL!).origin);
  await page.goto('/en/account/notifications/preferences');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Notification preferences', level: 1 })).toBeVisible();
  await expect(main.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Notifications', { exact: true })).toBeVisible();
  await expect(main.getByText('Manage in-app notifications', { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Notification: order.updated' })).toHaveAttribute('aria-pressed', 'true');
  const accountMenu = page.locator('details.account-menu');
  await accountMenu.locator('summary').press('Enter');
  await expect(accountMenu.getByRole('link', { name: 'Notifications', exact: true })).toHaveAttribute('href', '/en/notifications');
  expect(calls).toEqual([{ method: 'GET', body: null }]);
});

test('Thai preferences hides controls after a write 401 and focuses sign-in', async ({ page, baseURL }) => {
  const calls = await mockPreferences(page, 'write-expired', new URL(baseURL!).origin);
  await page.goto('/account/notifications/preferences');
  const main = page.getByRole('main');
  const toggle = main.getByRole('button', { name: 'การแจ้งเตือน: order.updated' });
  await expect(toggle).toBeVisible();
  await toggle.focus();
  await page.keyboard.press('Enter');
  const signIn = main.getByRole('status').filter({ hasText: 'เข้าสู่ระบบเพื่อจัดการการตั้งค่า' })
    .getByRole('link', { name: 'เข้าสู่ระบบ', exact: true });
  await expect(signIn).toBeFocused();
  const destination = new URL(await signIn.getAttribute('href') ?? '', page.url());
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe('/account/notifications/preferences');
  await expect(toggle).toHaveCount(0);
  await expect(main.getByText(preference.notification_type, { exact: true })).toHaveCount(0);
  expect(calls).toEqual([
    { method: 'GET', body: null },
    { method: 'PATCH', body: { channel: 'in_app', notificationType: 'order.updated', enabled: false } },
  ]);
});

test('English toggle submits the existing contract and restores keyboard focus after refresh', async ({ page, baseURL }) => {
  const calls = await mockPreferences(page, 'success', new URL(baseURL!).origin);
  await page.goto('/en/account/notifications/preferences');
  const main = page.getByRole('main');
  const toggle = main.getByRole('button', { name: 'Notification: order.updated' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(main.getByRole('status').filter({ hasText: 'Preferences saved' })).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toBeFocused();
  expect(calls).toEqual([
    { method: 'GET', body: null },
    { method: 'PATCH', body: { channel: 'in_app', notificationType: 'order.updated', enabled: false } },
    { method: 'GET', body: null },
  ]);
});

test('English read failure retries without losing localized controls', async ({ page, baseURL }) => {
  const calls = await mockPreferences(page, 'read-retry', new URL(baseURL!).origin);
  await page.goto('/en/account/notifications/preferences');
  const main = page.getByRole('main');
  const retry = main.getByRole('button', { name: 'Try again' });
  await expect(main.getByRole('alert')).toContainText('Could not load preferences');
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(main.getByRole('button', { name: 'Notification: order.updated' })).toBeVisible();
  expect(calls).toEqual([{ method: 'GET', body: null }, { method: 'GET', body: null }]);
});
