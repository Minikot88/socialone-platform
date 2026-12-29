import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const first = 'f1200000-0000-4000-8000-000000000001';
const last = 'f1200000-0000-4000-8000-000000000026';
const missing = 'f1200000-0000-4000-8000-000000000999';
const payment = (id: string) => ({
  id, status: 'verified', amount_minor: '7200', currency_code: 'THB', created_at: '2026-12-27T05:00:00Z',
  relatedPaymentMethodId: { name: 'Fixture bank transfer' },
});

async function openFixtureHistory(page: Page) {
  await page.goto('/status/empty');
  // Enter through client navigation so the browser can intercept every synthetic authenticated API response.
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async () => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
    };
    await root.__vue_app__.config.globalProperties.$router.push('/payments');
  });
}

test('payment history preserves the page and keyboard focus after a failed read', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'A'.repeat(43), url: new URL(baseURL!).origin }]);
  let pageTwoReads = 0;
  await page.route('**/v1/finance/payments/me?*', async route => {
    const requested = new URL(route.request().url()).searchParams.get('page');
    expect(route.request().method()).toBe('GET');
    if (requested === '2' && ++pageTwoReads === 1) return route.fulfill({ status: 503, json: {} });
    const data = requested === '2' ? [payment(last)] : Array.from({ length: 25 }, (_, index) => payment(index ? `fixture-${index}` : first));
    return route.fulfill({ status: 200, json: { data, total: 26 } });
  });
  await openFixtureHistory(page);
  const heading = page.getByRole('heading', { name: 'ประวัติการชำระเงิน' });
  const pager = page.getByRole('navigation', { name: 'หน้าประวัติการชำระเงิน' });
  await pager.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(pager).toContainText('หน้า 2');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.getByRole('link', { name: 'รายละเอียด' })).toHaveAttribute('href', `/payments/${last}`);
  await expect(heading).toBeFocused();
  await expect(pager.getByRole('button', { name: 'ถัดไป' })).toBeDisabled();
  expect(pageTwoReads).toBe(2);
  await verifyPopulatedLayout(page, async () => {
    await expect(heading).toBeVisible();
    await expect(page.getByRole('link', { name: 'รายละเอียด' })).toHaveAttribute('href', `/payments/${last}`);
  });

  const exactPage = Array.from({ length: 25 }, (_, index) => payment(`exact-${index}`));
  await page.unrouteAll();
  await page.route('**/v1/finance/payments/me?*', route =>
    route.fulfill({ status: 200, json: { data: exactPage, total: 25 } }),
  );
  await pager.getByRole('button', { name: 'ก่อนหน้า' }).press('Enter');
  await expect(page.getByRole('link', { name: 'รายละเอียด' })).toHaveCount(25);
  await expect(pager.getByRole('button', { name: 'ถัดไป' })).toBeDisabled();
});

test('signed-out payment links keep the return destination and prevent duplicate retries', async ({ page }) => {
  for (const path of ['/payments', `/payments/${first}`]) {
    await page.goto(path);
    const alert = page.getByRole('alert');
    const signIn = alert.getByRole('link', { name: 'เข้าสู่ระบบ' });
    await expect(signIn).toBeVisible();
    const target = new URL((await signIn.getAttribute('href'))!, page.url());
    expect(target.pathname).toBe('/auth/login');
    expect(target.searchParams.get('returnTo')).toBe(path);
    await expect(alert.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
  }
});

test('payment detail separates a recoverable read failure from a missing owned record', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'A'.repeat(43), url: new URL(baseURL!).origin }]);
  await page.route('**/v1/finance/payments/me?*', route =>
    route.fulfill({ status: 200, json: { data: [payment(first), payment(missing)], total: 2 } }),
  );
  let detailReads = 0;
  await page.route(`**/v1/finance/payments/me/${first}`, route => {
    if (++detailReads === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ status: 200, json: payment(first) });
  });
  await page.route(`**/v1/finance/payments/me/${missing}`, route => route.fulfill({ status: 404, json: {} }));
  await openFixtureHistory(page);
  await page.getByRole('link', { name: 'รายละเอียด' }).first().click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('โหลดรายละเอียดการชำระเงินไม่สำเร็จ');
  await alert.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'รายละเอียดการชำระเงิน' })).toBeFocused();
  expect(detailReads).toBe(2);
  await verifyPopulatedLayout(page, async () => {
    await expect(page.getByText('Fixture bank transfer', { exact: true })).toBeVisible();
  });

  await page.getByRole('link', { name: 'ประวัติการชำระเงิน' }).click();
  await page.getByRole('link', { name: 'รายละเอียด' }).last().click();
  await expect(alert).toContainText('ไม่พบรายการชำระเงินสำหรับบัญชีนี้');
  await expect(alert.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
});
