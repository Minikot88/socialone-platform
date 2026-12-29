import { expect, test } from './phase09-browser-audit';

const marketId = '00000000-0000-4000-8000-000000000088';
const variantId = '00000000-0000-4000-8000-000000000089';

test('Pricing #88 shows the authorized Nest rule fields without writes', async ({ page }) => {
  await page.route('**/v1/catalog/pricing-rules?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: {
      data: [
        { id: 'rate-rule', market_id: marketId, product_id: null, variant_id: null, currency_code: 'THB', rule_type: 'markup_rate', rate: '12.125', minimum_minor: '0', priority: 1, active: true },
        { id: 'fixed-rule', market_id: null, product_id: null, variant_id: variantId, currency_code: 'THB', rule_type: 'fixed_price', fixed_minor: '9007199254740993', minimum_minor: '100', priority: 2, active: false },
      ],
      page: 1, pageSize: 25, total: 2,
    } });
  });
  await page.goto('/admin/pricing');
  const screen = page.locator('[data-v49-screen-id="88"]');
  await expect(screen.getByRole('heading', { name: 'ตั้งราคาขายและ Markup', level: 1 })).toBeVisible();
  await expect(screen.getByRole('heading', { name: 'กฎราคาขาย' })).toBeVisible();
  const rate = screen.getByRole('article').filter({ hasText: '12.125%' });
  await expect(rate.getByText(`ตลาด · ${marketId}`, { exact: true })).toBeVisible();
  await expect(rate.getByText('บวกตามเปอร์เซ็นต์', { exact: true })).toBeVisible();
  await expect(rate.getByText('เปิดใช้', { exact: true })).toBeVisible();
  const fixed = screen.getByRole('article').filter({ hasText: '9007199254740993' });
  await expect(fixed.getByText(`ตัวเลือกสินค้า · ${variantId}`, { exact: true })).toBeVisible();
  await expect(fixed.getByText('ราคาคงที่', { exact: true })).toBeVisible();
  await expect(fixed.getByText('100', { exact: true })).toBeVisible();
  await expect(fixed.getByText('หยุดแสดง', { exact: true })).toBeVisible();
});

test('Pricing #88 leaves backend-denied rules hidden', async ({ page }) => {
  await page.route('**/v1/catalog/pricing-rules?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ status: 403, json: { message: 'Forbidden' } });
  });
  await page.goto('/admin/pricing');
  const screen = page.locator('[data-v49-screen-id="88"]');
  await expect(screen.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(screen.getByRole('table')).toHaveCount(0);
});
