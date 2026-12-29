import { expect, test } from './phase09-browser-audit';

test('gear filters, recoverable comparison and eligible offers work together', async ({ page, baseURL }) => {
  const origin = process.env.NUXT_PUBLIC_API_BASE_URL ?? new URL(baseURL ?? 'http://127.0.0.1:3000').origin;
  const first = '00000000-0000-4000-8000-000000000111';
  const second = '00000000-0000-4000-8000-000000000112';
  const brand = '00000000-0000-4000-8000-000000000113';
  const category = '00000000-0000-4000-8000-000000000114';
  const offer = '00000000-0000-4000-8000-000000000115';
  const products = [
    { id: first, name: 'อุปกรณ์ทดสอบ A', prices: [{ currency_code: 'USD', retail_minor: '5500', variant: 'Standard' }] },
    { id: second, name: 'อุปกรณ์ทดสอบ B', prices: [{ currency_code: 'USD', retail_minor: '6500', variant: 'Plus' }] },
  ];
  let compareReads = 0;
  let filtersMatched = false;
  let redirectReads = 0;
  await page.route('**/v1/marketplace/gear**', async (route) => {
    const url = new URL(route.request().url());
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/gear')) {
      filtersMatched ||= url.searchParams.get('brand_id') === brand && url.searchParams.get('category_id') === category;
      return send(200, { data: products, total: products.length, page: 1, pageSize: 24 });
    }
    if (url.pathname.endsWith('/brands')) return send(200, [{ id: brand, name: 'แบรนด์ทดสอบ' }]);
    if (url.pathname.endsWith('/categories')) return send(200, [{ id: category, name: 'หมวดทดสอบ' }]);
    if (url.pathname.endsWith(`/${first}/offers/${offer}/redirect`)) {
      redirectReads++;
      return route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: 'ร้านค้าทดสอบในเครื่อง' });
    }
    if (url.pathname.endsWith(`/${first}/offers`)) {
      return send(200, [{ id: offer, valid_from: '2026-12-25T12:00:00Z', relatedProgramId: { name: 'ร้านค้าทดสอบ' } }]);
    }
    if (url.pathname.endsWith(first)) return send(200, products[0]);
    if (url.pathname.endsWith(second)) return ++compareReads === 1 ? send(503, {}) : send(200, products[1]);
    return send(404, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/marketplace/gear');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByText('ตัวกรอง', { exact: true }).click();
  await page.getByLabel('กรองแบรนด์').selectOption(brand);
  await page.getByRole('group', { name: 'หมวดหมู่' }).getByRole('checkbox', { name: 'หมวดทดสอบ' }).check();
  await expect.poll(() => filtersMatched).toBe(true);
  await page.getByRole('checkbox', { name: 'เปรียบเทียบ อุปกรณ์ทดสอบ A' }).check();
  await page.getByRole('checkbox', { name: 'เปรียบเทียบ อุปกรณ์ทดสอบ B' }).check();
  await page.getByRole('link', { name: 'เปรียบเทียบ 2 รายการ' }).click();
  await expect(page.getByRole('heading', { name: 'อุปกรณ์ทดสอบ A' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('โหลดสินค้าได้บางรายการ');
  await retry.click();
  await expect(page.getByRole('heading', { name: 'อุปกรณ์ทดสอบ B' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'อุปกรณ์เกมมิ่ง', exact: true }).first().click();
  await page.getByRole('link', { name: /อุปกรณ์ทดสอบ A/u }).click();
  await page.getByRole('link', { name: 'ดูข้อเสนอจากร้านค้า' }).click();
  const merchant = page.getByRole('link', { name: 'ไปยังร้านค้า ร้านค้าทดสอบ' });
  await expect(merchant).toHaveAttribute('href', `${origin}/v1/marketplace/gear/${first}/offers/${offer}/redirect`);
  await expect(merchant).toHaveAttribute('rel', /sponsored/u);
  await merchant.click();
  await expect(page.getByText('ร้านค้าทดสอบในเครื่อง', { exact: true })).toBeVisible();
  expect(redirectReads).toBe(1);
});
