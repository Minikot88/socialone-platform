import { expect, test } from '@playwright/test';

test('V49 storefront renders the real catalog empty state and public API is reachable', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /สำรวจตลาด SocialOne/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'เกมยอดนิยม' })).toBeVisible();
  await expect(page.getByText('ยังไม่มีเกมที่เปิดให้บริการ')).toBeVisible();
  const response = await request.get('http://127.0.0.1:3001/v1/catalog/products?productType=game&page=1&pageSize=10&sort=newest');
  expect(response.status()).toBe(200);
});

test('V49 game catalog shows only real published products', async ({ page }) => {
  await page.goto('/catalog/game-topup');
  await expect(page.getByRole('heading', { name: 'เติมเกม' })).toBeVisible();
  await expect(page.getByText('ยังไม่มีสินค้าเปิดให้บริการในหมวดนี้')).toBeVisible();
  await expect(page.getByText(/ราคาจำลอง|ตัวอย่างสินค้า/)).toHaveCount(0);
});

test('login screen exposes username/email, password and recovery controls', async ({ page }) => {
  await page.goto('/auth/login');
  await expect(page.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeVisible();
  await expect(page.getByLabel('ชื่อผู้ใช้หรืออีเมล')).toBeVisible();
  await expect(page.getByLabel('รหัสผ่าน')).toBeVisible();
  await expect(page.getByRole('link', { name: /ลืมรหัสผ่าน/ })).toBeVisible();
});

test('storefront stays within the mobile viewport and exposes a menu button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'เปิดเมนู' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test('Nest API health endpoint responds without a database', async ({ request }) => {
  const response = await request.get('http://127.0.0.1:3001/v1/health');
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok', service: 'socialone-api' });
});
