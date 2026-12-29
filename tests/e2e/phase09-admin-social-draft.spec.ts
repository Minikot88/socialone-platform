import { expect, test } from './phase09-browser-audit';

const draft = {
  id: '00000000-0000-4000-8000-000000000081', name: 'Fixture Social draft', slug: 'fixture-social-draft',
  status: 'draft', description: null, row_version: 7, canonical_id: 'fixture:social-draft',
  product_type: 'social_service', fromCatalogProductVariantsProductId: [],
};
const published = { id: '00000000-0000-4000-8000-000000000082', name: 'Fixture published', status: 'published' };

test('Social admin reloads an uncertain draft save before re-entry', async ({ page }) => {
  const writes: unknown[] = [];
  await page.route('**/v1/social/admin/services?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [draft, published], page: 1, pageSize: 25, total: 2 } });
  });
  await page.route('**/v1/master-data/categories?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [], page: 1, pageSize: 25, total: 0 } });
  });
  const detailPath = '/v1/catalog/admin/products/' + draft.id;
  await page.route('**' + detailPath + '**', route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (request.method() === 'GET') {
      if (pathname === detailPath + '/publication-readiness') return route.fulfill({ json: { product_id: draft.id, eligible: false, blockers: ['missing_price'] } });
      if (pathname === detailPath + '/distribution-approval') return route.fulfill({ json: { enabled: false } });
      expect(pathname).toBe(detailPath);
      return route.fulfill({ json: draft });
    }
    expect(request.method()).toBe('PATCH');
    expect(pathname).toBe(detailPath + '/draft');
    writes.push(request.postDataJSON());
    if (writes.length === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: {
      id: draft.id, name: 'Fixture renamed', slug: draft.slug, description: null, status: 'draft', row_version: 8,
    } });
  });

  await page.goto('/admin/social');
  const list = page.locator('[data-v49-screen-id="81"]');
  await expect(list.getByRole('cell', { name: published.name, exact: true })).toBeVisible();
  await expect(list.getByRole('link', { name: published.name })).toHaveCount(0);
  await list.getByRole('link', { name: draft.name }).press('Enter');

  const name = page.getByRole('textbox', { name: 'ชื่อสินค้า' });
  const slug = page.getByRole('textbox', { name: 'Slug' });
  const description = page.getByRole('textbox', { name: 'รายละเอียด' });
  const save = page.getByRole('button', { name: 'บันทึก Draft' });
  const discard = page.getByRole('button', { name: 'ยกเลิกการแก้ไข' });
  await expect(name).toHaveValue(draft.name);
  await expect(page.getByRole('link', { name: 'กลับแค็ตตาล็อก Social' })).toBeVisible();
  await expect(save).toBeDisabled();

  await name.fill('Temporary name');
  await slug.fill('temporary-slug');
  await description.fill('Temporary description');
  await discard.press('Enter');
  await expect(name).toBeFocused();
  await expect(name).toHaveValue(draft.name);
  await expect(slug).toHaveValue(draft.slug);
  await expect(description).toHaveValue('');
  await expect(page.getByRole('status').filter({ hasText: 'ยกเลิกการแก้ไขแล้ว' })).toBeVisible();
  expect(writes).toEqual([]);

  await name.fill('   ');
  await save.click();
  await expect(name).toBeFocused();
  expect(writes).toEqual([]);
  await name.fill(draft.name);

  await slug.fill('invalid Slug');
  await save.click();
  await expect(slug).toBeFocused();
  expect(writes).toEqual([]);
  await slug.fill(draft.slug);
  await name.fill('Fixture renamed');
  await save.click();
  await expect(page.getByRole('alert').filter({ hasText: 'ยังยืนยันผลการบันทึกไม่ได้' })).toBeVisible();
  await expect(save).toBeDisabled();
  await page.locator('form').filter({ has: name }).getByRole('button', { name: 'โหลดข้อมูลล่าสุด' }).click();
  await expect(name).toHaveValue(draft.name);
  await name.fill('Fixture renamed');
  await save.click();
  await expect(page.getByRole('status').filter({ hasText: 'บันทึกรายละเอียดสินค้าแล้ว' })).toBeVisible();
  await expect(save).toBeDisabled();

  const payload = {
    name: 'Fixture renamed', slug: draft.slug, description: null, row_version: 7,
    original: { name: draft.name, slug: draft.slug, description: null },
  };
  expect(writes).toEqual([payload, payload]);
  await page.getByRole('link', { name: 'กลับแค็ตตาล็อก Social' }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/social$/);
});
