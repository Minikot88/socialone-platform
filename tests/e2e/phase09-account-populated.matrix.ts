import { expect, test } from './phase09-browser-audit';
import { v49Viewports, verifyPopulatedLayout } from './v49-viewports';

const displayName = 'บัญชีตัวอย่างสำหรับการตรวจหน้าจอ';
const email = `${'fixture'.repeat(9)}@${'account'.repeat(8)}.example.test`;
const accountCookie = 'matrix-owner-'.padEnd(43, 'a');
const screens = [
  { id: 36, path: '/account', heading: 'ภาพรวมบัญชี' },
  { id: 37, path: '/account/profile', heading: 'ข้อมูลส่วนตัวและการตั้งค่า' },
];

test('#36 account recovers a failed logout and clears the owner view after success', async ({ page, context, baseURL }) => {
  expect(new URL(baseURL!).origin).toBe('http://127.0.0.1:55950');
  await page.emulateMedia({ colorScheme: 'light' });
  await context.addCookies([
    { name: 'session', value: accountCookie, url: baseURL!, httpOnly: true },
    { name: 'csrf_token', value: 'fixture-csrf', url: baseURL! },
  ]);
  let attempts = 0;
  await page.route('**/v1/auth/logout', async route => {
    expect(route.request().method()).toBe('POST');
    expect(await route.request().headerValue('x-csrf-token')).toBe('fixture-csrf');
    if (++attempts === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ status: 204, headers: { 'Set-Cookie': 'session=; Max-Age=0; Path=/' } });
  });
  await page.goto('/account');
  const member = page.getByRole('heading', { name: 'fixture-customer' });
  await expect(member).toBeVisible();
  const menu = page.getByRole('button', { name: 'เปิดเมนู' });
  await expect(menu).toBeEnabled();
  await menu.press('Enter');
  const theme = page.getByRole('navigation', { name: 'เมนูหลัก' }).getByRole('button', { name: 'ธีมมืด' });
  await theme.press('Enter');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/u);
  await theme.press('Escape');
  await expect(member).toBeVisible();
  const logout = page.getByRole('button', { name: 'ออกจากระบบ', exact: true });
  await logout.click();
  await expect(page.getByRole('alert')).toContainText('ออกจากระบบไม่สำเร็จ');
  await expect(member).toBeVisible();
  await logout.click();
  await expect(page).toHaveURL(/\/auth\/login$/u);
  await expect(member).toHaveCount(0);
  expect(attempts).toBe(2);
});

for (const screen of screens) {
  test(`#${screen.id} populated customer account stays readable with long addresses`, async ({ page, context, baseURL }, testInfo) => {
    expect(new URL(baseURL!).origin).toBe('http://127.0.0.1:55950');
    await context.addCookies([{ name: 'session', value: accountCookie, url: baseURL!, httpOnly: true }]);
    const response = await page.goto(screen.path);
    expect(response?.status()).toBe(200);
    const accountEmail = page.getByRole('main').getByText(email, { exact: true });
    await expect(page.getByRole('heading', { name: screen.heading, exact: true })).toBeVisible();
    await expect(accountEmail).toBeVisible();
    if (screen.id === 36) {
      expect(response?.headers()['cache-control']).toBe('private, no-store');
      expect(await response?.text()).toContain(email);
      const shortcuts = page.getByRole('navigation', { name: 'เมนูบัญชี' });
      const targets = await shortcuts.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')));
      expect(targets).toEqual(['/account/profile', '/account/security', '/account/sessions', '/wallet', '/orders',
        '/favorites', '/notifications', '/loyalty', '/account/coupons', '/referral', '/check-in', '/support']);
    } else {
      await expect(page.getByLabel('ชื่อที่แสดง')).toHaveValue(displayName);
      await expect(page.getByRole('button', { name: 'บันทึกการตั้งค่า' })).toBeEnabled();
    }

    const observations: string[] = [];
    await verifyPopulatedLayout(page, async label => {
      const fits = await accountEmail.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const bounds = element.getBoundingClientRect();
        return [...range.getClientRects()].every(line => line.left >= bounds.left - 1 && line.right <= bounds.right + 1);
      });
      expect(fits, `${label} private account address`).toBe(true);
      observations.push(label);
      if (testInfo.project.name === 'chromium' && [390, 1440].includes(page.viewportSize()!.width)) {
        const [, theme, dimensions] = label.split(' ');
        await page.screenshot({
          path: testInfo.outputPath(`${screen.id}-${theme}-${dimensions}.png`),
          animations: 'disabled',
        });
      }
    });
    expect(observations).toHaveLength(v49Viewports.length * 2);

    await context.clearCookies({ name: 'session' });
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('เข้าสู่ระบบ');
    await expect(accountEmail).toHaveCount(0);

    await testInfo.attach('v49-populated-observations', {
      body: JSON.stringify({ screenId: screen.id, role: 'customer', state: 'owned verified account',
        browser: testInfo.project.name, result: 'PASS', observations }),
      contentType: 'application/json',
    });
  });
}
