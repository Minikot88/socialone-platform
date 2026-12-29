import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const dashboardMetrics = {
  customers: 21,
  orders: [{ status: 'completed', count: 5 }],
  sales: [{ currency_code: 'THB', orders: 5, gross_minor: '9270000000001' }],
  providers: [{ status: 'active', count: 2 }],
  wallets: [{ currency_code: 'THB', count: 3, balance_minor: '1234567890123', available_minor: '1234567890000' }],
};

test('admin dashboard displays populated metrics at the required widths', async ({ page }) => {
  const reads: number[] = [];
  await page.route('**/v1/commerce/admin/dashboard?*', route => {
    expect(route.request().method()).toBe('GET');
    const status = reads.length === 0 ? 401 : reads.length === 1 ? 503 : 200;
    reads.push(status);
    return route.fulfill({ status, json: status === 200 ? dashboardMetrics : {} });
  });
  await page.goto('/admin/dashboard');
  const heading = page.getByRole('heading', { name: 'Dashboard', exact: true });
  const orders = page.getByRole('article').filter({
    has: page.getByRole('heading', { name: 'คำสั่งซื้อ', exact: true }),
  });
  const alert = page.getByRole('alert');
  await expect(heading).toBeVisible();
  await expect(alert).toContainText('เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล');
  await expect(orders.getByText('—', { exact: true }).first()).toBeVisible();

  await alert.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(alert).toContainText('โหลดข้อมูลไม่ได้');
  await expect(orders.getByText('5', { exact: true })).toHaveCount(0);
  await alert.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(orders.getByText('5', { exact: true })).toBeVisible();
  await expect(page.getByText('ดำเนินการสำเร็จ', { exact: true })).toBeVisible();
  await expect(page.getByText('2 รายการ', { exact: true })).toBeVisible();
  await expect(alert).toHaveCount(0);
  await expect(heading).toBeFocused();
  expect(reads).toEqual([401, 503, 200]);
  await verifyPopulatedLayout(page);
});

for (const destination of [
  { link: 'จัดการสินค้า', path: '/admin/catalog', api: '/v1/catalog/admin/products', cell: 'Fixture catalog product',
    payload: { data: [{ name: 'Fixture catalog product', product_type: 'game', status: 'draft' }], total: 1 } },
  { link: 'ดูทั้งหมด', path: '/admin/orders', api: '/v1/commerce/admin/orders', cell: 'SO-DASHBOARD-FIXTURE',
    payload: { data: [{ order_number: 'SO-DASHBOARD-FIXTURE', status: 'completed', total_minor: '5000' }], total: 1 } },
  { link: 'รายละเอียด', path: '/admin/providers', api: '/v1/admin/providers', cell: 'Fixture registry provider',
    payload: { providers: [{ code: 'rexzy', name: 'Fixture registry provider', status: 'active', trust_level: 'verified' }] } },
]) {
  test(`admin dashboard keyboard link opens the populated ${destination.path}`, async ({ page }) => {
    await page.route('**/v1/commerce/admin/dashboard?*', route => {
      expect(route.request().method()).toBe('GET');
      return route.fulfill({ json: dashboardMetrics });
    });
    const reads: string[] = [];
    await page.route(`**${destination.api}?*`, route => {
      const request = route.request();
      expect(request.method()).toBe('GET');
      reads.push(new URL(request.url()).pathname);
      return route.fulfill({ json: destination.payload });
    });
    await page.goto('/admin/dashboard');
    await expect(page.getByText('ดำเนินการสำเร็จ', { exact: true })).toBeVisible();
    const link = page.getByRole('main').getByRole('link', { name: destination.link, exact: true });
    await expect(link).toHaveAttribute('href', destination.path);
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${destination.path}$`));
    await expect(page.getByRole('cell', { name: destination.cell, exact: true })).toBeVisible();
    expect(reads).toEqual([destination.api]);
  });
}

test('provider registry displays the supported trust level without calling a live provider', async ({ page }) => {
  await page.route('**/v1/admin/providers?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({
      json: { providers: [{ code: 'rexzy', name: 'Fixture Provider', status: 'active', trust_level: 'verified' }] },
    });
  });
  await page.goto('/admin/providers');
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader', { name: 'ระดับความน่าเชื่อถือ' })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'verified', exact: true })).toBeVisible();
  await verifyPopulatedLayout(page);
});

test('audit action names remain readable in the mobile table', async ({ page }) => {
  const action = 'marketplace.listing_contact.deactivate';
  await page.route('**/v1/reports/admin/audit?*', route => route.fulfill({
    json: { data: [{ id: 'fixture-audit', action, actor_type: 'user', entity_schema: 'marketplace',
      entity_type: 'listing_contacts', outcome: 'denied', created_at: '2026-12-27T05:00:00Z' }],
    total: 1, page: 1, pageSize: 25 },
  }));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/audit');
  const cell = page.getByRole('cell', { name: action, exact: true });
  await expect(cell).toBeVisible();
  await expect(cell.getByText('การกระทำ', { exact: true })).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  expect(await page.getByRole('table').evaluate(table => {
    const frame = table.parentElement!;
    return frame.scrollWidth - frame.clientWidth;
  })).toBeLessThanOrEqual(1);
  await verifyPopulatedLayout(page);
});

test('Admin orders show readable customer IDs and preserve exact amounts in the allowed fixture', async ({ page, context, baseURL }) => {
  const id = '00000000-0000-4000-8000-000000000073';
  const customer = '20000000-0000-4000-8000-000000000073';
  const order = 'SO-20261226-0123456789-000000000073';
  const exactAmount = '9007199254740993';
  const privateEmail = 'private-order-fixture@example.test';
  const path = '/v1/commerce/admin/orders';
  let status = 401;
  const responses: number[] = [];
  await page.route(`**${path}**`, async route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(request.method()).toBe('GET');
    expect(url.pathname).toBe(path);
    expect(url.searchParams.get('page')).toBe('1');
    responses.push(status);
    if (status !== 200) return route.fulfill({ status, json: {} });
    return route.fulfill({ json: {
      data: [{ id, order_number: order, user_id: customer, total_minor: exactAmount, currency_code: 'THB', status: 'completed',
        created_at: '2026-12-26T08:00:00.000Z', relatedUserId: { email_normalized: privateEmail } }],
      total: 1, page: 1, pageSize: 25,
    } });
  });
  const openList = () => page.goto('/admin/orders');
  const table = page.getByRole('region', { name: 'จัดการคำสั่งซื้อ', exact: true }).getByRole('table');
  const row = table.getByRole('row').filter({ has: page.getByRole('link', { name: order, exact: true }) });
  const expectDeniedOrderList = async () => {
    await expect(table.getByRole('columnheader', { name: 'รหัสลูกค้า' })).toBeVisible();
    await expect(table.getByRole('row')).toHaveCount(1);
    await expect(row).toHaveCount(0);
    await expect(page.getByText(customer, { exact: true })).toHaveCount(0);
    await expect(page.getByText(exactAmount, { exact: true })).toHaveCount(0);
    await expect(page.getByText(privateEmail, { exact: true })).toHaveCount(0);
  };
  await openList();
  await expect(page.getByRole('alert')).toContainText('เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล');
  await expectDeniedOrderList();

  status = 403;
  await context.addCookies([{ name: 'session', value: 'fixture-order-support-only', url: baseURL!, httpOnly: true }]);
  await openList();
  await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expectDeniedOrderList();

  status = 200;
  await context.addCookies([{ name: 'session', value: 'fixture-order-operator', url: baseURL!, httpOnly: true }]);
  await openList();
  await expect(table.getByRole('columnheader', { name: 'รหัสลูกค้า' })).toBeVisible();
  await expect(row.getByRole('link', { name: order, exact: true })).toHaveAttribute('href', `/admin/orders/${id}`);
  await expect(row.getByRole('cell', { name: 'ดำเนินการสำเร็จ', exact: true })).toBeVisible();
  await expect(row.getByRole('cell', { name: exactAmount, exact: true })).toBeVisible();
  await expect(row.getByRole('cell', { name: 'THB', exact: true })).toBeVisible();
  const customerCell = row.getByRole('cell', { name: customer, exact: true });
  await expect(customerCell).toBeVisible();
  await expect(table).not.toContainText(privateEmail);
  await verifyPopulatedLayout(page, async label => {
    expect(await customerCell.evaluate(cell => cell.scrollWidth - cell.clientWidth), label).toBeLessThanOrEqual(1);
  });
  expect(responses).toEqual([401, 403, 200]);
});

test('admin order detail keeps long references readable and its item table keyboard-scrollable', async ({ page }) => {
  const id = '00000000-0000-4000-8000-000000000074';
  const orderNumber = 'SO-20261226-01234567-ABC';
  const stamp = '2026-12-26T08:00:00.000Z';
  const reason = 'FixtureReference'.repeat(12);
  const row = { id, order_number: orderNumber, status: 'completed', currency_code: 'THB', subtotal_minor: '9007199254740993', discount_minor: '0', total_minor: '9007199254740993', created_at: stamp };
  await page.route('**/v1/commerce/admin/orders**', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    if (new URL(request.url()).pathname.endsWith('/orders')) return route.fulfill({ json: { data: [row], total: 1, page: 1, pageSize: 25 } });
    return route.fulfill({ json: {
      ...row, user_id: id, completed_at: stamp,
      fromCommerceOrderItemsOrderId: [{ id, product_name_snapshot: 'FixtureProduct'.repeat(10), variant_name_snapshot: 'Fixture variant',
        quantity: '1', unit_price_minor: row.total_minor, line_total_minor: row.total_minor, currency_code: 'THB' }],
      fromCommerceOrderStatusHistoryOrderId: [{ old_status: 'processing', new_status: 'completed', reason, created_at: stamp }],
    } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/orders');
  await page.getByRole('link', { name: orderNumber, exact: true }).press('Enter');
  await expect(page.getByText(reason, { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  const items = page.getByRole('region', { name: 'รายการสินค้า', exact: true });
  await items.press('ArrowRight');
  await expect(items).toBeFocused();
  await expect.poll(() => items.evaluate(region => region.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'กลับรายการ', exact: true }).press('Enter');
  await expect(page.getByRole('link', { name: orderNumber, exact: true })).toBeVisible();
});

test('admin order detail restores keyboard focus after transient failures', async ({ page }) => {
  const id = '00000000-0000-4000-8000-000000000074';
  const orderNumber = 'SO-RECOVERY-FIXTURE-74';
  const stamp = '2026-12-27T05:00:00Z';
  const row = { id, order_number: orderNumber, status: 'completed', currency_code: 'THB',
    subtotal_minor: '5000', discount_minor: '0', total_minor: '5000', created_at: stamp };
  let attempts = 0;
  await page.route('**/v1/commerce/admin/orders**', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    if (new URL(request.url()).pathname.endsWith('/orders')) {
      return route.fulfill({ json: { data: [row], total: 1, page: 1, pageSize: 25 } });
    }
    expect(new URL(request.url()).pathname).toBe(`/v1/commerce/admin/orders/${id}`);
    attempts += 1;
    if (attempts <= 2) return route.fulfill({ status: 503, json: { message: 'Fixture unavailable' } });
    return route.fulfill({ json: { ...row, user_id: id, completed_at: stamp,
      fromCommerceOrderItemsOrderId: [], fromCommerceOrderStatusHistoryOrderId: [],
    } });
  });
  await page.goto('/admin/orders');
  await page.getByRole('link', { name: orderNumber, exact: true }).press('Enter');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await retry.press('Enter');
  await expect.poll(() => attempts).toBe(2);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: orderNumber })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'รายละเอียดคำสั่งซื้อ' })).toBeFocused();
  expect(attempts).toBe(3);
});

test('media inventory makes long alt text readable at narrow widths and names the table region', async ({ page }) => {
  const text = 'FixtureAltText'.repeat(11);
  await page.route('**/v1/admin/media-assets?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [{ id: '00000000-0000-4000-8000-000000000095', mime_type: 'image/webp',
      byte_size: '2048', visibility: 'public', scan_status: 'clean', rights_status: 'approved', alt_text: text, created_at: '2026-12-27T05:00:00Z' }],
    total: 1, page: 1, pageSize: 25 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/media');
  const region = page.getByRole('region', { name: 'คลังภาพและสื่อ', exact: true });
  const cell = region.getByRole('cell', { name: text, exact: true });
  await expect(cell).toBeVisible();
  await expect(cell.getByText('Alt text', { exact: true })).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'โหลดใหม่' }).focus();
  await page.keyboard.press('Tab');
  await expect(region).toBeFocused();
  await verifyPopulatedLayout(page);
});

test('system health retries a failed singleton readiness read by keyboard', async ({ page }) => {
  const reads: string[] = [];
  const timestamp = '2026-12-27T05:00:00.000Z';
  await page.route('**/v1/health/database**', route => {
    const request = route.request();
    const url = new URL(request.url());
    reads.push(`${request.method()} ${url.pathname}${url.search}`);
    if (reads.length === 1) return route.fulfill({ status: 503, json: { message: 'Fixture database unavailable' } });
    return route.fulfill({ json: { status: 'ok', service: 'socialone-api', timestamp } });
  });
  await page.goto('/admin/health');
  await expect(page.getByRole('alert')).toContainText('โหลดข้อมูลไม่ได้');
  await expect(page.getByText('socialone-api', { exact: true })).toHaveCount(0);
  const reload = page.getByRole('button', { name: 'โหลดใหม่' });
  await reload.press('Enter');
  await expect(reload).toBeFocused();
  await expect(page.getByText('socialone-api', { exact: true })).toBeVisible();
  await expect(page.getByText(timestamp, { exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'แบ่งหน้า' })).toHaveCount(0);
  expect(reads).toEqual(['GET /v1/health/database', 'GET /v1/health/database']);
  await verifyPopulatedLayout(page);
});

test('product feed keeps authorized affiliate destinations readable and keyboard reachable', async ({ page }) => {
  const destination = 'https://affiliate.example.test/' + 'fixture-destination-'.repeat(7);
  let reads = 0;
  await page.route('**/v1/digital/admin/affiliate-offers?*', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    expect(new URL(request.url()).searchParams.get('page')).toBe('1');
    reads += 1;
    if (reads !== 2) return route.fulfill({ status: 403, json: {} });
    return route.fulfill({ json: { data: [{ id: 'fixture-feed', status: 'draft', destination_url: destination,
      program_name: 'Fixture program', product_name: 'Fixture product', commission_rate: '2.5000',
      valid_from: '2026-12-27T05:00:00Z', valid_until: null }], page: 1, pageSize: 25, total: 1 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/product-feed');
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  const region = page.getByRole('region', { name: 'Product Feed และลิงก์', exact: true });
  await expect(region.getByRole('columnheader', { name: 'ปลายทาง' })).toBeVisible();
  await expect(region.getByRole('row')).toHaveCount(1);
  await expect(page.getByText(destination, { exact: true })).toHaveCount(0);
  const reload = page.getByRole('button', { name: 'โหลดใหม่' });
  await reload.press('Enter');
  const cell = region.getByRole('cell', { name: destination, exact: true });
  await expect(cell).toBeVisible();
  expect(await cell.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await reload.focus();
  await page.keyboard.press('Tab');
  await expect(region).toBeFocused();
  expect(reads).toBe(2);
  await verifyPopulatedLayout(page);
  await reload.press('Enter');
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(cell).toHaveCount(0);
  await expect(region.getByRole('row')).toHaveCount(1);
  expect(reads).toBe(3);
});

test('system settings render the complete readable list without asking the unpaged API for a page', async ({ page }) => {
  const value = 'FixtureSetting'.repeat(15);
  const reads: string[] = [];
  await page.route('**/v1/system/settings**', route => {
    const url = new URL(route.request().url());
    reads.push(`${route.request().method()} ${url.pathname}${url.search}`);
    if (url.pathname === '/v1/system/settings/write-access') {
      return route.fulfill({ json: { canUpdate: false, editableKeys: [] } });
    }
    return route.fulfill({ json: Array.from({ length: 26 }, (_, index) => ({ id: `setting-${index}`, key: `fixture_setting_${index}`,
      value: index === 25 ? value : 'Fixture', value_type: 'string', description: 'Fixture display setting', updated_at: '2026-12-27T05:00:00Z' })) });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/settings');
  await expect(page.getByRole('term')).toHaveCount(26);
  await expect(page.getByRole('term').getByText('fixture_setting_25', { exact: true })).toBeVisible();
  const definition = page.getByRole('definition').filter({ hasText: value });
  await expect(definition).toHaveText(value);
  expect(await definition.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await expect(page.getByRole('region', { name: 'แก้ไขการตั้งค่าระบบ' })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'แบ่งหน้า' })).toHaveCount(0);
  await expect.poll(() => reads).toEqual(['GET /v1/system/settings', 'GET /v1/system/settings/write-access']);
  await verifyPopulatedLayout(page);
});

test('admin report search sends the existing date range and resets the page', async ({ page }) => {
  const requests: URLSearchParams[] = [];
  await page.route('**/v1/reports/admin/orders?*', route => {
    const params = new URL(route.request().url()).searchParams;
    requests.push(params);
    const q = params.get('q');
    const pageNumber = Number(params.get('page'));
    const rows = Array.from({ length: pageNumber === 1 && !q ? 25 : 1 }, (_, index) => ({
      order_number: q ? 'Fixture & match' : `Fixture order ${pageNumber}-${index + 1}`,
      status: 'completed', total_minor: '12345678901', created_at: '2026-12-27T05:00:00Z',
    }));
    return route.fulfill({ json: { data: rows, total: q ? 1 : 26, page: pageNumber, pageSize: 25 } });
  });
  await page.goto('/admin/reports');
  await expect(page.getByRole('cell', { name: 'Fixture order 1-1', exact: true })).toBeVisible();
  await verifyPopulatedLayout(page);
  const pager = page.getByRole('navigation', { name: 'แบ่งหน้า' });
  await pager.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect(page.getByRole('cell', { name: 'Fixture order 2-1', exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: 'ค้นหา', exact: true }).fill('Fixture & match');
  await expect(page.getByRole('cell', { name: 'Fixture & match', exact: true })).toBeVisible();
  await expect(pager).toContainText('หน้า 1');
  const submittedQueries = requests.filter(params => params.get('q') === 'Fixture & match');
  expect(submittedQueries).toHaveLength(1);
  const [submitted] = submittedQueries;
  expect(submitted?.get('page')).toBe('1');
  expect(submitted?.get('from')).toBe(requests[0]?.get('from'));
  expect(submitted?.get('to')).toBe(requests[0]?.get('to'));
});

for (const [pageName, productType, canonicalId] of [
  ['memberships', 'membership', 85],
  ['mobile', 'mobile', 109],
  ['prepaid', 'prepaid', 110],
] as const) {
  test(`digital admin #${canonicalId} shows creation time and searches the scoped catalog`, async ({ page }) => {
    const created = '2026-12-27T05:00:00.000Z';
    const initial = `Fixture ${productType}`;
    const query = 'Fixture & match';
    const requests: string[] = [];
    await page.route(`**/v1/digital/admin/${productType}/products?*`, route => {
      const request = route.request();
      expect(request.method()).toBe('GET');
      const params = new URL(request.url()).searchParams;
      const name = params.get('q') ?? initial;
      if (name === query) {
        expect(params.get('page')).toBe('1');
        requests.push(name);
      }
      return route.fulfill({ json: {
        data: [{ name, created_at: created, status: 'draft' }], page: 1, pageSize: 25, total: 1,
      } });
    });
    await page.goto(`/admin/${pageName}`);
    await expect(page.locator(`[data-v49-screen-id="${canonicalId}"]`)).toBeVisible();
    await expect(page.getByRole('cell', { name: initial, exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: created, exact: true })).toBeVisible();
    await verifyPopulatedLayout(page);
    await page.getByRole('searchbox', { name: 'ค้นหา', exact: true }).fill(query);
    await expect(page.getByRole('cell', { name: query, exact: true })).toBeVisible();
    expect(requests).toEqual([query]);
  });
}
