import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const activeId = '00000000-0000-4000-8000-000000000088';
const inactiveId = '00000000-0000-4000-8000-000000000089';
const baseMinor = '9007199254740993';
const retailMinor = '10133099161583617';
const pricingList = '**/v1/catalog/pricing-rules?*';
const pricingPreview = `**/v1/catalog/pricing-rules/${activeId}/preview`;
const pricingRows = {
  data: [
    { id: activeId, market_id: activeId, rule_type: 'markup_rate', rate: '12.5', active: true, currency_code: 'THB', minimum_minor: '0' },
    { id: inactiveId, variant_id: inactiveId, rule_type: 'fixed_price', fixed_minor: '200', active: false, currency_code: 'THB', minimum_minor: '0' },
  ],
  page: 1, pageSize: 25, total: 2,
};

function hasPricingPayload(page: Page) {
  return page.evaluate(() => {
    const node = document.querySelector<HTMLElement & {
      __vue_app__?: { $nuxt?: { payload: { data: Record<string, unknown> } } };
    }>('#__nuxt');
    const cache = node?.__vue_app__?.$nuxt?.payload.data;
    if (!cache) throw new Error('Fixture could not inspect the Nuxt payload');
    return Object.hasOwn(cache, 'admin:pricing:v1/catalog/pricing-rules?page=1&pageSize=25');
  });
}

test('Pricing #88 validates, retries and closes the read-only preview by keyboard', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-pricing-token', url: baseURL! }]);
  let previewCalls = 0;
  await page.route(pricingList, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: pricingRows });
  });
  await page.route(pricingPreview, route => {
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(request.headers()['x-csrf-token']).toBe('fixture-pricing-token');
    expect(request.postDataJSON()).toEqual({ base_minor: baseMinor });
    previewCalls++;
    return previewCalls === 1
      ? route.fulfill({ status: 503, json: { message: 'Fixture unavailable' } })
      : route.fulfill({ json: { retail_minor: retailMinor } });
  });

  await page.goto('/admin/pricing');
  const screen = page.locator('[data-v49-screen-id="88"]');
  const trigger = screen.getByRole('button', { name: 'ดูตัวอย่างราคา' });
  await expect(trigger).toHaveCount(1);
  await trigger.press('Enter');
  const form = screen.getByRole('form', { name: 'ตัวอย่างราคา' });
  const input = form.getByRole('textbox', { name: 'ต้นทุน (หน่วยย่อย)' });
  await expect(input).toBeFocused();
  await input.fill('1.25');
  await input.press('Enter');
  await expect(form.getByRole('alert')).toContainText('ตัวเลข 1–18 หลัก');
  await expect(input).toBeFocused();
  expect(previewCalls).toBe(0);

  await input.fill(baseMinor);
  await input.press('Enter');
  await expect(form.getByRole('alert')).toContainText('คำนวณราคาตัวอย่างไม่สำเร็จ');
  await expect(input).toHaveValue(baseMinor);
  await form.getByRole('button', { name: 'ลองคำนวณอีกครั้ง' }).press('Enter');
  await expect(form.getByRole('status')).toContainText(`${retailMinor} THB`);
  expect(previewCalls).toBe(2);
  await verifyPopulatedLayout(page);

  await input.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('Pricing #88 ignores a late result after cancel and reopen', async ({ page }) => {
  let finish!: () => void;
  const held = new Promise<void>(resolve => { finish = resolve; });
  await page.route(pricingList, route => route.fulfill({ json: pricingRows }));
  await page.route(pricingPreview, async route => {
    await held;
    await route.fulfill({ json: { retail_minor: retailMinor } });
  });
  try {
    await page.goto('/admin/pricing');
    const screen = page.locator('[data-v49-screen-id="88"]');
    const trigger = screen.getByRole('button', { name: 'ดูตัวอย่างราคา' });
    await trigger.press('Enter');
    const form = screen.getByRole('form', { name: 'ตัวอย่างราคา' });
    const input = form.getByRole('textbox', { name: 'ต้นทุน (หน่วยย่อย)' });
    await input.fill(baseMinor);
    const sent = page.waitForRequest(request => request.url().endsWith('/preview'));
    await input.press('Enter');
    await sent;

    await form.getByRole('button', { name: 'ยกเลิก' }).press('Enter');
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    const returned = page.waitForResponse(response => response.url().endsWith('/preview'));
    finish();
    await returned;
    await expect(input).toHaveValue('');
    await expect(form.getByRole('status')).toHaveCount(0);
    await expect(form.getByRole('alert')).toHaveCount(0);
  } finally {
    finish();
  }
});

for (const deniedStatus of [401, 403] as const) {
  test(`Pricing #88 clears protected rules on preview ${deniedStatus} and recovers from a fresh list`, async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: 'session', value: 'fixture-pricing-admin', url: baseURL!, httpOnly: true },
      { name: 'csrf_token', value: 'fixture-pricing-token', url: baseURL! },
    ]);
    expect(await context.cookies(baseURL)).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'session', value: 'fixture-pricing-admin', httpOnly: true }),
    ]));
    await page.addInitScript(() => {
      const browserFetch = window.fetch;
      window.fetch = (request, init) => {
        const url = new URL(request instanceof Request ? request.url : request, location.href);
        if (url.pathname.startsWith('/v1/catalog/pricing-rules') && init?.credentials !== 'include') {
          throw new Error('Pricing requests must use the browser session');
        }
        return browserFetch(request, init);
      };
    });
    let reads = 0;
    let previews = 0;
    const otherRequests: string[] = [];
    await page.route('**/v1/**', route => {
      const request = route.request();
      const pathname = new URL(request.url()).pathname;
      if (pathname === '/v1/catalog/pricing-rules' && request.method() === 'GET') {
        reads++;
        const response = structuredClone(pricingRows);
        if (reads > 1) response.data[0]!.rate = '18';
        return route.fulfill({ json: response });
      }
      if (pathname === `/v1/catalog/pricing-rules/${activeId}/preview` && request.method() === 'POST') {
        previews++;
        expect(request.headers()['x-csrf-token']).toBe('fixture-pricing-token');
        expect(request.postDataJSON()).toEqual({ base_minor: baseMinor });
        return route.fulfill({ status: deniedStatus, json: { message: 'fixture restricted diagnostics' } });
      }
      otherRequests.push(`${request.method()} ${pathname}`);
      return route.fulfill({ status: 405, json: {} });
    });

    await page.goto('/admin/pricing');
    const screen = page.locator('[data-v49-screen-id="88"]');
    const preview = screen.getByRole('button', { name: 'ดูตัวอย่างราคา' });
    await expect(screen.getByRole('article').filter({ hasText: '12.5%' })).toBeVisible();
    expect(await hasPricingPayload(page)).toBe(true);
    await preview.press('Enter');
    const form = screen.getByRole('form', { name: 'ตัวอย่างราคา' });
    const input = form.getByRole('textbox', { name: 'ต้นทุน (หน่วยย่อย)' });
    await input.fill(baseMinor);
    await input.press('Enter');

    const text = deniedStatus === 401 ? 'เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล' : 'บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้';
    const notice = screen.getByRole('alert').filter({ hasText: text });
    await expect(notice).toBeFocused();
    await expect(form).toHaveCount(0);
    await expect(screen.locator('.pricing-card-grid')).toHaveCount(0);
    expect(await hasPricingPayload(page)).toBe(false);
    await expect(screen).not.toContainText('fixture restricted diagnostics');

    await notice.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
    await expect(screen.getByRole('article').filter({ hasText: '18%' })).toBeVisible();
    await expect(notice).toHaveCount(0);
    await expect(screen).not.toContainText('12.5%');
    await expect(preview).toBeVisible();
    expect(await hasPricingPayload(page)).toBe(true);
    expect([reads, previews, otherRequests]).toEqual([2, 1, []]);
  });
}

test('Pricing #88 closes an open preview when refreshing rules loses access', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-pricing-admin', url: baseURL!, httpOnly: true }]);
  let reads = 0;
  let previews = 0;
  await page.route(pricingList, route => {
    expect(route.request().method()).toBe('GET');
    reads++;
    if (reads === 2) return route.fulfill({ status: 403, json: { message: 'fixture restricted diagnostics' } });
    return route.fulfill({ json: pricingRows });
  });
  await page.route(pricingPreview, route => {
    previews++;
    return route.fulfill({ json: { retail_minor: retailMinor } });
  });

  await page.goto('/admin/pricing');
  const screen = page.locator('[data-v49-screen-id="88"]');
  const form = screen.getByRole('form', { name: 'ตัวอย่างราคา' });
  await screen.getByRole('button', { name: 'ดูตัวอย่างราคา' }).press('Enter');
  await form.getByRole('textbox', { name: 'ต้นทุน (หน่วยย่อย)' }).fill(baseMinor);
  await form.getByRole('button', { name: 'คำนวณราคา' }).press('Enter');
  await expect(form.getByRole('status')).toContainText(retailMinor);

  await screen.getByRole('button', { name: 'โหลดใหม่', exact: true }).press('Enter');
  const notice = screen.getByRole('alert').filter({ hasText: 'บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้' });
  await expect(notice).toBeVisible();
  await expect(form).toHaveCount(0);
  await expect(screen).not.toContainText(retailMinor);
  await expect(screen.locator('.pricing-card-grid')).toHaveCount(0);
  expect(await hasPricingPayload(page)).toBe(false);

  await notice.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(screen.getByRole('button', { name: 'ดูตัวอย่างราคา' })).toBeVisible();
  await expect(form).toHaveCount(0);
  expect([reads, previews]).toEqual([3, 1]);
});

for (const [label, response] of [
  ['missing', {}], ['negative', { retail_minor: '-1' }], ['number', { retail_minor: 123 }],
] as const) {
  test(`Pricing #88 rejects a malformed preview receipt (${label})`, async ({ page }) => {
    await page.route(pricingList, route => route.fulfill({ json: pricingRows }));
    await page.route(pricingPreview, route => route.fulfill({ json: response }));
    await page.goto('/admin/pricing');
    const screen = page.locator('[data-v49-screen-id="88"]');
    await screen.getByRole('button', { name: 'ดูตัวอย่างราคา' }).press('Enter');
    const form = screen.getByRole('form', { name: 'ตัวอย่างราคา' });
    const input = form.getByRole('textbox', { name: 'ต้นทุน (หน่วยย่อย)' });
    await input.fill('100');
    await input.press('Enter');
    await expect(form.getByRole('alert')).toContainText('คำนวณราคาตัวอย่างไม่สำเร็จ');
    await expect(form.getByRole('status')).toHaveCount(0);
  });
}
