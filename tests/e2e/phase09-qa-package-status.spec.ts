import { expect, test } from './phase09-browser-audit';
import type { Page } from '@playwright/test';

const productId = '10000000-0000-4000-8000-000000000080';
const id = '10000000-0000-4000-8000-000000000081';
const listPath = '/v1/catalog/admin/variants';
const detailPath = '/v1/catalog/admin/products/' + productId;
const patchPath = '/v1/catalog/variants/' + id;
type State = { version: number; status: 'active' | 'inactive'; mode: 'success' | 'conflict' | 'uncertain' | 'wrong' | 'denied' };
async function fixture(page: Page, state: State) {
  const writes: unknown[] = [];
  await page.route('**/v1/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === listPath && request.method() === 'GET') return route.fulfill({ json: { data: [{
      id, product_id: productId, sku: 'FIXTURE-80', name: 'Fixture package', quantity: '100', status: state.status,
      relatedProductId: { name: 'Fixture game', product_type: 'game', row_version: state.version }, fromCatalogPricesVariantId: [],
    }], total: 1, page: 1, pageSize: 25 } });
    if (path === detailPath && request.method() === 'GET') {
      if (state.mode === 'denied') return route.fulfill({ status: 403, json: {} });
      return route.fulfill({ json: { id: productId, product_type: 'game', row_version: state.version,
        fromCatalogProductVariantsProductId: [{ id, status: state.status }] } });
    }
    if (path === patchPath && request.method() === 'PATCH') {
      writes.push(request.postDataJSON());
      if (state.mode === 'conflict') { state.version += 2; return route.fulfill({ status: 409, json: {} }); }
      if (state.mode === 'uncertain') return route.fulfill({ status: 503, json: {} });
      if (state.mode === 'wrong') return route.fulfill({ json: { id, status: 'inactive', product_version: 99 } });
      state.version++;
      state.status = 'inactive';
      return route.fulfill({ json: { id, status: state.status, product_version: state.version } });
    }
    if (path === '/v1/commerce/admin/dashboard' && request.method() === 'GET') return route.fulfill({ json: {} });
    return route.fulfill({ status: 401, json: {} });
  });
  return writes;
}
async function open(page: Page) {
  await page.goto('/admin/packages');
  const screen = page.locator('[data-v49-screen-id="80"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' }).click();
  return screen;
}
const body = { status: 'inactive', expected_status: 'active', expected_product_version: 7 };

test('Admin #80 confirms exact version and status and verifies the result', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'success' };
  const writes = await fixture(page, state);
  const screen = await open(page);
  const confirm = screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' });
  await expect(confirm).toBeFocused();
  expect(writes).toEqual([]);
  await confirm.press('Enter');
  await expect(screen.getByRole('status')).toContainText('อ่านสถานะแพ็กเกจล่าสุดแล้ว');
  await expect(screen.getByRole('cell', { name: 'ปิดใช้งาน', exact: true })).toBeVisible();
  expect(writes).toEqual([body]);
});

test('Admin #80 rejects an ABA preflight even when the status matches', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'success' };
  const writes = await fixture(page, state);
  const screen = await open(page);
  state.version = 9;
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ข้อมูลเปลี่ยนแปลงแล้ว');
  expect(writes).toEqual([]);
});

test('Admin #80 reloads a 409 after an ABA race without resubmitting', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'conflict' };
  const writes = await fixture(page, state);
  const screen = await open(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ข้อมูลเปลี่ยนแปลงแล้ว');
  expect(writes).toEqual([body]);
});

test('Admin #80 retains an uncertain old version across client navigation', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'uncertain' };
  const writes = await fixture(page, state);
  let screen = await open(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  const check = screen.getByRole('button', { name: 'ตรวจสอบสถานะล่าสุด' });
  await expect(check).toBeFocused();
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="80"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  state.version = 8; state.status = 'inactive';
  await screen.getByRole('button', { name: 'ตรวจสอบสถานะล่าสุด' }).click();
  await expect(screen.getByRole('status')).toContainText('อ่านสถานะแพ็กเกจล่าสุดแล้ว');
  expect(writes).toEqual([body]);
});

test('Admin #80 rejects an invalid receipt and holds the old version', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'wrong' };
  const writes = await fixture(page, state);
  const screen = await open(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  expect(writes).toEqual([body]);
});

test('Admin #80 hides editing after denied preflight', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'denied' };
  const writes = await fixture(page, state);
  const screen = await open(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ไม่มีสิทธิ์');
  await expect(screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' })).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('Admin #80 a late conflict cannot clear a newer pending attempt', async ({ page }) => {
  const state: State = { version: 7, status: 'active', mode: 'success' };
  const writes = await fixture(page, state);
  let release!: () => void;
  let entered!: () => void;
  const firstEntered = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  const requests: unknown[] = [];
  await page.route('**/v1/catalog/variants/' + id, async route => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      entered();
      await gate;
      return route.fulfill({ status: 409, json: {} });
    }
    return route.fulfill({ status: 503, json: {} });
  });
  let screen = await open(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await firstEntered;
  state.version = 8; state.status = 'inactive';
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="80"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' }).click();
  await expect(screen.getByRole('status')).toContainText('อ่านสถานะแพ็กเกจล่าสุดแล้ว');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' }).click();
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  const late = page.waitForResponse(response => response.url().endsWith('/catalog/variants/' + id) && response.status() === 409);
  release();
  await (await late).finished();
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="80"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะแพ็กเกจ Fixture package' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  expect(requests).toEqual([body, { status: 'active', expected_status: 'inactive', expected_product_version: 8 }]);
  expect(writes).toEqual([]);
});
