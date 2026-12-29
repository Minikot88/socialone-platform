import { expect, test } from './phase09-browser-audit';
test.use({ locale: 'th-TH' });
const api = '/v1/commerce/admin/orders';

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.addCookies([{ name: 'session', value: 'F'.repeat(43), url: origin, httpOnly: true }]);
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});

test('order status filter resets pagination, combines search and retries the exact read', async ({ page }) => {
  const requests: Array<{ status: string; q: string; pageNo: number }> = [];
  let searchFailures = 0;
  await page.route(`**${api}?**`, route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const { searchParams } = new URL(request.url());
    const q = searchParams.get('q') ?? '';
    const status = searchParams.get('status') ?? '';
    const pageNo = Number(searchParams.get('page'));
    expect(searchParams.get('pageSize')).toBe('25');
    requests.push({ status, q, pageNo });
    if (q && searchFailures++ === 0) return route.fulfill({ status: 503, json: {} });
    const stem = `Fixture:${status || 'all'}:${pageNo}${q ? ':' + q : ''}`;
    const data = Array.from({ length: q ? 1 : 25 }, (_item, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      user_id: 'synthetic-customer', order_number: stem + '#' + index, total_minor: '9007199254740993',
      status: status || 'processing', created_at: '2026-12-27T04:00:00.000Z',
    }));
    return route.fulfill({ json: { data, total: q ? 1 : 50, page: pageNo, pageSize: 25 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/orders');
  const filter = page.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' });
  const next = page.getByRole('button', { name: 'ถัดไป' });
  const search = page.getByRole('searchbox', { name: 'ค้นหา', exact: true });
  await expect(page.getByRole('link', { name: 'Fixture:all:1#0' })).toBeVisible();
  await expect(next).toBeEnabled();
  await next.press('Enter');
  await expect(page.getByRole('link', { name: 'Fixture:all:2#0' })).toBeVisible();
  await expect(filter).toBeEnabled();
  await filter.selectOption('completed');
  await expect(page.getByRole('link', { name: 'Fixture:completed:1#0' })).toBeVisible();
  await expect(next).toBeEnabled();
  await next.press('Enter');
  await expect(page.getByRole('link', { name: 'Fixture:completed:2#0' })).toBeVisible();
  await search.fill('  SO+74  ');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  await expect(page.getByRole('link', { name: 'Fixture:completed:1:SO+74#0' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'จัดการคำสั่งซื้อ' })).toBeFocused();
  await filter.selectOption('');
  await expect(page.getByRole('link', { name: 'Fixture:all:1:SO+74#0' })).toBeVisible();
  expect(requests).toEqual([
    { status: '', q: '', pageNo: 1 },
    { status: '', q: '', pageNo: 2 },
    { status: 'completed', q: '', pageNo: 1 },
    { status: 'completed', q: '', pageNo: 2 },
    { status: 'completed', q: 'SO+74', pageNo: 1 },
    { status: 'completed', q: 'SO+74', pageNo: 1 },
    { status: '', q: 'SO+74', pageNo: 1 },
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('the order-specific status filter is absent in the shared Providers context', async ({ page }) => {
  await page.route('**/v1/admin/providers**', route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).searchParams.has('status')).toBe(false);
    return route.fulfill({ json: { providers: [{ code: 'fixture', name: 'Scoped Provider', status: 'active', trust_level: 'verified' }] } });
  });
  await page.goto('/admin/providers');
  await expect(page.getByText('Scoped Provider')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' })).toHaveCount(0);
});
