import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
async function navigateAdmin(page: import('@playwright/test').Page, label: string, path: string) {
  await page.getByRole('searchbox', { name: 'ค้นหาเมนูจัดการ' }).fill(label);
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true }).locator('a[href="' + path + '"]').press('Enter');
}

import { verifyPopulatedLayout } from './v49-viewports';

const ruleId = '00000000-0000-4000-8000-000000000088';
const listPath = '/v1/catalog/pricing-rules';
const statusPath = `${listPath}/${ruleId}/status`;
const token = 'fixture-pricing-status-csrf';
const screen = (page: Page) => page.locator('[data-v49-screen-id="88"]');
const form = (page: Page) => screen(page).getByRole('form', { name: 'ยืนยันการเปลี่ยนสถานะกฎราคา' });
const trigger = (page: Page, active: boolean) => screen(page).getByRole('button', { name: `${active ? 'เปิดใช้กฎราคา' : 'ปิดใช้กฎราคา'} ตลาด · ${ruleId} รหัสกฎ ${ruleId}`, exact: true });

type FixtureResult = { status?: number; json: unknown };

function ruleList(active: boolean, present = true) {
  return { data: present ? [{ id: ruleId, market_id: ruleId, rule_type: 'markup_rate', rate: '12.5', active, currency_code: 'THB', minimum_minor: '0' }] : [], page: 1, pageSize: 25, total: Number(present) };
}

async function installFixture(
  page: Page,
  baseURL: string,
  read: (pageNumber: number) => FixtureResult,
  patch: (active: boolean) => FixtureResult | Promise<FixtureResult>,
) {
  const calls: Array<'read' | boolean> = [];
  const unexpected: string[] = [];
  await page.addInitScript(() => {
    const browserFetch = window.fetch;
    window.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input, location.href);
      if (url.pathname.startsWith('/v1/catalog/pricing-rules') && init?.credentials !== 'include') {
        throw new Error('Pricing controls must use the browser session');
      }
      return browserFetch(input, init);
    };
  });
  await page.route('**/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === baseURL && url.pathname === listPath && request.method() === 'GET') {
      const pageNumber = Number(url.searchParams.get('page'));
      expect(pageNumber).toBeGreaterThan(0);
      expect(url.searchParams.get('pageSize')).toBe('25');
      calls.push('read');
      return route.fulfill(read(pageNumber));
    }
    if (url.origin === baseURL && url.pathname === statusPath && request.method() === 'PATCH') {
      expect(url.search).toBe('');
      expect(request.headers()['x-csrf-token']).toBe(token);
      const body = request.postDataJSON() as { active: boolean };
      expect(body).toEqual({ active: expect.any(Boolean) });
      calls.push(body.active);
      return route.fulfill(await patch(body.active));
    }
    if (url.pathname === '/v1/system/settings' && request.method() === 'GET') return route.fulfill({ json: [] });
    if (url.pathname === '/v1/system/settings/write-access' && request.method() === 'GET') {
      return route.fulfill({ json: { canUpdate: false, editableKeys: [] } });
    }
    unexpected.push(`${request.method()} ${url.pathname}`);
    return route.fulfill({ status: 405, json: {} });
  });
  return { calls, unexpected };
}

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: 'session', value: 'fixture-pricing-admin', url: baseURL!, httpOnly: true },
    { name: 'csrf_token', value: token, url: baseURL! },
  ]);
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
});

async function start(page: Page, active: boolean) {
  await trigger(page, active).press('Enter');
  await expect(form(page).getByRole('button', { name: 'ยกเลิก', exact: true })).toBeFocused();
  await expect(form(page)).toContainText(`ตลาด · ${ruleId}`);
}

const confirm = (page: Page, active: boolean) => form(page).getByRole('button', { name: active ? 'ยืนยันเปิดใช้' : 'ยืนยันปิดใช้', exact: true });
const checkCurrent = (page: Page) => form(page).getByRole('button', { name: 'ตรวจสถานะล่าสุด', exact: true });

test('Pricing status #88 confirms one change, cancels by keyboard and supports enable and disable', async ({ page, baseURL }) => {
  let active = true;
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(active) }), async next => {
    if (!next) await held;
    active = next;
    return { json: { id: ruleId, active } };
  });
  try {
    await page.goto('/admin/pricing');
    await start(page, false);
    await verifyPopulatedLayout(page, async label => {
      await expect(form(page), label).toBeVisible();
      await expect(confirm(page, false), label).toBeEnabled();
      await expect(form(page).getByRole('button', { name: 'ยกเลิก', exact: true }), label).toBeEnabled();
    });
    await form(page).getByRole('button', { name: 'ยกเลิก', exact: true }).focus();
    await page.keyboard.press('Escape');
    await expect(form(page)).toHaveCount(0);
    await expect(trigger(page, false)).toBeFocused();
    expect(fx.calls).toEqual(['read']);

    await start(page, false);
    await confirm(page, false).press('Enter');
    await expect.poll(() => fx.calls).toEqual(['read', false]);
    await expect(form(page)).toHaveAttribute('aria-busy', 'true');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(form(page)).toBeVisible();
    expect(fx.calls).toEqual(['read', false]);
    release();
    await expect(form(page)).toHaveCount(0);
    await expect(trigger(page, true)).toBeFocused();
    await expect(screen(page).getByRole('button', { name: 'ดูตัวอย่างราคา' })).toHaveCount(0);

    await start(page, true);
    await confirm(page, true).press('Enter');
    await expect(trigger(page, false)).toBeFocused();
    await expect(screen(page).getByRole('button', { name: 'ดูตัวอย่างราคา' })).toBeVisible();
    expect(fx.calls).toEqual(['read', false, true]);
    expect(fx.unexpected).toEqual([]);
  } finally { release(); }
});

test('Pricing status #88 reconciles a lost acknowledgement using one fresh list and never resends', async ({ page, baseURL }) => {
  let active = true;
  const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(active) }), next => {
    active = next;
    return { status: 503, json: { message: 'fixture-private-detail' } };
  });
  await page.goto('/admin/pricing');
  await start(page, false);
  await confirm(page, false).press('Enter');
  await expect(checkCurrent(page)).toBeFocused();
  await expect(confirm(page, false)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(checkCurrent(page)).toBeVisible();
  await expect(trigger(page, false)).toHaveCount(0);
  await expect(screen(page).getByRole('button', { name: /^ตรวจผลกฎราคา/u })).toBeDisabled();
  expect(fx.calls).toEqual(['read', false]);
  await checkCurrent(page).press('Enter');
  await expect(form(page)).toHaveCount(0);
  await expect(trigger(page, true)).toBeFocused();
  await expect(screen(page).getByRole('status').filter({ hasText: 'สถานะล่าสุดเป็นปิดใช้' })).toBeVisible();
  await expect(screen(page)).not.toContainText('fixture-private-detail');
  expect(fx.calls).toEqual(['read', false, 'read']);
  expect(fx.unexpected).toEqual([]);
});

test('Pricing status #88 keeps failed reconciliation safe and requires a new confirmation if no change is observed', async ({ page, baseURL }) => {
  let reads = 0;
  const fx = await installFixture(page, baseURL!, () => {
    reads++;
    return reads === 2 ? { status: 503, json: { message: 'fixture-private-detail' } } : { json: ruleList(true) };
  }, () => ({ status: 503, json: {} }));
  await page.goto('/admin/pricing');
  await start(page, false);
  await confirm(page, false).press('Enter');
  await checkCurrent(page).press('Enter');
  await expect(form(page).getByRole('alert')).toContainText('ตรวจสถานะล่าสุดไม่สำเร็จ');
  await expect(confirm(page, false)).toHaveCount(0);
  await checkCurrent(page).press('Enter');
  await expect(form(page)).toHaveCount(0);
  await expect(trigger(page, false)).toBeFocused();
  await expect(screen(page).getByRole('status').filter({ hasText: 'ยังไม่พบการเปลี่ยนสถานะ' })).toBeVisible();
  await start(page, false);
  await expect(confirm(page, false)).toBeEnabled();
  expect(fx.calls).toEqual(['read', false, 'read', 'read']);
  expect(fx.unexpected).toEqual([]);
});

test('Pricing status #88 removes a missing rule only after the authorized list is read again', async ({ page, baseURL }) => {
  let present = true;
  const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(true, present) }), () => {
    present = false;
    return { status: 404, json: {} };
  });
  await page.goto('/admin/pricing');
  await start(page, false);
  await confirm(page, false).press('Enter');
  await checkCurrent(page).press('Enter');
  await expect(form(page)).toHaveCount(0);
  await expect(screen(page).getByRole('status').filter({ hasText: 'ไม่พบกฎราคาในรายการล่าสุด' })).toBeVisible();
  await expect(trigger(page, false)).toHaveCount(0);
  expect(fx.calls).toEqual(['read', false, 'read']);
  expect(fx.unexpected).toEqual([]);
});

for (const denied of [401, 403] as const) {
  test(`Pricing status #88 clears protected rules on PATCH ${denied} and reloads without another write`, async ({ page, baseURL }) => {
    const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(true) }), () => ({ status: denied, json: { message: 'fixture-private-detail' } }));
    await page.goto('/admin/pricing');
    await start(page, false);
    await confirm(page, false).press('Enter');
    const message = denied === 401 ? 'เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล' : 'บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้';
    const notice = screen(page).getByRole('alert').filter({ hasText: message });
    await expect(notice).toBeFocused();
    await expect(form(page)).toHaveCount(0);
    await expect(screen(page).getByRole('table')).toHaveCount(0);
    await expect(screen(page)).not.toContainText('fixture-private-detail');
    await notice.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
    await expect(trigger(page, false)).toBeVisible();
    expect(fx.calls).toEqual(['read', false, 'read']);
    expect(fx.unexpected).toEqual([]);
  });
}

test('Pricing status #88 discards an unsubmitted confirmation on navigation', async ({ page, baseURL }) => {
  const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(true) }), next => ({ json: { id: ruleId, active: next } }));
  await page.goto('/admin/pricing');
  await start(page, false);
  await navigateAdmin(page, 'การตั้งค่าระบบ', '/admin/settings');
  await expect(page).toHaveURL(/\/admin\/settings$/u);
  await expect(form(page)).toHaveCount(0);
  await navigateAdmin(page, 'ตั้งราคาขายและ Markup', '/admin/pricing');
  await expect(page).toHaveURL(/\/admin\/pricing$/u);
  await expect(trigger(page, false)).toBeVisible();
  await expect(form(page)).toHaveCount(0);
  expect(fx.calls).toEqual(['read', 'read']);
  expect(fx.unexpected).toEqual([]);
});

test('Pricing status #88 keeps the same page during confirmation, pending write and reconciliation', async ({ page, baseURL }) => {
  let active = true;
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const pages: number[] = [];
  const fx = await installFixture(page, baseURL!, pageNumber => {
    pages.push(pageNumber);
    const first = ruleList(active).data[0]!;
    const extra = Array.from({ length: 24 }, (_, index) => {
      const id = `00000000-0000-4000-8001-${String(index).padStart(12, '0')}`;
      return { ...first, id };
    });
    return { json: { data: pageNumber === 1 ? [first, ...extra] : [extra[0]], page: pageNumber, pageSize: 25, total: 26 } };
  }, async next => {
    await held;
    active = next;
    return { status: 503, json: {} };
  });
  try {
    await page.goto('/admin/pricing');
    const nextPage = page.getByRole('navigation', { name: 'แบ่งหน้า' }).getByRole('button', { name: 'ถัดไป' });
    await expect(nextPage).toBeEnabled();
    await expect(screen(page).getByRole('button', { name: `ปิดใช้กฎราคา ตลาด · ${ruleId} รหัสกฎ 00000000-0000-4000-8001-000000000000`, exact: true })).toBeVisible();
    await start(page, false);
    await expect(nextPage).toBeDisabled();
    await confirm(page, false).press('Enter');
    await expect.poll(() => fx.calls).toEqual(['read', false]);
    await expect(nextPage).toBeDisabled();
    release();
    await expect(checkCurrent(page)).toBeFocused();
    await expect(nextPage).toBeDisabled();
    await checkCurrent(page).press('Enter');
    await expect(form(page)).toHaveCount(0);
    await expect(nextPage).toBeEnabled();
    expect([pages, fx.calls, fx.unexpected]).toEqual([[1, 1], ['read', false, 'read'], []]);
  } finally { release(); }
});

test('Pricing status #88 keeps a pending rule locked through a round trip and resumes reconciliation', async ({ page, baseURL }) => {
  let active = true;
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const fx = await installFixture(page, baseURL!, () => ({ json: ruleList(active) }), async next => {
    await held;
    active = next;
    return { status: 503, json: {} };
  });
  try {
    await page.goto('/admin/pricing');
    await start(page, false);
    await confirm(page, false).press('Enter');
    await expect.poll(() => fx.calls).toEqual(['read', false]);
    await navigateAdmin(page, 'การตั้งค่าระบบ', '/admin/settings');
    await expect(page).toHaveURL(/\/admin\/settings$/u);
    await expect(form(page)).toHaveCount(0);
    await navigateAdmin(page, 'ตั้งราคาขายและ Markup', '/admin/pricing');
    await expect(page).toHaveURL(/\/admin\/pricing$/u);
    await expect.poll(() => fx.calls).toEqual(['read', false, 'read']);
    await expect(trigger(page, false)).toHaveCount(0);
    await expect(screen(page).getByRole('button', { name: /^กำลังบันทึกกฎราคา/u })).toBeDisabled();

    const returned = page.waitForResponse(response => new URL(response.url()).pathname === statusPath);
    release();
    await returned;
    const resume = screen(page).getByRole('button', { name: new RegExp(`^ตรวจผลกฎราคา.*${ruleId}$`, 'u') });
    await resume.press('Enter');
    await expect(checkCurrent(page)).toBeFocused();
    await expect(confirm(page, false)).toHaveCount(0);
    await checkCurrent(page).press('Enter');
    await expect(trigger(page, true)).toBeFocused();
    await expect(screen(page).getByRole('status').filter({ hasText: 'สถานะล่าสุดเป็นปิดใช้' })).toBeVisible();
    expect(fx.calls).toEqual(['read', false, 'read', 'read']);
    expect(fx.unexpected).toEqual([]);
  } finally { release(); }
});
