import { expect, test } from './phase09-browser-audit';
import type { Page } from '@playwright/test';

// Browser fixtures intercept client requests. Navigate after hydration so SSR
// cannot read the isolated server's unauthenticated response instead.
async function navigateRewards(page: Page, path: string) {
  if (!page.url().startsWith('http')) {
    await page.goto('/status/empty');
    await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  }
  await page.evaluate(async destination => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
    };
    await root.__vue_app__.config.globalProperties.$router.push(destination);
  }, path);
}

test('rewards reflect feature flags, fixture attribution and daily replay protection', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-rewards-csrf', url: new URL(baseURL!).origin }]);
  const entry = { id: 'fixture-day', checkin_date: '2026-12-25T00:00:00Z', points_awarded: '0' };
  let referralEnabled = false;
  let createdCode = false;
  let linked = false;
  let attributionAttempts = 0;
  let checkIns = 0;
  await page.route('**/v1/memberships/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    if (request.method() === 'GET') {
      if (path.endsWith('/loyalty/me')) return send(200, { available: true, program: { name: 'Fixture rewards', rewards_enabled: false }, account: { status: 'active', balance_points: '21' } });
      if (path.endsWith('/referrals/me')) return send(200, {
        enabled: referralEnabled, rewards_enabled: false,
        code: createdCode ? { code: 'FIXTURE-OWN' } : null, attributed: linked ? { status: 'pending' } : null,
      });
      if (path.endsWith('/check-ins/me')) {
        return checkIns ? send(503, {}) : send(200, { available: true, program: { reward_enabled: false }, today: null, history: [] });
      }
    }
    expect(request.method()).toBe('POST');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-rewards-csrf');
    if (path.endsWith('/referrals/code')) {
      expect(referralEnabled).toBe(true);
      createdCode = true;
      return send(201, { code: 'FIXTURE-OWN' });
    }
    if (path.endsWith('/referrals/attribute')) {
      expect(request.postDataJSON()).toEqual({ code: 'FIXTURE-FRIEND' });
      if (++attributionAttempts === 1) return send(503, {});
      linked = true;
      return send(201, { status: 'pending', rewards_issued: false });
    }
    expect(path).toBe('/v1/memberships/check-ins');
    expect(++checkIns).toBe(1);
    return send(201, { ...entry, replayed: true });
  });
  await page.route('**/v1/content/promotions', route => route.fulfill({ status: 200, json: [
    { id: 'fixture-percent', code: 'SPEC15', name: 'Fixture percent', discount_type: 'percent', discount_value: '15', currency_code: null, ends_at: entry.checkin_date },
    { id: 'fixture-fixed', code: 'SPEC25', name: 'Fixture fixed', discount_type: 'fixed', discount_value: '2500', currency_code: 'THB', ends_at: entry.checkin_date },
  ] }));
  await page.setViewportSize({ width: 320, height: 800 });
  await navigateRewards(page, '/loyalty');
  await expect(page.getByText('Fixture rewards')).toBeVisible();
  await expect(page.getByText('โปรแกรมยังปิดการให้รางวัล')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'สิทธิพิเศษสมาชิก' });
  await nav.getByRole('link', { name: 'โปรโมชัน' }).click();
  await expect(page.getByText('ส่วนลด 15%')).toBeVisible();
  await expect(page.locator('article').filter({ hasText: 'Fixture fixed' })).toContainText('25.00');
  await navigateRewards(page, '/loyalty');
  await nav.getByRole('link', { name: 'แนะนำเพื่อน' }).click();
  await expect(page.getByText('โปรแกรมแนะนำเพื่อนยังไม่เปิดใช้งาน')).toBeVisible();
  await expect(page.getByRole('button', { name: 'สร้างรหัสแนะนำ' })).toHaveCount(0);
  referralEnabled = true;
  await navigateRewards(page, '/loyalty');
  await nav.getByRole('link', { name: 'แนะนำเพื่อน' }).click();
  await page.getByRole('button', { name: 'สร้างรหัสแนะนำ' }).click();
  await expect(page.getByText('FIXTURE-OWN')).toBeVisible();
  const code = page.getByLabel('รหัสแนะนำ', { exact: true });
  await code.fill('FIXTURE-FRIEND');
  const attribute = page.getByRole('button', { name: 'เชื่อมรหัส' });
  await attribute.click();
  await expect(page.getByRole('alert')).toContainText('เชื่อมรหัสแนะนำไม่สำเร็จ');
  await expect(code).toHaveValue('FIXTURE-FRIEND');
  await attribute.click();
  await expect(page.getByText('บัญชีนี้เชื่อมรหัสแนะนำแล้ว')).toBeVisible();
  await expect(attribute).toHaveCount(0);
  await navigateRewards(page, '/check-in');
  await page.getByRole('button', { name: 'เช็กอินวันนี้' }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดสถานะเช็กอินไม่สำเร็จ');
  await expect(page.getByRole('status').filter({ hasText: 'เช็กอินวันนี้แล้ว' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'เช็กอินวันนี้' })).toBeDisabled();
  expect(checkIns).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

for (const { pagePath, endpoint, action, state, referralCode } of [
  {
    pagePath: '/check-in', endpoint: 'check-ins', action: 'เช็กอินวันนี้',
    state: { available: true, today: null, history: [] }, referralCode: false,
  },
  {
    pagePath: '/referral', endpoint: 'referrals/code', action: 'สร้างรหัสแนะนำ',
    state: { enabled: true, rewards_enabled: false, code: null, attributed: null }, referralCode: false,
  },
  {
    pagePath: '/referral', endpoint: 'referrals/attribute', action: 'เชื่อมรหัส',
    state: { enabled: true, rewards_enabled: false, code: null, attributed: null }, referralCode: true,
  },
]) {
  test(`rewards ${endpoint} moves focus to sign-in when the session expires during the action`, async ({ page }) => {
    const read = pagePath === '/check-in' ? 'check-ins/me' : 'referrals/me';
    let attempts = 0;
    await page.route(`**/v1/memberships/${read}`, route => route.fulfill({ json: state }));
    await page.route(`**/v1/memberships/${endpoint}`, route => {
      expect(route.request().method()).toBe('POST');
      attempts++;
      return route.fulfill({ status: 401, json: {} });
    });

    await navigateRewards(page, pagePath);
    if (referralCode) await page.getByLabel('รหัสแนะนำ', { exact: true }).fill('FIXTURE-FRIEND');
    const submit = page.getByRole('button', { name: action, exact: true });
    await submit.press('Enter');

    const notice = page.getByRole('alert');
    await expect(notice).toContainText('เซสชันหมดอายุ');
    const link = notice.getByRole('link', { name: 'เข้าสู่ระบบ', exact: true });
    await expect(link).toBeFocused();
    const destination = new URL(await link.getAttribute('href') ?? '', page.url());
    expect(destination.origin).toBe(new URL(page.url()).origin);
    expect(destination.pathname).toBe('/auth/login');
    expect(destination.searchParams.get('returnTo')).toBe(pagePath);
    await expect(submit).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(destination.href);
    expect(attempts).toBe(1);
  });
}
