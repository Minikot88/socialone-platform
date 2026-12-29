import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('activation, recovery and invitation email links work through the visible account forms', async ({ page }, testInfo) => {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const token = 'fixture-account-action-token-value';
  const email = 'member@example.test';
  let resets = 0;
  let invites = 0;
  let verifies = 0;
  await page.route('**/v1/auth/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'POST, OPTIONS',
    };
    const send = (status: number) => route.fulfill({ status, headers, ...(status === 204 ? {} : { json: {} }) });
    if (request.method() === 'OPTIONS') return send(204);
    if (request.method() !== 'POST') return send(405);
    const input = request.postDataJSON();
    if (path === '/v1/auth/verify-email') {
      expect(input).toEqual({ token });
      verifies++;
      return send(204);
    }
    if (path === '/v1/auth/password-reset') {
      expect(input).toEqual({ token, password: 'fixture-new-password' });
      return send(++resets === 1 ? 503 : 204);
    }
    if (path === '/v1/auth/accept-invitation') {
      expect(input).toEqual({ token, email });
      return send(++invites === 1 ? 401 : 204);
    }
    return send(404);
  });

  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/auth/verify-email?token=${token}`);
  if (testInfo.project.name === 'chromium' && process.env.PHASE09_AUTH_CAPTURE) {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('button', { name: 'ยืนยันอีเมล' })).toBeEnabled();
    await page.screenshot({ path: testInfo.outputPath('local-light-390-33.png') });
    await page.setViewportSize({ width: 320, height: 800 });
  }
  await page.getByRole('button', { name: 'ยืนยันอีเมล' }).click();
  await expect(page.getByRole('status')).toContainText('ยืนยันอีเมลแล้ว');
  expect(verifies).toBe(1);

  await page.goto(`/auth/reset-password?token=${token}`);
  const password = page.getByLabel('รหัสผ่านใหม่', { exact: true });
  const confirmation = page.getByLabel('ยืนยันรหัสผ่าน', { exact: true });
  if (testInfo.project.name === 'chromium' && process.env.PHASE09_AUTH_CAPTURE) {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(password).toBeEnabled();
    await page.screenshot({ path: testInfo.outputPath('local-light-390-32.png') });
    await page.setViewportSize({ width: 320, height: 800 });
  }
  await password.fill('fixture-new-password');
  await confirmation.fill('fixture-typo-password');
  await page.getByRole('button', { name: 'ตั้งรหัสผ่านใหม่' }).click();
  await expect(page.getByRole('alert')).toContainText('รหัสผ่านไม่ตรงกัน');
  expect(resets).toBe(0);
  await confirmation.fill('fixture-new-password');
  await page.getByRole('button', { name: 'ตั้งรหัสผ่านใหม่' }).click();
  await expect(page.getByRole('alert')).toContainText('กรุณาลองใหม่');
  await expect(password).toHaveValue('fixture-new-password');
  await page.getByRole('button', { name: 'ตั้งรหัสผ่านใหม่' }).click();
  await expect(page.getByRole('status')).toContainText('ตั้งรหัสผ่านใหม่แล้ว');
  expect(resets).toBe(2);

  await page.goto('/auth/accept-invitation');
  await expect(page.getByRole('alert')).toContainText('กรุณาเปิดลิงก์คำเชิญจากอีเมล');
  await page.goto(`/auth/accept-invitation?token=${token}`);
  const inviteEmail = page.getByLabel('อีเมลที่ได้รับเชิญ');
  await inviteEmail.fill(email);
  await page.getByRole('button', { name: 'ตอบรับคำเชิญ' }).click();
  await expect(page.getByRole('alert')).toContainText('ยืนยันบัญชีก่อน');
  await expect(inviteEmail).toHaveValue(email);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'ตอบรับคำเชิญ' }).click();
  await expect(page.getByRole('status')).toContainText('ตอบรับคำเชิญแล้ว');
  expect(invites).toBe(2);
});

test('MFA enrollment and disable honor cancellation, retry, and session sign-out', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-mfa-csrf', url: new URL(baseURL!).origin }]);
  const methodId = '10000000-0000-4000-8000-000000000029';
  let enabled = false;
  let confirms = 0;
  let disables = 0;
  await page.route('**/v1/users/me/security', route => route.fulfill({
    status: 200, json: { mfaEnabled: enabled, recoveryCodesRemaining: enabled ? 1 : 0 },
  }));
  await page.route('**/v1/auth/mfa/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    expect(request.method()).toBe('POST');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-mfa-csrf');
    if (path.endsWith('/enroll')) return route.fulfill({ status: 201, json: { methodId, secret: 'FIXTUREKEYONLY' } });
    if (path.endsWith('/confirm')) {
      expect(request.postDataJSON()).toEqual({ methodId, code: '123456' });
      if (++confirms === 1) return route.fulfill({ status: 401, json: {} });
      enabled = true;
      return route.fulfill({ status: 200, json: { recoveryCodes: ['fixture-recovery-code'] } });
    }
    expect(path).toBe('/v1/auth/mfa/disable');
    expect(request.postDataJSON()).toEqual({ password: 'fixture-password', code: 'fixture-code123' });
    if (++disables === 1) return route.fulfill({ status: 503, json: {} });
    enabled = false;
    return route.fulfill({ status: 204 });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/account/security');
  const start = page.getByRole('button', { name: 'ตั้งค่า Authenticator' });
  await start.click();
  await expect(page.getByText('FIXTUREKEYONLY')).toBeVisible();
  await page.getByRole('button', { name: 'ยกเลิกการตั้งค่า' }).click();
  await expect(page.getByText('FIXTUREKEYONLY')).toHaveCount(0);
  expect(confirms).toBe(0);
  await start.click();
  const confirm = page.getByRole('button', { name: 'ยืนยันและเปิด MFA' });
  const code = page.getByLabel('รหัส 6 หลัก');
  await code.fill('xxxxxx');
  await expect(confirm).toBeDisabled();
  await code.fill('123456');
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('รหัสยืนยันไม่ถูกต้อง');
  await expect(code).toHaveValue('123456');
  await confirm.click();
  await expect(page.getByText('fixture-recovery-code')).toBeVisible();
  await page.getByRole('button', { name: 'ซ่อนรหัส' }).click();
  await expect(page.getByText('fixture-recovery-code')).toHaveCount(0);
  const disable = page.getByRole('button', { name: 'ปิด MFA', exact: true });
  await disable.focus();
  await page.keyboard.press('Enter');
  const disableForm = page.getByRole('form', { name: 'ยืนยันการปิด MFA' });
  await expect(disableForm).toHaveAccessibleDescription('ระบบจะออกจากบัญชีหลังปิด MFA');
  await expect(disableForm.getByRole('heading', { name: 'ยืนยันการปิด MFA' })).toBeFocused();
  const password = disableForm.getByLabel('รหัสผ่านปัจจุบัน');
  await page.keyboard.press('Tab');
  await expect(password).toBeFocused();
  await password.fill('fixture-password');
  await disableForm.getByRole('button', { name: 'ยกเลิกการปิด MFA' }).press('Enter');
  await expect(disable).toBeFocused();
  expect(disables).toBe(0);
  await page.keyboard.press('Enter');
  await expect(password).toHaveValue('');
  await password.fill('fixture-password');
  const challenge = disableForm.getByLabel('รหัส Authenticator หรือ Recovery Code');
  await page.keyboard.press('Tab');
  await expect(challenge).toBeFocused();
  await challenge.fill('fixture-code123');
  const submit = disableForm.getByRole('button', { name: 'ยืนยันปิด MFA' });
  await submit.press('Enter');
  const disableError = disableForm.getByRole('alert');
  await expect(disableError).toContainText('ปิด MFA ไม่สำเร็จ');
  await expect(disableError).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(password).toBeFocused();
  await expect(challenge).toHaveValue('fixture-code123');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await submit.press('Enter');
  await expect(page).toHaveURL(/\/auth\/login\?returnTo=/u);
  expect(disables).toBe(2);
});

test('MFA disable keeps a sign-in path if automatic navigation is cancelled', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-mfa-csrf', url: new URL(baseURL!).origin }]);
  await page.route('**/v1/users/me/security', route => route.fulfill({
    status: 200, json: { mfaEnabled: true, recoveryCodesRemaining: 1 },
  }));
  let disables = 0;
  await page.route('**/v1/auth/mfa/disable', async route => {
    expect(route.request().method()).toBe('POST');
    expect(await route.request().headerValue('x-csrf-token')).toBe('fixture-mfa-csrf');
    disables++;
    await route.fulfill({ status: 204 });
  });

  await page.goto('/account/security');
  const disable = page.getByRole('button', { name: 'ปิด MFA', exact: true });
  await expect(disable).toBeVisible();
  const allowNavigation = await page.evaluateHandle(() => {
    const root = document.querySelector('#__nuxt') as (Element & {
      __vue_app__: { config: { globalProperties: { $router: {
        beforeEach: (guard: (to: { path: string }) => boolean) => () => void;
      } } } };
    }) | null;
    if (!root) throw new Error('Nuxt fixture did not mount');
    return root.__vue_app__.config.globalProperties.$router.beforeEach(to => to.path !== '/auth/login');
  });
  await disable.press('Enter');
  await page.getByLabel('รหัสผ่านปัจจุบัน').fill('fixture-password');
  await page.getByLabel('รหัส Authenticator หรือ Recovery Code').fill('fixture-code123');
  await page.getByRole('button', { name: 'ยืนยันปิด MFA' }).press('Enter');
  const completed = page.getByRole('region', { name: 'ปิด MFA แล้ว' });
  await expect(completed.getByRole('heading')).toBeFocused();
  await expect(disable).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page).toHaveURL(/\/account\/security$/u);
  expect(disables).toBe(1);

  await allowNavigation.evaluate(remove => remove());
  const manualSignIn = completed.getByRole('link', { name: 'เข้าสู่ระบบ' });
  await manualSignIn.press('Enter');
  await expect(page).toHaveURL(/\/auth\/login\?returnTo=/u);
  expect(new URL(page.url()).searchParams.get('returnTo')).toBe('/account/security');
  expect(disables).toBe(1);
});

test('profile clearing and session revocation retain each form and stay owner-scoped', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-profile-csrf', url: new URL(baseURL!).origin }]);
  const person = { display_name: 'Fixture member', phone_e164: '+66123456789' as string | null };
  const prefs = { locale: 'th-TH', theme: 'system', timezone: 'Asia/Bangkok' };
  const common = { auth_strength: 'mfa', expires_at: '2026-12-29T00:00:00Z', last_seen_at: null, created_at: '2026-12-25T00:00:00Z' };
  let sessions = [{ ...common, id: 'current', current: true }, { ...common, id: 'other', current: false }];
  let saves = 0;
  let revokes = 0;
  await page.route('**/v1/users/me**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    if (request.method() === 'GET') {
      if (path.endsWith('/sessions')) return send(200, sessions);
      return send(200, { email_normalized: 'customer@example.test', username_normalized: 'fixture-user', fromIdentityUserProfilesUserId: person, fromIdentityUserPreferencesUserId: prefs });
    }
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-profile-csrf');
    if (request.method() === 'PATCH' && path.endsWith('/profile')) {
      expect(request.postDataJSON()).toEqual({ displayName: 'Fixture changed', phoneE164: null });
      if (++saves === 1) return send(503, {});
      Object.assign(person, { display_name: 'Fixture changed', phone_e164: null });
      return send(200, person);
    }
    if (request.method() === 'PATCH' && path.endsWith('/preferences')) {
      expect(request.postDataJSON()).toEqual({ locale: 'th-TH', theme: 'dark', timezone: 'Asia/Bangkok' });
      prefs.theme = 'dark';
      return send(200, prefs);
    }
    expect(request.method()).toBe('DELETE');
    revokes++;
    const id = path.split('/').at(-1);
    sessions = sessions.filter(row => row.id !== id);
    return send(200, { revoked: true });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/account/profile');
  const phone = page.getByLabel('เบอร์โทรศัพท์');
  const name = page.getByLabel('ชื่อที่แสดง');
  await expect(phone).toHaveValue('+66123456789');
  await verifyPopulatedLayout(page);
  await phone.clear();
  await page.getByRole('button', { name: 'ตั้งค่า โหมดการแสดงผล' }).click();
  const theme = page.getByRole('combobox', { name: 'ธีม', exact: true });
  await theme.selectOption('dark');
  await name.fill('Fixture changed');
  const saveProfile = page.getByRole('button', { name: 'บันทึกข้อมูลส่วนตัว' });
  await saveProfile.click();
  await expect(page.getByRole('alert')).toContainText('บันทึกไม่สำเร็จ');
  await expect(name).toHaveValue('Fixture changed');
  await expect(phone).toHaveValue('');
  await saveProfile.click();
  await expect(page.getByRole('status')).toContainText('บันทึกข้อมูลส่วนตัวแล้ว');
  await expect(theme).toHaveValue('dark');
  await page.getByRole('button', { name: 'บันทึกการตั้งค่า' }).click();
  await expect(page.getByRole('status')).toContainText('บันทึกการตั้งค่าแล้ว');
  expect(prefs.theme).toBe('dark');
  await page.goto('/account/sessions');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  const current = page.getByRole('button', { name: 'เพิกถอนเซสชันปัจจุบัน' });
  await verifyPopulatedLayout(page);
  await current.click();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  expect(revokes).toBe(0);
  await page.getByRole('button', { name: 'เพิกถอนเซสชัน 2' }).click();
  const confirm = page.getByRole('button', { name: 'ยืนยันเพิกถอน' });
  await confirm.click();
  await expect(page.getByRole('status').filter({ hasText: 'เพิกถอนเซสชันแล้ว' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'เซสชัน 2' })).toHaveCount(0);
  await current.click();
  await confirm.click();
  await expect(page).toHaveURL(/\/auth\/login\?returnTo=/u);
  expect(revokes).toBe(2);
});

test('favorites and device history use published products and honor cancel and retry', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000039';
  const product = {
    id, slug: 'fixture-saved-product', product_type: 'game', name: 'Favorite fixture product',
    fromCatalogProductVariantsProductId: [],
  };
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-favorite-csrf', url: new URL(baseURL!).origin }]);
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('fixture-recent-ready')) {
      localStorage.setItem('socialone.recent-products', '["unknown-fixture"]');
      sessionStorage.setItem('fixture-recent-ready', '1');
    }
  });
  let saves = 0;
  let removals = 0;
  let recentReads = 0;
  let saved = false;
  await page.route('**/v1/catalog/products/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith(id) && ++recentReads === 1) return route.fulfill({ status: 503, json: {} });
    if (path.endsWith('unknown-fixture')) return route.fulfill({ status: 404, json: {} });
    return route.fulfill({ status: 200, json: product });
  });
  await page.route('**/v1/commerce/favorites**', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.fulfill({ status: 200, json: saved ? [{ product_id: id, relatedProductId: product }] : [] });
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-favorite-csrf');
    if (request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({ productId: id });
      saves++;
      saved = true;
      return route.fulfill({ status: 201, json: { productId: id, favorite: true } });
    }
    expect(request.method()).toBe('DELETE');
    if (++removals === 1) return route.fulfill({ status: 503, json: {} });
    saved = false;
    return route.fulfill({ status: 200, json: { productId: id } });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/product/fixture-saved-product');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByRole('button', { name: 'บันทึกรายการโปรด' }).click();
  await expect(page.getByRole('button', { name: 'บันทึกในรายการโปรดแล้ว' })).toBeDisabled();
  expect(saves).toBe(1);
  await expect.poll(async () => page.evaluate(() => localStorage.getItem('socialone.recent-products'))).toContain(id);
  await page.goto('/favorites');
  await expect(page.getByRole('link', { name: product.name })).toBeVisible();
  const remove = page.getByRole('button', { name: 'นำออก ' + product.name });
  await remove.click();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  expect(removals).toBe(0);
  await remove.click();
  const confirm = page.getByRole('button', { name: 'ยืนยันนำออก' });
  await confirm.click();
  await expect(page.getByRole('alert')).toContainText('นำสินค้าออกไม่สำเร็จ');
  await confirm.click();
  await expect(page.getByText('ยังไม่มีรายการโปรด')).toBeVisible();
  await page.goto('/recently-viewed');
  await expect(page.getByRole('alert')).toContainText('โหลดรายการที่ดูล่าสุดไม่สำเร็จ');
  await retry.click();
  await expect(page.getByRole('link', { name: 'เปิดรายการ ' + product.name })).toBeVisible();
  const clear = page.getByRole('button', { name: 'ล้างประวัติในอุปกรณ์นี้' });
  await clear.click();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(page.getByRole('link', { name: 'เปิดรายการ ' + product.name })).toBeVisible();
  await clear.click();
  await page.getByRole('button', { name: 'ยืนยันล้างประวัติ' }).click();
  await expect(page.getByText('ยังไม่มีเกมที่ดูล่าสุด')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('socialone.recent-products'))).toBeNull();
});
