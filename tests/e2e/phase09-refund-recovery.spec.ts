import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const refundId = '10000000-0000-4000-8000-000000000053';
const apiPath = '/v1/finance/refunds/me';
const detailPath = `/refunds/${refundId}`;

test('refund sign-in returns to the requested history or detail page', async ({ page }) => {
  await page.route('**/v1/finance/refunds/me**', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ status: 401, json: {} });
  });
  for (const path of ['/refunds', detailPath]) {
    await page.goto(path);
    const link = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
    const destination = new URL((await link.getAttribute('href'))!, page.url());
    expect(destination.origin).toBe(new URL(page.url()).origin);
    expect(destination.pathname).toBe('/auth/login');
    expect(destination.searchParams.get('returnTo')).toBe(path);
  }
});

test('refund details restore keyboard focus after failed and successful reads', async ({ page }) => {
  let attempts = 0;
  const reason = 'FixtureRefundReason'.repeat(8);
  const orderId = '20000000-0000-4000-8000-000000000053';
  await page.route(`**${apiPath}/${refundId}`, route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).pathname).toBe(`${apiPath}/${refundId}`);
    if (++attempts < 3) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { id: refundId, order_id: orderId, amount_minor: '1000', currency_code: 'THB',
      status: 'pending', reason, created_at: '2026-12-27T05:00:00.000Z', completed_at: null } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(detailPath);
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await retry.press('Enter');
  await expect.poll(() => attempts).toBe(2);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'รายละเอียดคำขอคืนเงิน' })).toBeFocused();
  await expect(page.getByText(reason, { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ติดตามคำสั่งซื้อที่เกี่ยวข้อง' })).toHaveAttribute('href', `/orders/status/${orderId}`);
  expect(attempts).toBe(3);
  await verifyPopulatedLayout(page);
});
