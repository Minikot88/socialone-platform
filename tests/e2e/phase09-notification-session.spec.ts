import { expect, test } from './phase09-browser-audit';

test('notification preference write expiry offers focused sign-in and stops retries', async ({ page, context, baseURL }) => {
  const path = '/account/notifications/preferences';
  const origin = new URL(baseURL!).origin;
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-preference-csrf', url: origin }]);
  let writes = 0;
  await page.route('**/v1/notifications/preferences', async route => {
    const request = route.request();
    if (request.method() === 'GET') {
      return route.fulfill({ json: [{ channel: 'in_app', notification_type: 'support_ticket', enabled: true }] });
    }
    expect(request.method()).toBe('PATCH');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-preference-csrf');
    expect(request.postDataJSON()).toEqual({ channel: 'in_app', notificationType: 'support_ticket', enabled: false });
    writes += 1;
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto(path);
  const toggle = page.getByRole('button', { name: 'การแจ้งเตือน: support_ticket' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.press('Enter');
  const signIn = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeFocused();
  const destination = new URL((await signIn.getAttribute('href'))!, origin);
  expect(destination.origin).toBe(origin);
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe(path);
  await expect(toggle).toHaveCount(0);
  expect(writes).toBe(1);
});
