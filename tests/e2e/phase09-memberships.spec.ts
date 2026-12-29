import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('published membership filters lead to comparison and recoverable plan detail', async ({ page }) => {
  const first = '00000000-0000-4000-8000-000000000121';
  const second = '00000000-0000-4000-8000-000000000122';
  const brand = '00000000-0000-4000-8000-000000000123';
  const category = '00000000-0000-4000-8000-000000000124';
  const products = [
    { id: first, name: 'Fixture Alpha', description: 'ข้อมูลแพ็กเกจ Alpha' },
    { id: second, name: 'Fixture Beta', description: 'ข้อมูลแพ็กเกจ Beta' },
  ].map((product, index) => ({
    ...product,
    fromCatalogProductVariantsProductId: [{
      id: product.id,
      name: 'Standard',
      fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: index ? '999' : '599' }],
      fromDigitalMembershipDetailsVariantId: { duration_days: index ? 90 : 30 },
    }],
  }));
  let filtered = false;
  let betaReads = 0;
  let availabilityReads = 0;
  await page.route('**/v1/digital/memberships**', async (route) => {
    const url = new URL(route.request().url());
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/brands')) return send(200, [{ id: brand, name: 'Fixture Platform' }]);
    if (url.pathname.endsWith('/categories')) return send(200, [{ id: category, name: 'Streaming' }]);
    if (url.pathname.endsWith('/memberships')) {
      filtered ||= url.searchParams.get('brand') === brand && url.searchParams.get('category') === category && url.searchParams.get('q') === 'Fixture';
      return send(200, { data: products, total: products.length });
    }
    if (url.pathname.endsWith('/availability')) {
      return ++availabilityReads === 1 ? send(503, {}) : send(200, { available: true });
    }
    if (url.pathname.endsWith(first)) return send(200, products[0]);
    if (url.pathname.endsWith(second)) return ++betaReads === 1 ? send(503, {}) : send(200, products[1]);
    return send(404, {});
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/digital/memberships');
  const retryList = page.getByRole('button', { name: 'ลองอีกครั้ง', exact: true });
  const retryFilters = page.getByRole('button', { name: 'ลองโหลดตัวกรองอีกครั้ง' });
  if (await retryList.isVisible()) await retryList.click();
  if (await retryFilters.isVisible()) await retryFilters.click();
  await page.getByRole('button', { name: /Fixture Platform/ }).click();
  await expect(page.getByRole('button', { name: /Fixture Platform/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByText('ค้นหาและกรองแพ็กเกจ', { exact: true }).click();
  await page.getByRole('combobox', { name: /^หมวดหมู่/ }).selectOption(category);
  await page.getByLabel('ค้นหาแพ็กเกจ').fill('Fixture');
  await page.getByLabel('ค้นหาแพ็กเกจ').press('Enter');
  await expect.poll(() => filtered).toBe(true);
  await page.getByRole('checkbox', { name: 'เปรียบเทียบ Fixture Alpha' }).check();
  await page.getByRole('checkbox', { name: 'เปรียบเทียบ Fixture Beta' }).check();
  await page.getByRole('link', { name: 'เปรียบเทียบแพ็กเกจ' }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดแพ็กเกจได้บางรายการ');
  await expect(page.locator('.compare-grid article').filter({ hasText: 'Fixture Alpha' }).getByRole('heading', { name: 'Standard' })).toBeVisible();
  await retryList.click();
  await expect(page.locator('.compare-grid article').filter({ hasText: 'Fixture Beta' }).getByRole('heading', { name: 'Standard' })).toBeVisible();
  await expect(page.getByText('90 วัน')).toBeVisible();
  await verifyPopulatedLayout(page);
  await expect(page.getByText(/9\.99/)).toBeVisible();
  await page.locator('.compare-grid article').filter({ hasText: 'Fixture Alpha' }).getByRole('link', { name: 'ดูรายละเอียด' }).click();
  await expect(page.getByRole('heading', { name: 'Fixture Alpha' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('ตรวจแพ็กเกจไม่สำเร็จ');
  await retryList.click();
  await expect(page.getByRole('status').filter({ hasText: 'มีอย่างน้อยหนึ่งแพ็กเกจที่พร้อมให้บริการ ยังไม่ยืนยันแพ็กเกจที่เลือก' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ซื้อทันที' })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
