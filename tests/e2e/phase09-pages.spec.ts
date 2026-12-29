import { expect, test } from '@playwright/test';
import { selectReferenceTheme, verifyPopulatedLayout } from './v49-viewports';

test.use({ locale: 'th-TH' });

test('V49 FAQ opens each answer by keyboard and keeps both help routes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/faq');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'คำถามที่พบบ่อย' })).toBeVisible();
  const questions = main.locator('details');
  await expect(questions).toHaveCount(5);
  for (const question of await questions.all()) {
    const trigger = question.locator('summary');
    await trigger.press('Enter');
    await expect(question.locator('p')).toBeVisible();
    await trigger.press('Enter');
    await expect(question.locator('p')).toBeHidden();
  }
  await questions.last().locator('summary').press('Enter');
  await expect(main.getByRole('link', { name: 'สร้างคำร้อง', exact: true })).toHaveAttribute('href', '/support/new');
  await expect(main.getByRole('link', { name: 'กลับศูนย์ช่วยเหลือ', exact: true })).toHaveAttribute('href', '/help');
  await verifyPopulatedLayout(page, async label => {
    await expect(questions.last().locator('p'), label).toBeVisible();
    expect(await questions.locator('summary').evaluateAll(summaries => summaries.some(summary => summary.scrollWidth - summary.clientWidth > 1)), label).toBe(false);
  });
});

test('Phase 09 robots metadata excludes protected routes and unavailable legal content', async ({ request }) => {
  for (const path of ['/account', '/en/account', '/notifications']) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(await response.text()).toMatch(/<meta name="robots" content="noindex,nofollow">/);
  }
  const help = await request.get('/help');
  expect(help.ok()).toBe(true);
  expect(await help.text()).not.toMatch(/<meta name="robots" content="noindex/);
  const missingPolicy = await request.get('/legal/not-a-policy');
  expect(missingPolicy.status()).toBe(404);
  const unavailablePolicy = await request.get('/legal/refunds');
  expect(await unavailablePolicy.text()).toMatch(/<meta name="robots" content="noindex/);
});

test('V49 notification inbox recovers failed writes and persists scoped read state', async ({ page, context }, testInfo) => {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const now = '2026-12-26T13:00:00.000Z';
  const first = { id: 'first', title: 'อัปเดตคำร้อง', body: 'เจ้าหน้าที่ตอบคำร้องแล้ว', created_at: now, read_at: null as string | null };
  const second = { id: 'second', title: 'การแจ้งเตือนก่อนหน้า', body: 'รายละเอียด', created_at: now, read_at: null as string | null };
  let attempts = 0;
  let markAll = 0;
  let preferenceEnabled = true;
  let preferenceAttempts = 0;
  await context.addCookies([
    { name: 'session', value: 'fixture-customer', url: origin, httpOnly: true },
    { name: 'csrf_token', value: 'fixture-csrf', url: origin },
  ]);
  await page.route('**/v1/notifications**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type, x-csrf-token',
      'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
    };
    const send = (status: number, json: object) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (!(await context.cookies(request.url())).some((cookie) => cookie.name === 'session')) return send(401, {});
    if (request.method() === 'GET' && url.pathname === '/v1/notifications') {
      return send(200, { data: [url.searchParams.get('page') === '2' ? second : first], total: 51 });
    }
    if (request.method() === 'GET' && url.pathname === '/v1/notifications/preferences') {
      return send(200, [{ channel: 'in_app', notification_type: 'support_ticket', enabled: preferenceEnabled }]);
    }
    if ((await request.allHeaders())['x-csrf-token'] !== 'fixture-csrf') return send(403, {});
    if (request.method() === 'PATCH' && url.pathname === '/v1/notifications/preferences') {
      expect(request.postDataJSON()).toEqual({ channel: 'in_app', notificationType: 'support_ticket', enabled: false });
      if (++preferenceAttempts === 1) return send(503, {});
      preferenceEnabled = false;
      return send(200, { enabled: preferenceEnabled });
    }
    if (url.pathname === '/v1/notifications/first/read') {
      if (++attempts === 1) return send(503, {});
      first.read_at = now;
      return send(201, { id: first.id, read: true });
    }
    if (url.pathname === '/v1/notifications/read-all') {
      markAll++;
      first.read_at = now;
      second.read_at = now;
      return send(201, { updated: 1 });
    }
    return send(404, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/notifications');
  await expect(page.getByText(first.title, { exact: true })).toBeVisible();
  const heading = page.getByRole('heading', { name: 'การแจ้งเตือน', exact: true });
  const markRead = page.getByRole('button', { name: `ทำเครื่องหมายว่าอ่านแล้ว: ${first.title}`, exact: true });
  await markRead.press('Enter');
  await expect(page.getByRole('alert')).toContainText('อัปเดตสถานะการอ่านไม่สำเร็จ');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(markRead).toBeEnabled();
  await markRead.press('Enter');
  await expect(page.getByText('อ่านแล้ว', { exact: true })).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(markRead).toHaveCount(0);
  await page.getByRole('button', { name: 'ถัดไป' }).click();
  await expect(page.getByText(second.title, { exact: true })).toBeVisible();
  const markSecond = page.getByRole('button', { name: `ทำเครื่องหมายว่าอ่านแล้ว: ${second.title}`, exact: true });
  await expect(markSecond).toBeEnabled();
  await page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด' }).click();
  await expect(markSecond).toHaveCount(0);
  await page.getByRole('button', { name: 'ก่อนหน้า' }).click();
  await expect(page.getByText(first.title, { exact: true })).toBeVisible();
  await expect(markRead).toHaveCount(0);
  expect({ attempts, markAll }).toEqual({ attempts: 2, markAll: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'ตั้งค่าการแจ้งเตือน' }).click();
  const preference = page.getByRole('button', { name: 'การแจ้งเตือน: support_ticket' });
  await expect(preference).toHaveAttribute('aria-pressed', 'true');
  await preference.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('บันทึกการตั้งค่าไม่สำเร็จ');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(preference).toHaveAttribute('aria-pressed', 'true');
  await preference.press('Enter');
  await expect(preference).toHaveAttribute('aria-pressed', 'false');
  await expect(preference).toBeFocused();
  expect(preferenceAttempts).toBe(2);
  await context.clearCookies();
  await page.goto('/notifications');
  const signInPanel = page.getByRole('status').filter({ hasText: 'เข้าสู่ระบบเพื่อดูการแจ้งเตือน' });
  await expect(signInPanel).toBeVisible();
  const signIn = signInPanel.getByRole('link', { name: 'เข้าสู่ระบบ' });
  expect(new URL((await signIn.getAttribute('href'))!, page.url()).searchParams.get('returnTo')).toBe('/notifications');
  await expect(page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด' })).toHaveCount(0);
  await page.goto('/account/notifications/preferences');
  const preferenceSignIn = page.getByRole('main').getByRole('link', { name: 'เข้าสู่ระบบ', exact: true }).filter({ visible: true }).first();
  await expect(preferenceSignIn).toBeVisible();
  expect(new URL((await preferenceSignIn.getAttribute('href'))!, page.url()).searchParams.get('returnTo')).toBe('/account/notifications/preferences');
});

test('V49 global search uses the public catalog APIs and renders actual results or an empty state', async ({ page }) => {
  await page.goto('/search?q=valorant');
  await expect(page.getByRole('heading', { name: 'ผลการค้นหา' })).toBeVisible();
  await expect(page.locator('.state-panel, .search-result').first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/ตัวอย่างสินค้า|ราคาจำลอง/)).toHaveCount(0);
});

test('public activity page returns real published content or an empty state', async ({ page }) => {
  let reads = 0;
  await page.route('**/v1/content/activities?*', route => {
    expect(route.request().method()).toBe('GET');
    reads++;
    return route.fulfill({ json: { data: [], total: 0, page: 1, pageSize: 12 } });
  });
  await page.goto('/status/empty');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async () => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(target: string): Promise<unknown> } } } }
    };
    await root.__vue_app__.config.globalProperties.$router.push('/activities');
  });
  await expect(page.getByRole('heading', { name: 'กิจกรรม', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText('ยังไม่มีกิจกรรมที่เผยแพร่').or(page.getByText(/พบ \d+ กิจกรรม/))).toBeVisible();
  expect(reads).toBeGreaterThan(0);
});

test('V49 empty, error, offline and denied states have distinct recovery actions', async ({ page }) => {
  const states = [
    ['/status/empty', 'ยังไม่มีข้อมูล'],
    ['/status/error', 'เกิดข้อผิดพลาด'],
    ['/status/offline', 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต'],
    ['/status/denied', 'ไม่มีสิทธิ์เข้าถึง'],
  ] as const;
  for (const [path, title] of states) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.locator('.status-page a, .status-page button').first()).toBeVisible();
  }
});

test('authentication routes provide separate registration, recovery, reset, verification and MFA forms', async ({ page }) => {
  const routes = [
    ['/auth/register', 'สมัครสมาชิก'],
    ['/auth/recovery', 'กู้คืนรหัสผ่าน'],
    ['/auth/reset', 'ตั้งรหัสผ่านใหม่'],
    ['/auth/verify', 'ยืนยันอีเมล'],
    ['/auth/mfa', 'ยืนยันตัวตนสองขั้นตอน'],
  ] as const;
  for (const [path, title] of routes) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
});

test('protected customer and admin routes state the authentication or permission boundary', async ({ page }) => {
  for (const path of ['/account', '/account/profile', '/account/sessions', '/account/security', '/wallet', '/orders', '/notifications', '/support', '/admin/dashboard', '/admin/providers']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.getByRole('main').getByText(/เข้าสู่ระบบ|ไม่มีสิทธิ์|ไม่สามารถโหลด|โหลดข้อมูลไม่ได้|โหลด.*ไม่สำเร็จ/).filter({ visible: true }).first(), path).toBeVisible();
  }
});

test('desktop and mobile header navigation, theme toggle and search remain operable without horizontal overflow', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.getByRole('banner').locator('a.brand')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    if (width <= 700) {
      await expect(page.locator('button.mobile-menu')).toBeVisible();
      await expect(page.locator('nav.mobile-bottom-nav')).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await selectReferenceTheme(page, 'dark');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('searchbox', { name: 'ค้นหาเกมและสินค้า' }).fill('valorant');
  await page.getByRole('searchbox', { name: 'ค้นหาเกมและสินค้า' }).press('Enter');
  await expect(page).toHaveURL(/\/search\?q=valorant/);
});

test('keyboard navigation skips the header and closes the mobile menu with focus restored', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/status/empty');
  await page.waitForLoadState('networkidle');
  const skipLink = page.getByRole('link', { name: 'ข้ามไปยังเนื้อหาหลัก' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  const menu = page.locator('button.mobile-menu');
  const navigation = page.locator('#storefront-more-menu');
  await expect(menu).toBeEnabled();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await navigation.getByRole('link').first().focus();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(navigation).toBeHidden();
});

test('offline recovery becomes keyboard-operable after the browser returns online', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
  });
  await page.goto('/status/offline');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await expect(retry).toBeDisabled();

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    window.dispatchEvent(new Event('online'));
  });
  await expect(retry).toBeEnabled();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต' })).toBeVisible();
});

test('legal pages stay noindex when published policy content is unavailable', async ({ page }) => {
  await page.goto('/legal/terms');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByRole('heading', { name: 'ข้อกำหนดการใช้งาน', level: 1 })).toBeVisible();
});
