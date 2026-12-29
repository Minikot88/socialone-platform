import { expect, test } from './phase09-browser-audit';
import { test as browserTest, type Page } from '@playwright/test';

const id = '00000000-0000-4000-8000-000000000081';
const initial = { id, name: 'Fixture social draft', slug: 'fixture-social-draft', description: null,
  product_type: 'social_service', status: 'draft', canonical_id: 'fixture:social', row_version: 7,
  fromCatalogProductVariantsProductId: [], fromCatalogProductCategoriesProductId: [] };
const path = '/v1/catalog/admin/products/' + id;
const draftPath = path + '/draft';
const reloadLabel = 'โหลดข้อมูลล่าสุด';
const publishLabel = 'เผยแพร่สินค้า';

async function openDraft(page: Page) {
  await page.route('**/v1/social/admin/services?*', route => route.fulfill({
    json: { data: [initial], page: 1, pageSize: 25, total: 1 },
  }));
  await page.route(url => url.pathname === '/v1/master-data/categories', route => route.fulfill({
    json: { data: [], page: 1, pageSize: 25, total: 0 },
  }));
  await page.route(url => url.pathname === path + '/publication-readiness', route => route.fulfill({
    json: { product_id: id, eligible: true, blockers: [] },
  }));
  await page.route(url => url.pathname === path + '/distribution-approval', route => route.fulfill({
    json: { enabled: false },
  }));
  await page.goto('/admin/social');
  await page.getByRole('link', { name: initial.name }).press('Enter');
}

function draftFields(page: Page) {
  const name = page.getByRole('textbox', { name: 'ชื่อสินค้า' });
  const form = page.locator('form').filter({ has: name });
  return {
    name,
    save: form.getByRole('button', { name: 'บันทึก Draft' }),
    alert: form.getByRole('alert'),
    status: form.getByRole('status'),
    reload: form.getByRole('button', { name: reloadLabel, exact: true }),
    publish: page.getByRole('button', { name: publishLabel, exact: true }),
  };
}

for (const committed of [true, false]) {
  test(`an uncertain draft save requires a fresh read before another write (committed=${committed})`, async ({ page }) => {
    let product = { ...initial };
    const writes: unknown[] = [];
    let reads = 0;
    await page.route(url => url.pathname === path || url.pathname === draftPath, async route => {
      const request = route.request();
      const pathname = new URL(request.url()).pathname;
      if (request.method() === 'GET' && pathname === path) {
        reads++;
        return route.fulfill({ json: product });
      }
      if (request.method() === 'PATCH' && pathname === draftPath) {
        const payload = request.postDataJSON();
        writes.push(payload);
        if (writes.length === 1) {
          if (committed) product = { ...product, name: payload.name, row_version: 8 };
          return route.fulfill({ status: 503, json: {} });
        }
        product = { ...product, name: payload.name, row_version: product.row_version + 1 };
        return route.fulfill({ json: product });
      }
      return route.fulfill({ status: 404, json: {} });
    });
    await openDraft(page);
    const { name, save, alert, status, reload, publish } = draftFields(page);
    await expect(name).toHaveValue(initial.name);
    await expect(publish).toBeEnabled();
    await name.fill('Fixture renamed');
    await expect(publish).toBeDisabled();
    await save.click();
    await expect(alert).toContainText('ยังยืนยันผลการบันทึกไม่ได้');
    await expect(save).toBeDisabled();
    await expect(publish).toBeDisabled();
    expect(writes).toHaveLength(1);
    await reload.click();
    await expect(name).toHaveValue(committed ? 'Fixture renamed' : initial.name);
    await expect.poll(() => reads).toBe(2);
    await expect(save).toBeDisabled();
    await expect(publish).toBeEnabled();
    if (!committed) {
      await name.fill('Fixture renamed');
      await save.click();
      await expect(status).toHaveText('บันทึกรายละเอียดสินค้าแล้ว');
    }
    const payload = { name: 'Fixture renamed', slug: initial.slug, description: null,
      row_version: 7, original: { name: initial.name, slug: initial.slug, description: null } };
    expect(writes).toEqual(committed ? [payload] : [payload, payload]);
  });
}

test('catalog access denial exposes no draft mutation controls', async ({ page }) => {
  const methods: string[] = [];
  await page.route(url => url.pathname === path, route => {
    methods.push(route.request().method());
    return route.fulfill({ status: 403, json: {} });
  });
  await openDraft(page);
  await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์จัดการ Catalog');
  const { name, save, publish } = draftFields(page);
  await expect(name).toHaveCount(0);
  await expect(save).toHaveCount(0);
  await expect(publish).toHaveCount(0);
  expect(methods).toEqual(['GET']);
});

for (const status of [401, 403]) {
  test(`a ${status} draft write clears protected data until an authorized read`, async ({ page }) => {
    let reads = 0, writes = 0;
    await page.route(url => url.pathname === path || url.pathname === draftPath, route => {
      const request = route.request();
      const pathname = new URL(request.url()).pathname;
      if (request.method() === 'GET' && pathname === path) {
        reads++;
        return reads === 2 ? route.fulfill({ status: 403, json: {} }) : route.fulfill({ json: initial });
      }
      if (request.method() === 'PATCH' && pathname === draftPath) {
        writes++;
        return route.fulfill({ status, json: {} });
      }
      return route.fulfill({ status: 405, json: {} });
    });
    await openDraft(page);
    const { name, save, publish } = draftFields(page);
    await expect(name).toHaveValue(initial.name);
    await expect(publish).toBeEnabled();
    await name.fill('Fixture renamed');
    await save.click();
    const denied = page.getByRole('alert');
    const reload = denied.getByRole('button', { name: reloadLabel, exact: true });
    await expect(denied).toContainText(status === 401 ? 'เข้าสู่ระบบเพื่อจัดการ Catalog' : 'บัญชีนี้ไม่มีสิทธิ์จัดการ Catalog');
    await expect(name).toHaveCount(0);
    await expect(save).toHaveCount(0);
    await expect(publish).toHaveCount(0);
    await expect(page.getByText(initial.canonical_id, { exact: true })).toHaveCount(0);
    await reload.click();
    await expect.poll(() => reads).toBe(2);
    await expect(denied).toContainText('บัญชีนี้ไม่มีสิทธิ์จัดการ Catalog');
    await expect(name).toHaveCount(0);
    await reload.click();
    await expect(name).toHaveValue(initial.name);
    await expect(publish).toBeEnabled();
    expect({ reads, writes }).toEqual({ reads: 3, writes: 1 });
  });
}

browserTest('timeouts and inconsistent success responses require a fresh read', async ({ page }) => {
  const unexpected: string[] = [];
  page.on('pageerror', error => unexpected.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !/408/.test(message.text())) unexpected.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400 && response.status() !== 408) unexpected.push(`HTTP ${response.status()}`);
  });
  const cases = ['timeout', 'id', 'version', 'status', 'name', 'slug', 'description'];
  let writes = 0, reads = 0;
  await page.route(url => url.pathname === path || url.pathname === draftPath, route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (request.method() === 'GET' && pathname === path) { reads++; return route.fulfill({ json: initial }); }
    if (request.method() !== 'PATCH' || pathname !== draftPath) return route.fulfill({ status: 405, json: {} });
    const current = cases[writes++];
    if (current === 'timeout') return route.fulfill({ status: 408, json: {} });
    const saved = { ...initial, name: 'Fixture renamed', row_version: 8 };
    const changes: Record<string, object> = {
      id: { id: 'other' }, version: { row_version: 7 }, status: { status: 'published' },
      name: { name: initial.name }, slug: { slug: 'other' }, description: { description: 'other' },
    };
    return route.fulfill({ json: { ...saved, ...changes[current] } });
  });
  await openDraft(page);
  const { name, save, alert, reload, publish } = draftFields(page);
  for (const [index] of cases.entries()) {
    await expect(name).toHaveValue(initial.name);
    await expect(publish).toBeEnabled();
    await name.fill('Fixture renamed');
    await save.click();
    await expect(alert).toContainText('ยังยืนยันผลการบันทึกไม่ได้');
    await expect(save).toBeDisabled();
    await expect(publish).toBeDisabled();
    expect(writes).toBe(index + 1);
    await reload.click();
    await expect(name).toHaveValue(initial.name);
    await expect.poll(() => reads).toBe(index + 2);
  }
  expect({ reads, writes }).toEqual({ reads: cases.length + 1, writes: cases.length });
  expect(unexpected).toEqual([]);
});
