import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const dashboardPath = '/v1/commerce/admin/dashboard';
const projection = {
  customers: 12,
  orders: [{ status: 'completed', count: 9 }],
  sales: [
    { currency_code: 'THB', orders: 5, gross_minor: '9007199254740993001', fixture_private_field: 'fixture-hidden' },
    { currency_code: 'USD', orders: 4, gross_minor: '1600' },
  ],
  wallets: [{ currency_code: 'THB', count: 3, balance_minor: '9007199254740993101', available_minor: '9007199254740993001' }],
  payments: [{ status: 'succeeded', count: 9 }],
  refunds: [{ status: 'completed', count: 1 }],
};

async function openFinancialOverview(page: Page, statuses: number[]) {
  const reads: string[] = [];
  await page.route('**/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname !== dashboardPath) return route.fulfill({ status: 401, json: {} });
    expect(request.method()).toBe('GET');
    reads.push(url.pathname);
    const status = statuses[Math.min(reads.length - 1, statuses.length - 1)];
    return route.fulfill({ status, json: status === 200 ? projection : {} });
  });
  await page.goto('/admin/financial-overview');
  const screen = page.locator('[data-v49-screen-id="89"]');
  await expect(screen.getByRole('heading', { name: 'ภาพรวมการเงินและ Wallet' })).toBeVisible();
  return { screen, reads };
}

test('financial overview includes the order count and exact totals for each sales currency', async ({ page }) => {
  const { screen, reads } = await openFinancialOverview(page, [200]);
  const sales = screen.locator('section').filter({ has: page.getByRole('heading', { name: 'ยอดขายแยกสกุลเงิน', exact: true }) }).last();
  const thb = sales.locator('.overview-line').filter({ hasText: 'THB · 5 คำสั่งซื้อ' });
  const usd = sales.locator('.overview-line').filter({ hasText: 'USD · 4 คำสั่งซื้อ' });
  await expect(thb).toContainText('90,071,992,547,409,930.01');
  await expect(usd).toContainText('16.00');
  const wallet = screen.getByRole('heading', { name: 'ยอด Wallet', exact: true }).locator('..');
  await expect(wallet).toContainText('THB · 3 Wallet');
  await expect(wallet).toContainText('90,071,992,547,409,931.01');
  await expect(wallet).toContainText('90,071,992,547,409,930.01');
  await expect(screen.getByText('fixture-hidden')).toHaveCount(0);
  const navigation = page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true });
  const finance = navigation.getByRole('button', { name: 'การเงินและสิทธิพิเศษ' });
  if (await finance.getAttribute('aria-expanded') !== 'true') await finance.press('Enter');
  await expect(navigation.getByRole('link', { name: 'ภาพรวมการเงินและ Wallet', exact: true })).toHaveAttribute('aria-current', 'page');
  await verifyPopulatedLayout(page);
  expect(reads).toEqual([dashboardPath]);
});

for (const [status, message] of [
  [401, 'เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล'],
  [403, 'บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้'],
] as const) {
  test(`financial overview hides totals after HTTP ${status}`, async ({ page }) => {
    const { screen, reads } = await openFinancialOverview(page, [status]);
    await expect(screen.getByRole('alert')).toContainText(message);
    await expect(screen.getByRole('heading', { name: 'ยอดขายแยกสกุลเงิน', exact: true })).toHaveCount(0);
    await expect(screen.getByRole('heading', { name: 'ยอด Wallet', exact: true })).toHaveCount(0);
    expect(reads).toEqual([dashboardPath]);
  });
}

test('financial overview recovers from a temporary read failure by keyboard', async ({ page }) => {
  const { screen, reads } = await openFinancialOverview(page, [503, 200]);
  const failure = screen.getByRole('alert');
  await expect(failure).toContainText('โหลดข้อมูลไม่ได้ กรุณาลองใหม่');
  await expect(screen.getByRole('heading', { name: 'ยอดขายแยกสกุลเงิน', exact: true })).toHaveCount(0);
  await failure.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(failure).toHaveCount(0);
  await expect(screen.getByRole('heading', { name: 'ยอดขายแยกสกุลเงิน', exact: true })).toBeVisible();
  expect(reads).toEqual([dashboardPath, dashboardPath]);
});
