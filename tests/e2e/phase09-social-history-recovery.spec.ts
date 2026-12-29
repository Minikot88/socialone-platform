import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('Social history keeps the previous page and keyboard focus after a later page read fails', async ({ page }) => {
  const firstId = '10000000-0000-4000-8000-000000000017';
  const nextId = '10000000-0000-4000-8000-000000000018';
  let allowSecondPage = false;
  let secondPageReads = 0;
  await page.route('**/v1/commerce/orders/me?*', async (route) => {
    const { searchParams } = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    expect(searchParams.get('pageSize')).toBe('25');
    expect(searchParams.get('productType')).toBe('social_service');
    const requestedPage = searchParams.get('page');
    expect(['1', '2']).toContain(requestedPage);
    const secondPage = requestedPage === '2';
    if (secondPage) {
      secondPageReads++;
      if (!allowSecondPage) return route.fulfill({ status: 503, json: {} });
    }
    const id = secondPage ? nextId : firstId;
    return route.fulfill({ json: { total: 26, data: [{
      id, order_number: secondPage ? 'SOCIAL-FIXTURE-18' : 'SOCIAL-FIXTURE-17', status: 'completed', currency_code: 'THB',
      fromCommerceOrderItemsOrderId: [{ id, product_name_snapshot: 'Fixture social service with a long name', variant_name_snapshot: 'Standard', line_total_minor: '7200' }],
    }] } });
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/social/history');
  const heading = page.getByRole('heading', { name: 'ประวัติรายการบริการโซเชียล' });
  const firstOrder = page.getByRole('link', { name: 'ติดตามคำสั่งซื้อ SOCIAL-FIXTURE-17' });
  const pager = page.getByRole('navigation', { name: 'หน้าประวัติบริการโซเชียล' });
  const next = pager.getByRole('button', { name: 'ถัดไป' });
  const previous = pager.getByRole('button', { name: 'ก่อนหน้า' });
  const failure = page.getByRole('alert').filter({ hasText: 'อ่านประวัติไม่สำเร็จ' });
  await expect(firstOrder).toHaveAttribute('href', `/orders/status/${firstId}`);
  await verifyPopulatedLayout(page);

  await next.press('Enter');
  await expect(failure).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(firstOrder).toHaveCount(0);
  await expect(previous).toBeEnabled();
  await expect(next).toBeDisabled();
  await previous.press('Enter');
  await expect(firstOrder).toBeVisible();
  await expect(heading).toBeFocused();

  await next.press('Enter');
  await expect(failure).toBeVisible();
  allowSecondPage = true;
  await failure.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(pager.getByText('หน้า 2 / 2')).toBeVisible();
  await expect(page.getByRole('link', { name: 'ติดตามคำสั่งซื้อ SOCIAL-FIXTURE-18' })).toHaveAttribute('href', `/orders/status/${nextId}`);
  await expect(heading).toBeFocused();
  expect(secondPageReads).toBe(3);
});

test('V49 Social history searches owned order numbers from page one and can return to published services', async ({ page, context, baseURL }) => {
  const firstId = '10000000-0000-4000-8000-000000000017';
  const reads: Array<{ page: string | null; q: string | null }> = [];
  const owner = 'social-history-fixture-'.padEnd(43, 'x');
  await context.addCookies([{ name: 'session', value: owner, url: baseURL!, httpOnly: true }]);
  await page.route('**/v1/commerce/orders/me?*', async route => {
    const { searchParams } = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    expect(searchParams.get('productType')).toBe('social_service');
    if (!(await context.cookies(baseURL)).some(cookie => cookie.name === 'session' && cookie.value === owner)) {
      return route.fulfill({ status: 401, json: {} });
    }
    const page = searchParams.get('page');
    const q = searchParams.get('q');
    reads.push({ page, q });
    if (q) return route.fulfill({ json: { data: [], total: 0 } });
    return route.fulfill({ json: { data: [
      { id: firstId, order_number: `SOCIAL-${page}`, status: 'completed', currency_code: 'THB' },
    ], total: 26 } });
  });
  await page.goto('/social/history');
  await expect(page.getByRole('heading', { name: 'SOCIAL-1' })).toBeVisible();
  const next = page.getByRole('button', { name: 'ถัดไป' });
  await expect(next).toBeEnabled();
  await next.press('Enter');
  await expect(page.getByRole('heading', { name: 'SOCIAL-2' })).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'ค้นหาเลขคำสั่งซื้อ' });
  await search.fill('SO-NOT-FOUND');
  await search.press('Enter');
  await expect(page.getByText('ไม่พบรายการที่ตรงกับเลขคำสั่งซื้อ')).toBeVisible();
  expect(reads.at(-1)).toEqual({ page: '1', q: 'SO-NOT-FOUND' });
  await expect(page.getByRole('link', { name: 'เลือกบริการ', exact: true })).toHaveAttribute('href', '/social');

  await page.goto('/en/social/history');
  await expect(page.getByRole('heading', { name: 'Social service history', exact: true })).toBeVisible();
  await expect(page.locator('.page-wrap')).toHaveAttribute('lang', 'en');
  const englishSearch = page.getByRole('searchbox', { name: 'Search by order number' });
  await expect(englishSearch).toBeEnabled();
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Track order SOCIAL-1' })).toHaveAttribute('href', `/en/orders/status/${firstId}`);
  await context.clearCookies({ name: 'session' });
  await page.reload();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Sign in to view your history.');
  const login = new URL((await alert.getByRole('link', { name: 'Sign in', exact: true }).getAttribute('href'))!, baseURL);
  expect(login.pathname).toBe('/en/auth/login');
  expect(login.searchParams.get('returnTo')).toBe('/en/social/history');
  await expect(englishSearch).toHaveCount(0);

  await page.goto('/social/history');
  await expect(page.getByRole('alert')).toContainText('เข้าสู่ระบบ');
  await expect(search).toHaveCount(0);
});

test('Social history can repeat the same order-number search after a failed read and hides rows when access changes', async ({ page, context, baseURL }) => {
  const owner = 'social-history-resubmit-'.padEnd(43, 'y');
  const orderId = '10000000-0000-4000-8000-000000000017';
  const orderNumber = 'SOCIAL-RETRY-17';
  const reads: string[] = [];
  let phase: 'initial' | 'unavailable' | 'restored' | 'denied' = 'initial';
  await context.addCookies([{ name: 'session', value: owner, url: baseURL!, httpOnly: true }]);
  await page.route('**/v1/commerce/orders/me?*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(url.origin).toBe(baseURL);
    expect(request.method()).toBe('GET');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('productType')).toBe('social_service');
    const query = url.searchParams.get('q') ?? '';
    reads.push(query);
    if (!(await context.cookies(baseURL)).some(cookie => cookie.name === 'session' && cookie.value === owner)) {
      return route.fulfill({ status: 401, json: {} });
    }
    if (phase === 'unavailable' && query === orderNumber) return route.fulfill({ status: 503, json: {} });
    if (phase === 'denied') return route.fulfill({ status: 403, json: { message: 'fixture-private-denied-detail' } });
    return route.fulfill({ json: { total: 1, data: [{
      id: orderId, order_number: orderNumber, status: 'completed', currency_code: 'USD',
      fromCommerceOrderItemsOrderId: [{ id: orderId, product_name_snapshot: 'Fixture social service',
        variant_name_snapshot: 'Standard', line_total_minor: '7200' }],
    }] } });
  });

  await page.goto('/en/social/history');
  const heading = page.getByRole('heading', { name: 'Social service history' });
  const tracking = page.getByRole('link', { name: 'Track order ' + orderNumber });
  const search = page.getByRole('searchbox', { name: 'Search by order number' });
  await expect(tracking).toHaveAttribute('href', '/en/orders/status/' + orderId);
  phase = 'unavailable';
  await search.fill(orderNumber);
  await search.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Could not load history.');
  await expect(search).toHaveValue(orderNumber);
  await expect(tracking).toHaveCount(0);
  phase = 'restored';
  await search.press('Enter');
  await expect(tracking).toBeVisible();
  await expect(heading).toBeFocused();
  const amount = page.getByText(/Fixture social service/u);
  await expect(amount).toContainText(/(?:\$72\.00|7200 USD \(minor units\))/u);

  phase = 'denied';
  await search.fill('ANOTHER-ORDER');
  await search.press('Enter');
  await expect(page.getByRole('alert')).toContainText('You cannot view this service history.');
  await expect(tracking).toHaveCount(0);
  await expect(search).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('fixture-private-denied-detail');
  expect(reads).toEqual(['', orderNumber, orderNumber, 'ANOTHER-ORDER']);
});
