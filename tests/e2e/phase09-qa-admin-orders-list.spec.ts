import { expect, test } from './phase09-browser-audit';

const orderId = '10000000-0000-4000-8000-000000000073';
const order = {
  id: orderId, order_number: 'FIXTURE-ORDER-73', user_id: 'fixture-user',
  status: 'awaiting_payment', currency_code: 'THB', total_minor: '9007199254740993',
  created_at: '2026-12-28T00:00:00Z',
};

test('Admin #73 retries denied reads and resets pagination atomically for search and status', async ({ page }) => {
  const reads: Array<{ page: string | null; size: string | null; q: string | null; status: string | null }> = [];
  await page.route('**/v1/**', route => {
    const request = route.request();
    const { pathname, searchParams: q } = new URL(request.url());
    expect(request.method()).toBe('GET');
    if (pathname !== '/v1/commerce/admin/orders') return route.fulfill({ status: 401, json: {} });
    reads.push({ page: q.get('page'), size: q.get('pageSize'), q: q.get('q'), status: q.get('status') });
    if (reads.length === 1) return route.fulfill({ status: 403, json: {} });
    const filtered = q.has('q') || q.has('status');
    const data = filtered ? [order] : Array.from({ length: 25 }, (_, index) => ({
      ...order, id: index === 0 ? orderId : `fixture-order-${index}`,
      order_number: index === 0 ? order.order_number : `FIXTURE-${index}`,
    }));
    return route.fulfill({ json: { data, total: filtered ? 1 : 26, page: Number(q.get('page')), pageSize: 25 } });
  });
  await page.goto('/admin/orders');
  const screen = page.locator('[data-v49-screen-id="73"]');
  await expect(screen.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(screen.getByRole('table')).toHaveCount(0);
  await screen.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(screen.getByRole('cell', { name: 'THB', exact: true }).first()).toBeVisible();
  await expect(screen.getByRole('cell', { name: '9007199254740993', exact: true }).first()).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'รอการชำระเงิน', exact: true }).first()).toBeVisible();
  await screen.getByRole('button', { name: 'ถัดไป' }).click();
  await expect.poll(() => reads.at(-1)?.page).toBe('2');
  await screen.getByRole('searchbox', { name: 'ค้นหา' }).fill('FIXTURE-ORDER-73');
  await expect.poll(() => reads.at(-1)).toEqual({ page: '1', size: '25', q: 'FIXTURE-ORDER-73', status: null });
  await screen.getByRole('combobox', { name: 'สถานะคำสั่งซื้อ' }).selectOption('awaiting_payment');
  await expect.poll(() => reads.at(-1)).toEqual({ page: '1', size: '25', q: 'FIXTURE-ORDER-73', status: 'awaiting_payment' });
  expect(reads.filter(read => read.q || read.status).every(read => read.page === '1' && read.size === '25')).toBe(true);
  await expect(screen.getByRole('button', { name: 'ถัดไป' })).toBeDisabled();
});

test('Admin #73 navigates to detail without granting mutation permission', async ({ page }) => {
  const requests: string[] = [];
  await page.route('**/v1/**', route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    expect(request.method()).toBe('GET');
    requests.push(pathname);
    if (pathname === '/v1/commerce/admin/orders') {
      return route.fulfill({ json: { data: [order], total: 1, page: 1, pageSize: 25 } });
    }
    if (pathname === `/v1/commerce/admin/orders/${orderId}`) return route.fulfill({ status: 403, json: {} });
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/admin/orders');
  const link = page.locator('[data-v49-screen-id="73"]').getByRole('link', { name: order.order_number });
  await expect(link).toHaveAttribute('href', `/admin/orders/${orderId}`);
  await link.press('Enter');
  const detail = page.locator('[data-v49-screen-id="74"]');
  await expect(detail.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(detail.getByRole('button', { name: 'ยกเลิกคำสั่งซื้อ' })).toHaveCount(0);
  await detail.getByRole('link', { name: 'กลับรายการ' }).press('Enter');
  await expect(link).toBeVisible();
  expect(requests).toContain(`/v1/commerce/admin/orders/${orderId}`);
});
