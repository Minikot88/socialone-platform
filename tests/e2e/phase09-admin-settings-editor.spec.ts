import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const key = 'fixture_max_results';
const firstVersion = '2026-12-27T05:00:00.000Z';
const secondVersion = '2026-12-27T05:01:00.000Z';
const thirdVersion = '2026-12-27T05:02:00.000Z';

async function settingsFixture(page: Page, canUpdate: boolean, revokeOnSave = false, listDenied = () => false) {
  let current = { id: 'setting-1', key, value: 10, value_type: 'integer', updated_at: firstVersion };
  const writes: unknown[] = [];
  await page.route('**/v1/system/settings**', async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === 'GET' && pathname.endsWith('/write-access')) {
      return route.fulfill({ json: { canUpdate, editableKeys: canUpdate ? [key] : [] } });
    }
    if (request.method() === 'GET' && pathname === '/v1/system/settings') {
      if (listDenied()) return route.fulfill({ status: 403, json: {} });
      return route.fulfill({ json: [
        current,
        { id: 'setting-2', key: 'fixture_json', value_type: 'json', value: { a: 1 }, updated_at: firstVersion },
        { id: 'setting-3', key: 'security.owner_bootstrap_consumed', value_type: 'boolean', value: true, updated_at: firstVersion },
      ] });
    }
    expect(request.method()).toBe('PATCH');
    expect(pathname).toBe(`/v1/system/settings/${key}`);
    const payload = request.postDataJSON();
    writes.push(payload);
    if (revokeOnSave) return route.fulfill({ status: 403, json: {} });
    if (writes.length === 1) {
      current = { ...current, value: 12, updated_at: secondVersion };
      return route.fulfill({ status: 409, json: {} });
    }
    current = { ...current, value: payload.value, updated_at: thirdVersion };
    return route.fulfill({ json: current });
  });
  return writes;
}

test('settings editor saves a typed value against the loaded version and requires reload after a stale write', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  const writes = await settingsFixture(page, true);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/admin/settings');
  const editor = page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' });
  const picker = editor.getByRole('combobox', { name: 'การตั้งค่า', exact: true });
  await expect(picker.locator('option')).toHaveCount(2);
  await picker.selectOption(key);
  const edit = editor.getByRole('button', { name: 'แก้ไข', exact: true });
  await edit.press('Enter');
  const entry = editor.getByRole('textbox', { name: `ค่า · ${key}` });
  await expect(entry).toBeFocused();
  await entry.fill('1.5');
  await editor.getByRole('button', { name: 'บันทึก', exact: true }).press('Enter');
  await expect(editor.getByRole('alert')).toContainText('จำนวนเต็ม');
  expect(writes).toHaveLength(0);
  await entry.fill('15');
  await editor.getByRole('button', { name: 'บันทึก', exact: true }).press('Enter');
  await expect(editor.getByRole('alert')).toBeFocused();
  await expect(editor.getByRole('alert')).toContainText('การตั้งค่าเปลี่ยนแล้ว');
  await expect(editor.getByRole('button', { name: 'บันทึก', exact: true })).toHaveCount(0);
  expect(writes).toEqual([{ value: 15, valueType: 'number', expectedUpdatedAt: firstVersion }]);
  await editor.getByRole('button', { name: 'โหลดการตั้งค่าใหม่' }).press('Enter');
  await expect(picker).toBeFocused();
  await edit.press('Enter');
  await expect(entry).toHaveValue('12');
  await entry.fill('17');
  await editor.getByRole('button', { name: 'บันทึก', exact: true }).press('Enter');
  await expect(editor.getByRole('status')).toHaveText('บันทึกการตั้งค่าแล้ว');
  expect(writes).toEqual([
    { value: 15, valueType: 'number', expectedUpdatedAt: firstVersion },
    { value: 17, valueType: 'number', expectedUpdatedAt: secondVersion },
  ]);
  await expect(page.locator('.settings-grid > div').filter({ has: page.getByText(key, { exact: true }) })).toContainText('17');
});

test('losing Settings read access evicts the list and discards the draft before authorization returns', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  let denied = false;
  const writes = await settingsFixture(page, true, false, () => denied);
  await page.goto('/admin/settings');
  const editor = page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' });
  const picker = editor.getByRole('combobox', { name: 'การตั้งค่า', exact: true });
  await picker.selectOption(key);
  await editor.getByRole('button', { name: 'แก้ไข', exact: true }).press('Enter');
  await editor.getByRole('textbox').fill('123');
  denied = true;
  await page.getByRole('button', { name: 'โหลดใหม่', exact: true }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(page.getByText(key, { exact: true })).toHaveCount(0);
  await expect(editor.getByRole('textbox')).toHaveCount(0);
  expect(await page.evaluate(() => {
    const root = document.querySelector<HTMLElement & {
      __vue_app__?: { $nuxt?: { payload: { data: Record<string, unknown> } } };
    }>('#__nuxt');
    return Object.hasOwn(root?.__vue_app__?.$nuxt?.payload.data ?? {}, 'admin:settings:v1/system/settings');
  })).toBe(false);
  denied = false;
  await page.getByRole('alert').getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await picker.selectOption(key);
  await editor.getByRole('button', { name: 'แก้ไข', exact: true }).press('Enter');
  await expect(editor.getByRole('textbox')).toHaveValue('10');
  expect(writes).toHaveLength(0);
});

test('a late save acknowledgement after read denial neither resurrects Settings nor reloads it', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  let denied = false;
  await settingsFixture(page, true, false, () => denied);
  let acknowledge!: () => void;
  const responseGate = new Promise<void>(resolve => { acknowledge = resolve; });
  let listReads = 0;
  page.on('request', request => {
    if (request.method() === 'GET' && new URL(request.url()).pathname === '/v1/system/settings') listReads++;
  });
  await page.route(`**/v1/system/settings/${key}`, async route => {
    await responseGate;
    return route.fulfill({ json: { key, value: 20, value_type: 'integer', updated_at: secondVersion } });
  });
  try {
    await page.goto('/admin/settings');
    const editor = page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' });
    await editor.getByRole('combobox').selectOption(key);
    await editor.getByRole('button', { name: 'แก้ไข', exact: true }).press('Enter');
    await editor.getByRole('textbox').fill('20');
    const started = page.waitForRequest(request => request.method() === 'PATCH');
    await editor.getByRole('button', { name: 'บันทึก', exact: true }).press('Enter');
    await started;

    denied = true;
    await page.getByRole('button', { name: 'โหลดใหม่', exact: true }).press('Enter');
    await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
    const readsAfterDenial = listReads;
    const settled = page.waitForResponse(response => response.request().method() === 'PATCH');
    acknowledge();
    await (await settled).finished();
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expect(editor).toHaveCount(0);
    await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
    expect(listReads).toBe(readsAfterDenial);
  } finally {
    acknowledge();
  }
});

test('settings remain readable to a read-only operator and revoke the editor on a denied save', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-reader', url: baseURL!, httpOnly: true }]);
  const readOnlyWrites = await settingsFixture(page, false);
  await page.goto('/admin/settings');
  await expect(page.locator('.settings-grid').getByText(key, { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' })).toHaveCount(0);
  expect(readOnlyWrites).toHaveLength(0);

  await page.unroute('**/v1/system/settings**');
  const writes = await settingsFixture(page, true, true);
  await page.reload();
  const editor = page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' });
  const picker = editor.getByRole('combobox', { name: 'การตั้งค่า', exact: true });
  await picker.selectOption(key);
  await editor.getByRole('button', { name: 'แก้ไข', exact: true }).press('Enter');
  await editor.getByRole('textbox').fill('30');
  await editor.getByRole('button', { name: 'บันทึก', exact: true }).press('Enter');
  await expect(editor.getByRole('alert')).toHaveText('คุณไม่มีสิทธิ์แก้ไขการตั้งค่าแล้ว');
  await expect(editor.getByRole('textbox')).toHaveCount(0);
  await expect(picker).toHaveCount(0);
  expect(writes).toHaveLength(1);
});
