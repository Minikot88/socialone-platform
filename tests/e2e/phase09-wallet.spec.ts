import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('a customer can open wallet history, recover a failed page and view disabled funding', async ({ page }, testInfo) => {
  let secondPageReads = 0;
  let paymentReads = 0;
  const amount = {
    entry_side: 'credit', amount_minor: '600', currency_code: 'USD', created_at: '2026-12-26T12:00:00.000Z',
  };
  await page.route('**/v1/finance/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    expect(request.method()).toBe('GET');
    if (url.pathname.endsWith('/wallets/me')) {
      return send(200, [{ id: 'fixture-wallet', currency_code: 'USD', balance_minor: '1000', available_minor: '600', reserved_minor: '400', status: 'active' }]);
    }
    if (url.pathname.endsWith('/fixture-wallet/entries')) {
      const pageNumber = url.searchParams.get('page');
      expect(url.searchParams.get('pageSize')).toBe('25');
      if (pageNumber === '2' && ++secondPageReads === 1) return send(503, {});
      const rows = pageNumber === '2' ? [26] : Array.from({ length: 25 }, (_, i) => i + 1);
      return send(200, { total: 26, data: rows.map(i => ({
        ...amount, id: String(i), relatedTransactionId: { description: `รายการทดสอบ ${String(i).padStart(2, '0')}` },
      })) });
    }
    if (url.pathname.endsWith('/wallet-funding-readiness')) return send(200, { available: false, reason: 'ยังไม่ผ่านการตรวจรับ' });
    if (url.pathname.endsWith('/payment-readiness')) {
      return ++paymentReads === 1 ? send(503, {}) : send(200, { available: false, enabledMethodCount: 0 });
    }
    if (url.pathname.endsWith('/payment-methods')) return send(200, []);
    return send(404, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/wallet');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByRole('link', { name: 'ดูประวัติ' }).click();
  const historyTitle = page.getByRole('heading', { name: 'ประวัติ Wallet' });
  await expect(historyTitle).toBeVisible();
  await expect(page.getByText('รายการทดสอบ 01')).toBeVisible();
  const pager = page.getByRole('navigation', { name: 'หน้าประวัติ Wallet' });
  await pager.getByRole('button', { name: 'ถัดไป' }).press('Enter');
  const historyError = page.getByRole('alert');
  await expect(historyError).toContainText('อ่านประวัติไม่สำเร็จ');
  await expect(historyError).toBeFocused();
  await expect(pager.getByText('หน้า 2')).toBeVisible();
  await retry.press('Enter');
  await expect(page.getByText('รายการทดสอบ 26')).toBeVisible();
  await expect(historyTitle).toBeFocused();
  await verifyPopulatedLayout(page);
  await expect(pager.getByRole('button', { name: 'ถัดไป' })).toBeDisabled();
  await pager.getByRole('button', { name: 'ก่อนหน้า' }).press('Enter');
  await expect(page.getByText('รายการทดสอบ 01')).toBeVisible();
  await expect(historyTitle).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  if (testInfo.project.name === 'chromium' && process.env.SOCIALONE_CAPTURE_VISUAL === '1') {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: testInfo.outputPath('light-390-52.png'), fullPage: true });
  }
  await page.goto('/wallet/deposit');
  if (await retry.isVisible()) await retry.click();
  await expect(page.getByRole('heading', { name: 'เติมเครดิต' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'เติมเครดิตยังไม่พร้อมใช้งาน' })).toBeDisabled();
  await page.goto('/payment');
  await expect(page.getByRole('alert')).toContainText('ตรวจสถานะไม่สำเร็จ');
  await retry.click();
  await expect(page.getByText('ยังไม่เปิดรับชำระเงิน')).toBeVisible();
  await page.getByRole('link', { name: 'กลับไปยัง Wallet' }).click();
  await expect(page).toHaveURL(/\/wallet$/u);
  expect(paymentReads).toBe(2);
  expect(secondPageReads).toBe(2);
});
