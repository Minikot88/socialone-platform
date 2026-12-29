import { expect, test } from './phase09-browser-audit';

test('affiliate report renders the product and verified conversion count from the API', async ({ page }) => {
  // Match MarketplaceService.affiliateReport, including rows with no verified conversions.
  const report = {
    data: [
      { id: 'fixture-gear-offer', status: 'active', product_name: 'อุปกรณ์ทดสอบ Affiliate', clicks: 12, verified_conversions: 3, verified_commissions: { THB: '145', USD: '9' } },
      { id: 'fixture-draft-offer', status: 'draft', product_name: 'อุปกรณ์ทดสอบไม่มี Conversion', clicks: 0, verified_conversions: 0, verified_commissions: {} },
    ],
    page: 1, pageSize: 25, total: 2,
  };
  let reads = 0;
  await page.route('**/v1/marketplace/admin/affiliate-report**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(request.method()).toBe('GET');
    expect(url.pathname).toBe('/v1/marketplace/admin/affiliate-report');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('25');
    if (++reads === 1) return route.fulfill({ status: 403, json: {} });
    return route.fulfill({ status: 200, json: report });
  });

  await page.goto('/admin/affiliate-report');
  await expect(page.getByRole('heading', { name: 'รายงานพันธมิตร' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();

  const table = page.getByRole('table');
  const rows = table.getByRole('row').filter({ has: page.getByRole('cell') });
  await expect(rows.nth(0).getByRole('cell')).toHaveText(['อุปกรณ์ทดสอบ Affiliate', '12', '3']);
  await expect(rows.nth(1).getByRole('cell')).toHaveText(['อุปกรณ์ทดสอบไม่มี Conversion', '0', '0']);
  await expect(table.getByRole('columnheader')).toHaveText(['สินค้า', 'คลิก', 'Conversion ที่ยืนยันแล้ว']);
  await expect(page.getByRole('navigation', { name: 'แบ่งหน้า' })).toContainText('2 รายการ');
  expect(reads).toBe(2);
});
