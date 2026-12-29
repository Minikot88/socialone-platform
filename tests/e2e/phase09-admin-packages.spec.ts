import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const endpoint = '**/v1/catalog/admin/variants?*';
const heading = 'จัดการแพ็กเกจเกม';
const unitPrice = '9007199254740993';
const variant = {
  id: 'package-001', sku: 'GAME-001', name: '100 เหรียญ', quantity: '100', status: 'active',
  relatedProductId: { name: 'เกมตัวอย่าง', product_type: 'game' },
  fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: unitPrice }],
};

test('Packages #80 keeps long game names readable at all required widths', async ({ page }) => {
  const name = 'FixturePackageGameName'.repeat(7);
  await page.route(endpoint, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: {
      data: [{ ...variant, relatedProductId: { ...variant.relatedProductId, name } }],
      page: 1, pageSize: 25, total: 1,
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/packages');
  const cell = page.getByRole('cell', { name, exact: true });
  await expect(cell).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'โหลดใหม่' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('region', { name: heading, exact: true })).toBeFocused();
  await verifyPopulatedLayout(page, async label => {
    expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth), label).toBeLessThanOrEqual(1);
  });
});

test('Packages #80 renders the game and current retail fields without rounding', async ({ page }) => {
  await page.route(endpoint, route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    expect(new URL(request.url()).searchParams.get('productType')).toBe('game');
    return route.fulfill({ json: {
      data: [variant, { ...variant, id: 'package-002', sku: 'GAME-002', name: '500 เหรียญ', status: 'retired', fromCatalogPricesVariantId: [] }],
      page: 1, pageSize: 25, total: 2,
    } });
  });
  await page.goto('/admin/packages');
  const screen = page.locator('[data-v49-screen-id="80"]');
  await expect(screen.getByRole('heading', { name: heading })).toBeVisible();
  await expect(screen.getByRole('columnheader', { name: 'ราคาขาย (หน่วยย่อย)' })).toBeVisible();
  const priced = screen.getByRole('row').filter({ hasText: 'GAME-001' });
  await expect(priced.getByRole('cell', { name: 'เกมตัวอย่าง', exact: true })).toBeVisible();
  await expect(priced.getByRole('cell', { name: `${unitPrice} THB`, exact: true })).toBeVisible();
  await expect(priced.getByRole('cell', { name: 'เปิดใช้งาน', exact: true })).toBeVisible();
  const unpriced = screen.getByRole('row').filter({ hasText: 'GAME-002' });
  await expect(unpriced.getByRole('cell', { name: '—', exact: true })).toBeVisible();
  await expect(unpriced.getByRole('cell', { name: 'เลิกใช้งาน', exact: true })).toBeVisible();
});

test('Packages #80 filters by server status from page one and preserves the search text', async ({ page }) => {
  const requests: Array<{ page: string | null; status: string | null; q: string | null }> = [];
  await page.route(endpoint, route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const params = new URL(request.url()).searchParams;
    const current = { page: params.get('page'), status: params.get('status'), q: params.get('q') };
    requests.push(current);
    const data = current.status === 'inactive' ? [{ ...variant, status: 'inactive' }] : current.page === '2'
      ? [{ ...variant, id: 'package-last', sku: 'GAME-LAST' }]
      : Array.from({ length: 25 }, (_, index) => ({ ...variant, id: `package-${index}`, sku: `GAME-PAGE1-${index}` }));
    return route.fulfill({ json: { data, page: Number(current.page), pageSize: 25, total: current.status ? 1 : 26 } });
  });
  await page.goto('/admin/packages');
  const screen = page.locator('[data-v49-screen-id="80"]');
  await expect(screen.getByRole('cell', { name: 'GAME-PAGE1-0', exact: true })).toBeVisible();
  await screen.getByRole('searchbox', { name: 'ค้นหา' }).fill('เกมตัวอย่าง');
  await expect.poll(() => requests.at(-1)).toEqual({ page: '1', status: null, q: 'เกมตัวอย่าง' });
  await screen.getByRole('button', { name: 'ถัดไป' }).click();
  await expect(screen.getByRole('cell', { name: 'GAME-LAST' })).toBeVisible();
  const before = requests.length;
  const filter = screen.getByRole('combobox', { name: 'สถานะแพ็กเกจ' });
  await filter.focus();
  await expect(filter).toBeFocused();
  await filter.selectOption('inactive');
  await expect(filter).toHaveValue('inactive');
  await expect(screen.getByRole('cell', { name: 'ปิดใช้งาน', exact: true })).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'GAME-LAST' })).toHaveCount(0);
  expect(requests.slice(before)).toEqual([{ page: '1', status: 'inactive', q: 'เกมตัวอย่าง' }]);
  await filter.selectOption('');
  await expect(screen.getByRole('cell', { name: 'GAME-PAGE1-0', exact: true })).toBeVisible();
  expect(requests.at(-1)).toEqual({ page: '1', status: null, q: 'เกมตัวอย่าง' });
});

test('Packages #80 hides rows when the API denies access', async ({ page }) => {
  await page.route(endpoint, route => route.fulfill({ status: 403, json: { message: 'Forbidden' } }));
  await page.goto('/admin/packages');
  const screen = page.locator('[data-v49-screen-id="80"]');
  await expect(screen.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(screen.getByRole('table').getByRole('columnheader', { name: 'SKU' })).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'GAME-001', exact: true })).toHaveCount(0);
});
