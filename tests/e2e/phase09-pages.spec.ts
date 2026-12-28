import { expect, test } from '@playwright/test';

test('V49 global search uses the public catalog APIs and renders actual results or an empty state', async ({ page }) => {
  await page.goto('/search?q=valorant');
  await expect(page.getByRole('heading', { name: 'ผลการค้นหา' })).toBeVisible();
  await expect(page.locator('.state-panel, .search-result').first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/ตัวอย่างสินค้า|ราคาจำลอง/)).toHaveCount(0);
});

test('public activity page returns real published content or an empty state', async ({ page }) => {
  await page.goto('/activities');
  await expect(page.getByRole('heading', { name: 'กิจกรรมเกมและอีเวนต์' })).toBeVisible();
  await expect(page.getByText('ยังไม่มีกิจกรรมที่เผยแพร่').or(page.getByText(/พบ \d+ กิจกรรม/))).toBeVisible();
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
    await expect(page.getByText(/เข้าสู่ระบบ|ไม่มีสิทธิ์|ไม่สามารถโหลด|โหลดข้อมูลไม่ได้/).first()).toBeVisible({ timeout: 15000 });
  }
});

test('desktop and mobile header navigation, theme toggle and search remain operable without horizontal overflow', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.getByRole('link', { name: 'SocialOne หน้าแรก' }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    if (width <= 700) {
      await expect(page.getByRole('button', { name: 'เปิดเมนู' })).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'เมนูด้านล่าง' })).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const themeToggle = page.getByRole('button', { name: 'สลับธีม' });
  const wasPressed = await themeToggle.getAttribute('aria-pressed');
  await themeToggle.click();
  await expect(themeToggle).toHaveAttribute('aria-pressed', wasPressed === 'true' ? 'false' : 'true');
  await expect(page.locator('html')).toHaveClass(/dark|light/);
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

  const menu = page.locator('button[aria-controls="primary-navigation"]');
  const navigation = page.getByRole('navigation', { name: 'เมนูหลัก' });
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
  await expect(page.getByRole('heading', { name: 'ข้อกำหนดการใช้งาน' })).toBeVisible();
});
