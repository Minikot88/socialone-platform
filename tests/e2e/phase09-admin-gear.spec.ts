import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const listEndpoint = '**/v1/marketplace/admin/gear?*';
const draft = {
  id: '00000000-0000-4000-8000-000000000084', name: 'Fixture Gear Draft', slug: 'fixture-gear-draft',
  status: 'draft', description: null, row_version: 3, canonical_id: 'fixture:gear',
  product_type: 'gear', fromCatalogProductVariantsProductId: [],
  category_names: ['Audio', 'Peripherals'], affiliate_program_names: ['Merchant A', 'Merchant B'],
};
const published = {
  id: '00000000-0000-4000-8000-000000000085', name: 'Fixture Published Gear', status: 'published',
  category_names: [], affiliate_program_names: [],
};

test('Admin Gear #84 keeps linked program names readable across required widths', async ({ page }) => {
  const name = 'FixtureAffiliateProgram'.repeat(6);
  await page.route(listEndpoint, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [{ ...published, affiliate_program_names: [name] }], page: 1, pageSize: 25, total: 1 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/gear');
  const cell = page.getByRole('cell', { name, exact: true });
  await expect(cell).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'โหลดใหม่' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('region', { name: 'จัดการสินค้าอุปกรณ์เกมมิ่ง' })).toBeFocused();
  await verifyPopulatedLayout(page, async label => {
    expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth), label).toBeLessThanOrEqual(1);
  });
});

test('Admin Gear #84 shows linked categories and programs and enters only the existing draft editor', async ({ page }) => {
  const writes: unknown[] = [];
  await page.route(listEndpoint, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [draft, published], page: 1, pageSize: 25, total: 2 } });
  });
  const path = '/v1/catalog/admin/products/' + draft.id;
  await page.route(`**${path}**`, route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      if (pathname === path + '/publication-readiness') return route.fulfill({ json: { product_id: draft.id, eligible: false, blockers: ['missing_price'] } });
      if (pathname === path + '/distribution-approval') return route.fulfill({ json: { enabled: false } });
      expect(pathname).toBe(path);
      return route.fulfill({ json: draft });
    }
    expect(request.method()).toBe('PATCH');
    expect(pathname).toBe(`${path}/draft`);
    writes.push(request.postDataJSON());
    return route.fulfill({ json: {
      id: draft.id, name: 'Fixture Revised Gear', slug: draft.slug, description: null, status: 'draft', row_version: 4,
    } });
  });

  await page.goto('/admin/gear');
  const list = page.locator('[data-v49-screen-id="84"]');
  const draftRow = list.getByRole('row').filter({ hasText: draft.name });
  const publishedRow = list.getByRole('row').filter({ hasText: published.name });
  await expect(draftRow.getByRole('cell', { name: 'Audio · Peripherals' })).toBeVisible();
  await expect(draftRow.getByRole('cell', { name: 'Merchant A · Merchant B' })).toBeVisible();
  await expect(publishedRow.getByRole('cell', { name: '—', exact: true })).toHaveCount(2);
  await expect(publishedRow.getByRole('link')).toHaveCount(0);
  await draftRow.getByRole('link', { name: draft.name }).press('Enter');

  const name = page.getByRole('textbox', { name: 'ชื่อสินค้า' });
  await expect(name).toHaveValue(draft.name);
  await name.fill('Fixture Revised Gear');
  await page.getByRole('button', { name: 'บันทึก Draft' }).press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'บันทึกรายละเอียดสินค้าแล้ว' })).toBeVisible();
  expect(writes).toEqual([{
    name: 'Fixture Revised Gear', slug: draft.slug, description: null, row_version: 3,
    original: { name: draft.name, slug: draft.slug, description: null },
  }]);
  await page.getByRole('link', { name: 'กลับรายการอุปกรณ์เกมมิ่ง' }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/gear$/);
});

test('Admin Gear #84 hides the list and draft actions on authorization denial', async ({ page }) => {
  await page.route(listEndpoint, route => route.fulfill({ status: 403, json: { message: 'Forbidden' } }));
  await page.goto('/admin/gear');
  const list = page.locator('[data-v49-screen-id="84"]');
  await expect(list.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(list.getByRole('columnheader', { name: 'สินค้า', exact: true })).toBeVisible();
  await expect(list.getByRole('link')).toHaveCount(0);
  await expect(list.getByRole('row')).toHaveCount(2);
});
