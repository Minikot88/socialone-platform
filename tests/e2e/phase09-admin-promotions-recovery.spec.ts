import { expect, test } from './phase09-browser-audit';

test('Promotions denial clears private controls and retries only the read', async ({ page }) => {
  const methods: string[] = [];
  let allowed = false;
  await page.route('**/v1/content/admin/promotions**', route => {
    const request = route.request();
    methods.push(request.method());
    expect(request.method()).toBe('GET');
    return route.fulfill({ status: allowed ? 200 : 403, json: allowed ? { data: [], total: 0 } : {} });
  });
  await page.goto('/admin/promotions');
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('ไม่มีสิทธิ์');
  await expect(page.getByRole('button', { name: 'สร้างคูปองเฉพาะบัญชี' })).toHaveCount(0);
  allowed = true;
  await alert.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.getByRole('button', { name: 'สร้างคูปองเฉพาะบัญชี' })).toBeVisible();
  expect(methods).toEqual(['GET', 'GET']);
});

test('Promotions guest is offered sign-in without private controls', async ({ page }) => {
  await page.route('**/v1/content/admin/promotions**', route => route.fulfill({ status: 401, json: {} }));
  await page.goto('/admin/promotions');
  const signIn = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toHaveAttribute('href', '/auth/login?returnTo=/admin/promotions');
  await expect(page.getByRole('button', { name: 'สร้างคูปองเฉพาะบัญชี' })).toHaveCount(0);
});
