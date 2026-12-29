import { expect, test } from './phase09-browser-audit';

test('login handles rejected, unavailable and incomplete challenge responses', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const attempts: unknown[] = [];
  await page.route('**/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
    if (url.pathname !== '/v1/auth/login') return route.fulfill({ status: 401, headers, json: {} });
    expect(request.method()).toBe('POST');
    attempts.push(request.postDataJSON());
    const status = [401, 503, 202][attempts.length - 1] ?? 401;
    return route.fulfill({ status, headers, json: status === 202 ? { mfaRequired: true } : {} });
  });
  await page.goto('/en/auth/login?returnTo=%2Fen%2Fhelp');
  const main = page.getByRole('main');
  const submit = main.getByRole('button', { name: 'Sign in', exact: true });
  await expect(submit).toBeEnabled();
  await main.getByLabel('Username or email').fill('fixture-account');
  await main.getByLabel('Password', { exact: true }).fill('fixture-password');
  await submit.press('Enter');
  await expect(main.getByRole('alert')).toContainText('Could not sign in');
  await expect(submit).toBeEnabled();
  await submit.press('Enter');
  await expect(main.getByRole('alert')).toContainText('temporarily unavailable');
  await expect(submit).toBeEnabled();
  await submit.press('Enter');
  await expect(main.getByRole('alert')).toContainText('Could not sign in');
  await expect(submit).toBeEnabled();
  expect(attempts).toEqual(Array(3).fill({
    identifier: 'fixture-account', password: 'fixture-password', rememberMe: false,
  }));
  expect(await page.evaluate(() => [
    sessionStorage.getItem('socialone.mfa.challenge'),
    sessionStorage.getItem('socialone.mfa.returnTo'),
  ])).toEqual([null, null]);
  await expect(page).toHaveURL(/\/en\/auth\/login\?returnTo=/u);
});

test('login falls back to the account for non-local return targets', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  let attempts = 0;
  await page.route('**/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
    if (url.pathname !== '/v1/auth/login') return route.fulfill({ status: 401, headers, json: {} });
    expect(request.method()).toBe('POST');
    attempts++;
    return route.fulfill({ headers, json: { user: {}, expiresAt: '2027-01-01T00:00:00Z' } });
  });
  for (const target of ['https://example.test', '//example.test', '/\\example.test', '/\nexample.test']) {
    await page.goto('/auth/login?' + new URLSearchParams({ returnTo: target }));
    const main = page.getByRole('main');
    const submit = main.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true });
    await expect(submit).toBeEnabled();
    await main.getByLabel('ชื่อผู้ใช้หรืออีเมล').fill('fixture-account');
    await main.getByLabel('รหัสผ่าน', { exact: true }).fill('fixture-password');
    await submit.press('Enter');
    await expect(page).toHaveURL(origin + '/account');
  }
  expect(attempts).toBe(4);
});
