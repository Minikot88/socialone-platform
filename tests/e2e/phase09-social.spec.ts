import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';
import type { Page } from '@playwright/test';

async function openSocial(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/help');
  await page.locator('a[href="/social"]:visible').first().click();
  await expect(page).toHaveURL(/\/social$/u);
  if (viewport) await page.setViewportSize(viewport);
}

test('social review uses configured fields and currency and clears an old quote on variant change', async ({ page }, testInfo) => {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const productId = '00000000-0000-4000-8000-000000000007';
  const first = '00000000-0000-4000-8000-000000000008';
  const second = '00000000-0000-4000-8000-000000000009';
  const variants = [
    { id: first, name: 'แพ็กเกจลิงก์', min_quantity: 100, fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: '500' }] },
    { id: second, name: 'แพ็กเกจชื่อผู้ใช้', min_quantity: 150, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '600' }] },
  ];
  const service = { id: productId, name: 'บริการสำหรับทดสอบ', fromCatalogProductVariantsProductId: variants };
  let validations = 0;
  let quotes = 0;
  await page.route('**/v1/social/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    const send = (status: number, json: object) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'GET') {
      if (path.endsWith('/services')) return send(200, { data: [service], total: 1 });
      if (path.endsWith(`/services/${productId}`)) return send(200, service);
      if (path.endsWith('/input-requirements')) return send(200, { fields: [path.includes(first)
        ? { field_key: 'target_url', label: 'ลิงก์เป้าหมาย', required: true, value_type: 'text' }
        : { field_key: 'username', label: 'ชื่อผู้ใช้ปลายทาง', required: true, value_type: 'text' }] });
      return send(200, []);
    }
    if (path.endsWith(`/${first}/input-validation`)) {
      validations++;
      expect(request.postDataJSON()).toEqual({ quantity: '200', values: { target_url: 'https://example.test/post' } });
      return send(200, { valid: true });
    }
    if (path.endsWith(`/${first}/price-preview`)) {
      quotes++;
      expect(request.postDataJSON()).toEqual({ quantity: '200', currency_code: 'USD' });
      return send(quotes === 1 ? 503 : 200, { quantity: '200', currency_code: 'USD', retail_minor: '850', price_basis_quantity: 100 });
    }
    return send(405, {});
  });

  await page.route('**/v1/catalog/variants/**/availability', route => route.fulfill({ json: { available: true, stock_available: null } }));
  await page.setViewportSize({ width: 320, height: 800 });
  await openSocial(page);
  await page.locator('.workspace-search input').fill('fixture');
  await page.locator('.workspace-search').getByRole('button', { name: 'ค้นหา', exact: true }).click();
  await page.locator('.workspace-selectors select').nth(1).selectOption(productId);
  const quantity = page.getByLabel('จำนวน', { exact: true });
  const link = page.getByLabel('ลิงก์เป้าหมาย');
  const submit = page.getByRole('button', { name: 'ตรวจข้อมูลและดูราคา' });
  await expect(link).toBeVisible();
  await expect(quantity).toHaveValue('100');
  await quantity.fill('200');
  await link.fill('https://example.test/post');
  await submit.click();
  await expect(page.locator('#social-workspace-request').getByRole('alert')).toContainText('ยังตรวจสอบไม่ได้');
  await expect(link).toHaveValue('https://example.test/post');
  await submit.click();
  await expect(page.getByText('ราคาประมาณ:', { exact: false })).toBeVisible();
  await verifyPopulatedLayout(page);
  await expect(page.locator('#social-workspace-request').getByText(/8\.50/u)).toBeVisible();
  expect({ validations, quotes }).toEqual({ validations: 2, quotes: 2 });
  await page.locator('.workspace-variant select').selectOption(second);
  await expect(page.getByLabel('ชื่อผู้ใช้ปลายทาง')).toHaveValue('');
  await expect(link).toHaveCount(0);
  await expect(quantity).toHaveValue('150');
  await expect(page.getByText('ราคาประมาณ:', { exact: false })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('social catalog filters reset pagination and owned social history links to status', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000017';
  let reset = false;
  let releaseSearch!: () => void;
  const pendingSearch = new Promise<void>(resolve => { releaseSearch = resolve; });
  await page.route('**/v1/social/**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/services/' + id)) return route.fulfill({ json: { id, name: 'Filtered fixture service', fromCatalogProductVariantsProductId: [] } });
    if (!url.pathname.endsWith('/services')) return route.fulfill({ status: 200, json: [] });
    const searched = url.searchParams.get('q') === 'filtered';
    if (searched) {
      reset ||= url.searchParams.get('page') === '1';
      await pendingSearch;
    }
    return route.fulfill({ status: 200, json: { total: searched ? 1 : 51, data: [{ id, name: 'Filtered fixture service' }] } });
  });
  await page.route('**/v1/commerce/orders/me**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    const order = {
      id, order_number: 'SO-FIXTURE-SOCIAL', status: 'processing', currency_code: 'THB', total_minor: '555',
      fromCommerceOrderItemsOrderId: [{ id, product_name_snapshot: 'Fixture social service', variant_name_snapshot: 'Public option', line_total_minor: '555' }],
    };
    if (url.pathname.endsWith('/me')) {
      expect(url.searchParams.get('productType')).toBe('social_service');
      return route.fulfill({ status: 200, json: { data: [order], total: 1 } });
    }
    return route.fulfill({ status: 200, json: order });
  });
  await openSocial(page);
  await page.locator('.workspace-search input').fill('fixture');
  await page.locator('.workspace-search').getByRole('button', { name: 'ค้นหา', exact: true }).click();
  await page.locator('.catalog-pages button').last().click();
  await expect(page.locator('.catalog-pages span')).toHaveText('2');
  await page.getByLabel('ค้นหาบริการ').fill('filtered');
  await page.locator('.workspace-search').getByRole('button', { name: 'ค้นหา', exact: true }).click();
  const loading = page.locator('.workspace-selectors select').nth(1);
  try {
    await expect(loading).toBeDisabled();
  } finally {
    releaseSearch();
  }
  await expect.poll(() => reset).toBe(true);
  await expect(loading).toBeEnabled();
  await expect(page.locator('.catalog-pages')).toHaveCount(0);
  await page.getByRole('link', { name: 'ประวัติ', exact: true }).click();
  await expect(page.getByText(/Fixture social service · Public option/)).toBeVisible();
  await page.getByRole('link', { name: 'ติดตามคำสั่งซื้อ SO-FIXTURE-SOCIAL' }).click();
  await expect(page.getByText(/SO-FIXTURE-SOCIAL ·/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'กำลังตรวจสอบรายการ', exact: true })).toBeVisible();
});

test('V49 Social platform selection drives actual services and shows the selected package terms', async ({ page }, testInfo) => {
  const baseId = '30000000-0000-4000-8000-000000000013';
  const platformId = '30000000-0000-4000-8000-000000000014';
  const variantId = '30000000-0000-4000-8000-000000000015';
  const otherVariant = '30000000-0000-4000-8000-000000000016';
  const serviceName = 'FixtureSocialOffering'.repeat(8);
  const service = { id: baseId, name: serviceName, description: 'Published fixture package',
    fromCatalogProductVariantsProductId: [
      { id: variantId, name: 'Fixture reach package', estimated_delivery: '1–2 วัน', conditions: 'Fixture public conditions',
        fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '1800' }] },
      { id: otherVariant, name: 'Fixture alternative', estimated_delivery: '3 วัน', conditions: 'Alternative public conditions' },
    ],
  };
  await page.route('**/v1/catalog/variants/**/availability', route => route.fulfill({ json: { available: true, stock_available: null } }));
  const listingRequests: Array<{ platform: string | null; page: string | null }> = [];
  await page.route('**/v1/social/**', route => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    expect(request.method()).toBe('GET');
    if (pathname.endsWith('/platforms')) {
      return route.fulfill({ json: [{ id: platformId, code: 'tiktok', name: 'TikTok' }] });
    }
    if (pathname.endsWith('/categories')) return route.fulfill({ json: [] });
    if (pathname.endsWith('/services')) {
      listingRequests.push({ platform: searchParams.get('platform'), page: searchParams.get('page') });
      return route.fulfill({ json: { data: [service], total: searchParams.get('platform') ? 1 : 51 } });
    }
    if (pathname.endsWith(`/services/${baseId}`)) return route.fulfill({ json: service });
    expect(pathname).toMatch(/\/input-requirements$/u);
    return route.fulfill({ json: { fields: [{ field_key: 'target_url', label: 'ลิงก์เป้าหมาย', required: true }] } });
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await openSocial(page);
  const retry = page.getByRole('alert').getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  const result = page.locator('.workspace-selectors select').nth(1);
  await expect(result).toBeVisible();
  const platform = page.getByRole('button', { name: 'TikTok', exact: true });
  await expect(platform).toBeEnabled();
  await expect(platform).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect.poll(() => listingRequests.at(-1)).toEqual({ platform: null, page: '2' });
  await platform.press('Enter');
  await expect(platform).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => listingRequests.at(-1)).toEqual({ platform: platformId, page: '1' });
  await expect(result).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    await expect(result, label).toBeVisible();
    await expect(result.locator('option').filter({ hasText: serviceName }), label).toHaveCount(1);
    if (testInfo.project.name === 'chromium' && [390, 1440].includes(page.viewportSize()!.width)) {
      await page.screenshot({ path: testInfo.outputPath(`social-catalog-${label.split(' ').slice(-2).join('-')}.png`) });
    }
  });

  await page.getByRole('button', { name: 'ทั้งหมด', exact: true }).press('Enter');
  await expect(platform).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => listingRequests.at(-1)).toEqual({ platform: null, page: '1' });
  await result.selectOption(baseId);
  await expect(result).toHaveValue(baseId);
  await expect(page.getByText('1–2 วัน', { exact: true })).toBeVisible();
  await expect(page.getByText('Fixture public conditions')).toBeVisible();
  await page.locator('.workspace-variant select').selectOption(otherVariant);
  await expect(page.getByText('3 วัน', { exact: true })).toBeVisible();
  await expect(page.getByText('Alternative public conditions')).toBeVisible();
  await expect(page.getByText('Fixture public conditions')).toHaveCount(0);
  await expect(page.getByLabel('ลิงก์เป้าหมาย')).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    await expect(page.getByText('Alternative public conditions'), label).toBeVisible();
    if (testInfo.project.name === 'chromium' && [390, 1440].includes(page.viewportSize()!.width)) {
      await page.screenshot({ path: testInfo.outputPath(`social-detail-${label.split(' ').slice(-2).join('-')}.png`) });
    }
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/en/social');
  await expect(page.getByRole('heading', { name: 'Social services' })).toBeVisible();
  await expect(page.locator('.page-wrap')).toHaveAttribute('lang', 'en');
  const englishRetry = page.getByRole('alert').getByRole('button', { name: 'Try again' });
  if (await englishRetry.isVisible()) await englishRetry.click();
  await expect(page.getByRole('searchbox', { name: 'Search services' })).toBeVisible();
  await expect(page.locator('.workspace-title').getByRole('link', { name: 'History' })).toHaveAttribute('href', '/en/social/history');
  await result.selectOption(baseId);
  await expect(page.locator('.workspace-variant select')).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Quantity' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Validate and preview price' })).toBeEnabled();
  await expect(page.getByText('Fixture public conditions')).toBeVisible();
});
