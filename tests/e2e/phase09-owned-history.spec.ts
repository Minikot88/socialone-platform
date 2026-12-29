import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const orderStatusCases = [
  { screen: 10, status: 'processing', label: 'กำลังดำเนินการ' },
  { screen: 11, status: 'completed', label: 'ดำเนินการสำเร็จ' },
  { screen: 12, status: 'failed', label: 'รายการไม่สำเร็จ' },
] as const;

for (const scenario of orderStatusCases) {
  test(`V49 order status #${scenario.screen} shows owned history and hides a foreign fixture`, async ({ page, context, baseURL }) => {
    const id = `10000000-0000-4000-8000-${String(scenario.screen).padStart(12, '0')}`;
    const number = `SO-STATUS-FIXTURE-${scenario.screen}-${'0123456789'.repeat(6)}`;
    const path = `/orders/status/${id}`;
    const date = '2026-12-27T06:00:00.000Z';
    const origin = new URL(baseURL!).origin;
    let reads = 0;

    await context.addCookies([{ name: 'session', value: 'fixture-order-owner', url: origin, httpOnly: true }]);
    await page.route(`**/v1/commerce/orders/me/${id}`, async route => {
      const request = route.request();
      expect(request.method()).toBe('GET');
      const actor = (await context.cookies(origin)).find(cookie => cookie.name === 'session')?.value;
      if (actor !== 'fixture-order-owner') return route.fulfill({ status: 404, json: {} });
      if (++reads === 1 && scenario.status === 'processing') return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ json: {
        id, order_number: number, status: scenario.status, currency_code: 'THB', total_minor: '5500', created_at: date,
        fromCommerceOrderStatusHistoryOrderId: [{ new_status: scenario.status, created_at: date }],
      } });
    });

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path);
    if (scenario.status === 'processing') {
      await expect(page.getByRole('alert')).toContainText('โหลดสถานะไม่สำเร็จ');
      await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
    }
    const reference = page.getByText(number + ' · สถานะปัจจุบัน', { exact: true });
    const history = page.getByRole('list', { name: 'ลำดับสถานะคำสั่งซื้อ' });
    const detail = page.getByRole('link', { name: 'รายละเอียดคำสั่งซื้อ' });
    await expect(history.getByRole('listitem')).toContainText(scenario.label);
    await expect(reference).toBeVisible();
    await expect(detail).toHaveAttribute('href', `/orders/${id}`);
    await expect(page.getByRole('link', { name: 'ขอความช่วยเหลือ' })).toHaveAttribute('href', '/support/new');
    await verifyPopulatedLayout(page, async label => {
      await expect(reference).toBeVisible();
      expect(await reference.evaluate(element => element.scrollWidth - element.clientWidth), label).toBeLessThanOrEqual(1);
    });

    await context.addCookies([{ name: 'session', value: 'fixture-different-owner', url: origin, httpOnly: true }]);
    await page.reload();
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('ไม่พบคำสั่งซื้อ');
    await expect(page.locator('main')).not.toContainText(number);
    await expect(history).toHaveCount(0);
    await expect(detail).toHaveCount(0);
    await expect(alert.getByRole('link', { name: 'ขอความช่วยเหลือ' })).toHaveAttribute('href', '/support/new');
  });
}

test('owner can search orders and follow refund history after a failed page read', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000021';
  const refundId = '10000000-0000-4000-8000-000000000022';
  const now = '2026-12-25T12:00:00Z';
  const order = {
    id, order_number: 'SO-FIXTURE-21', status: 'completed', currency_code: 'THB', total_minor: '7200', created_at: now,
    fromCommerceOrderItemsOrderId: [{ id, product_name_snapshot: 'Fixture order product', variant_name_snapshot: 'Standard', quantity: '1', line_total_minor: '7200' }],
    fromCommerceOrderStatusHistoryOrderId: [{ new_status: 'processing', created_at: now }, { new_status: 'completed', created_at: now }],
  };
  const refund = { id: refundId, order_id: id, currency_code: 'THB', amount_minor: '1700', status: 'requested', reason: 'คืนเครดิตทดสอบ', completed_at: null, created_at: now };
  let searchReads = 0;
  let secondPageReads = 0;
  await page.route('**/v1/commerce/orders/**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/me')) {
      const query = url.searchParams.get('q');
      if (query) {
        expect(query).toBe('SO-FIXTURE');
        searchReads++;
        expect(url.searchParams.get('page')).toBe('1');
      }
      return route.fulfill({ status: 200, json: { data: [order], total: query ? 1 : 21 } });
    }
    return route.fulfill({ status: url.pathname.endsWith(id) ? 200 : 404, json: url.pathname.endsWith(id) ? order : {} });
  });
  await page.route('**/v1/finance/refunds/**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/me')) {
      if (url.searchParams.get('page') === '2' && ++secondPageReads === 1) return route.fulfill({ status: 503, json: {} });
      return route.fulfill({ status: 200, json: { data: [refund], total: 26 } });
    }
    return route.fulfill({ status: 200, json: refund });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/orders');
  await page.getByRole('navigation', { name: 'หน้าประวัติคำสั่งซื้อ' }).getByRole('button', { name: 'ถัดไป' }).click();
  await expect(page.getByText('หน้า 2 / 2')).toBeVisible();
  const search = page.getByLabel('ค้นหาเลขคำสั่งซื้อ');
  await search.fill('SO-FIXTURE');
  await search.press('Enter');
  await expect.poll(() => searchReads).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'ติดตามคำสั่งซื้อ SO-FIXTURE-21' }).click();
  await expect(page.getByRole('list', { name: 'ลำดับสถานะคำสั่งซื้อ' })).toContainText('ดำเนินการสำเร็จ');
  await page.getByRole('link', { name: 'รายละเอียดคำสั่งซื้อ' }).click();
  await expect(page.getByText('Fixture order product · Standard × 1')).toBeVisible();
  await verifyPopulatedLayout(page);
  await page.goto('/orders/status/different-owner');
  await expect(page.getByRole('alert')).toContainText('ไม่พบคำสั่งซื้อ');
  await page.goto('/refunds');
  await page.getByRole('navigation', { name: 'หน้าประวัติการคืนเงิน' }).getByRole('button', { name: 'ถัดไป' }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดประวัติไม่สำเร็จ');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(page.getByText('หน้า 2 / 2')).toBeVisible();
  await page.getByRole('link', { name: `ดูรายละเอียดการคืนเงิน ${refundId}` }).click();
  await expect(page.getByText('ยังไม่เสร็จ')).toBeVisible();
  await verifyPopulatedLayout(page);
  await page.getByRole('link', { name: 'ติดตามคำสั่งซื้อที่เกี่ยวข้อง' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'สถานะสำเร็จ' })).toBeVisible();
  await expect(page.getByText('SO-FIXTURE-21 · สถานะปัจจุบัน', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
