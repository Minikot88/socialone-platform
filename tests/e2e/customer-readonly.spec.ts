import { expect, test } from '@playwright/test';

const publicCatalogPages = [
  ['/social', 'บริการโซเชียลมีเดีย'],
  ['/marketplace/accounts', 'ตลาดประกาศไอดีเกม'],
  ['/marketplace/gear', 'อุปกรณ์เกมมิ่ง'],
  ['/utility/mobile', 'เติมเงินมือถือ'],
  ['/utility/prepaid', 'บัตรเติมเงิน'],
  ['/digital/memberships', 'สมาชิกดิจิทัล'],
] as const;

test('customer catalog routes show live API data or honest empty/error states', async ({ page }) => {
  for (const [path, heading] of publicCatalogPages) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.locator('.state-panel, .service-grid, .listing-grid, .gear-grid, .utility-grid, .membership-grid').first()).toBeVisible({ timeout: 15000 });
  }
});

test('purchase review stays read-only and never submits checkout', async ({ page }) => {
  const checkoutPosts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/v1/commerce/checkout')) checkoutPosts.push(request.url());
  });
  await page.goto('/checkout');
  await expect(page.getByRole('heading', { name: 'ตรวจสอบคำสั่งซื้อ' })).toBeVisible();
  await expect(page.locator('.state-panel, .checkout-card').first()).toBeVisible({ timeout: 15000 });
  const paymentButton = page.getByRole('button', { name: /ชำระเงินยังไม่พร้อม/ });
  if (await paymentButton.count()) await expect(paymentButton).toBeDisabled();
  expect(checkoutPosts).toEqual([]);
});
