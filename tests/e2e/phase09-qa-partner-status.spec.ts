import { expect, test } from './phase09-browser-audit';
import type { Page } from '@playwright/test';

const id = '10000000-0000-4000-8000-000000000086';
const version = '2026-12-28T01:02:03.123456Z';
const nextVersion = '2026-12-28T01:02:03.123457Z';
const laterVersion = '2026-12-28T01:02:03.123458Z';
const listPath = '/v1/digital/admin/affiliate-programs';
type State = { status: 'active' | 'suspended'; version: string; mode: 'success' | 'conflict' | 'uncertain' | 'wrong' | 'denied' };
async function fixture(page: Page, state: State) {
  const writes: unknown[] = [];
  await page.route('**/v1/**', route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === listPath && request.method() === 'GET') {
      if (state.mode === 'denied') return route.fulfill({ status: 403, json: {} });
      return route.fulfill({ json: [{ id, name: 'Fixture Partner', code: 'FIXTURE', network: 'Fixture', terms_url: null, status: state.status, version: state.version }] });
    }
    if (path === listPath + '/' + id && request.method() === 'PATCH') {
      writes.push(request.postDataJSON());
      if (state.mode === 'conflict') { state.version = laterVersion; return route.fulfill({ status: 409, json: {} }); }
      if (state.mode === 'uncertain') return route.fulfill({ status: 503, json: {} });
      if (state.mode === 'wrong') return route.fulfill({ json: { id, status: 'suspended', version } });
      state.status = 'suspended'; state.version = nextVersion;
      return route.fulfill({ json: { id, status: state.status, version: state.version } });
    }
    if (path === '/v1/commerce/admin/dashboard' && request.method() === 'GET') return route.fulfill({ json: {} });
    return route.fulfill({ status: 401, json: {} });
  });
  return writes;
}
async function confirm(page: Page) {
  const screen = page.locator('[data-v49-screen-id="86"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' }).click();
  await screen.getByRole('combobox', { name: 'สถานะใหม่' }).selectOption('suspended');
  await screen.getByRole('button', { name: 'ตรวจสอบการเปลี่ยนแปลง' }).click();
  return screen;
}
const body = { status: 'suspended', expected_status: 'active', expected_version: version };

test('Admin #86 sends the exact microsecond version after confirmation', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'success' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  const screen = await confirm(page);
  expect(writes).toEqual([]);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).press('Enter');
  await expect(screen.getByRole('status')).toContainText('ตรวจสอบสถานะล่าสุดแล้ว');
  expect(writes).toEqual([body]);
});

test('Admin #86 detects an ABA version before writing', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'success' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  const screen = await confirm(page);
  state.version = nextVersion;
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ข้อมูลเปลี่ยนแปลงแล้ว');
  expect(writes).toEqual([]);
});

test('Admin #86 reloads after a 409 without repeating the write', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'conflict' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  const screen = await confirm(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ข้อมูลเปลี่ยนแปลงแล้ว');
  expect(writes).toEqual([body]);
});

test('Admin #86 keeps an old read pending across client navigation until a newer version arrives', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'uncertain' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  let screen = await confirm(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ตรวจสอบสถานะล่าสุด' })).toBeFocused();
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="86"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  state.version = nextVersion; state.status = 'suspended';
  await screen.getByRole('button', { name: 'ตรวจสอบสถานะล่าสุด' }).click();
  await expect(screen.getByRole('status')).toContainText('ตรวจสอบสถานะล่าสุดแล้ว');
  expect(writes).toEqual([body]);
});

test('Admin #86 holds an invalid receipt while the old version remains visible', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'wrong' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  const screen = await confirm(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  expect(writes).toEqual([body]);
});

test('Admin #86 hides editing after access is denied', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'success' };
  const writes = await fixture(page, state);
  await page.goto('/admin/partners');
  const screen = await confirm(page);
  state.mode = 'denied';
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('status')).toContainText('ไม่มีสิทธิ์');
  await expect(screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' })).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('Admin #86 a late conflict cannot clear a newer pending attempt', async ({ page }) => {
  const state: State = { status: 'active', version, mode: 'success' };
  const writes = await fixture(page, state);
  let release!: () => void;
  let entered!: () => void;
  const firstEntered = new Promise<void>(resolve => { entered = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  const requests: unknown[] = [];
  await page.route('**/v1/digital/admin/affiliate-programs/' + id, async route => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      entered();
      await gate;
      return route.fulfill({ status: 409, json: {} });
    }
    return route.fulfill({ status: 503, json: {} });
  });
  await page.goto('/admin/partners');
  let screen = await confirm(page);
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await firstEntered;
  state.status = 'suspended'; state.version = nextVersion;
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="86"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' }).click();
  await expect(screen.getByRole('status')).toContainText('ตรวจสอบสถานะล่าสุดแล้ว');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' }).click();
  await screen.getByRole('combobox', { name: 'สถานะใหม่' }).selectOption('active');
  await screen.getByRole('button', { name: 'ตรวจสอบการเปลี่ยนแปลง' }).click();
  await screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  const late = page.waitForResponse(response => response.url().endsWith('/affiliate-programs/' + id) && response.status() === 409);
  release();
  await (await late).finished();
  await page.getByRole('link', { name: 'Admin Center', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.goBack();
  screen = page.locator('[data-v49-screen-id="86"]');
  await screen.getByRole('button', { name: 'เปลี่ยนสถานะ Fixture Partner' }).click();
  await expect(screen.getByRole('alert')).toContainText('ยังยืนยันผลไม่ได้');
  await expect(screen.getByRole('button', { name: 'ยืนยันการเปลี่ยนสถานะ' })).toHaveCount(0);
  expect(requests).toEqual([body, { status: 'active', expected_status: 'suspended', expected_version: nextVersion }]);
  expect(writes).toEqual([]);
});
