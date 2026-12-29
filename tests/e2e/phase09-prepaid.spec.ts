import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('prepaid quote uses card currency and preserves the email after an interrupted quote', async ({ page }) => {
  const product = {
    id: 'prepaid-fixture', name: 'บัตรเติมเงินทดสอบ',
    fromCatalogProductVariantsProductId: [
      { id: 'card-a', name: 'บัตรแรก', fromDigitalPrepaidDetailsVariantId: { currency_code: 'USD' }, fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: '1250' }] },
      { id: 'card-b', name: 'บัตรที่สอง', fromDigitalPrepaidDetailsVariantId: { currency_code: 'THB' }, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '3000' }] },
    ],
  };
  let quotes = 0;
  await page.route('**/v1/digital/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (request.method() === 'GET' && path.endsWith('/prepaid/cards/prepaid-fixture')) return send(200, product);
    if (request.method() === 'GET' && path.endsWith('/prepaid/cards/prepaid-fixture/availability')) return send(200, { available: false });
    if (request.method() === 'GET' && path.endsWith('/input-requirements')) {
      return send(200, { fields: [{ field_key: 'email', label: 'อีเมลผู้รับ', required: true, value_type: 'text' }] });
    }
    if (request.method() === 'POST' && path.endsWith('/card-a/input-validation')) {
      expect(request.postDataJSON()).toEqual({ email: 'fixture@example.test' });
      return send(200, { valid: true, errors: {} });
    }
    if (request.method() === 'POST' && path.endsWith('/card-a/price-preview')) {
      expect(request.postDataJSON()).toEqual({ currency_code: 'USD' });
      return ++quotes === 1 ? send(503, {}) : send(200, { currency_code: 'USD', retail_minor: '1250' });
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/utility/prepaid/prepaid-fixture');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  const email = page.getByLabel('อีเมลผู้รับ');
  const review = page.getByRole('button', { name: 'ตรวจสอบข้อมูลและราคา' });
  await expect(email).toBeEnabled();
  await email.fill('fixture@example.test');
  await review.click();
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบไม่ได้');
  await expect(email).toHaveValue('fixture@example.test');
  await review.click();
  await expect(page.getByRole('status')).toContainText('12.50');
  const current = page.getByRole('radio', { name: /บัตรแรก/u });
  await current.click();
  await expect(current).toBeChecked();
  await expect(email).toHaveValue('fixture@example.test');
  await expect(page.getByRole('status')).toContainText('12.50');
  expect(quotes).toBe(2);
  await verifyPopulatedLayout(page);
  await page.getByRole('radio', { name: /บัตรที่สอง/u }).check();
  await expect(email).toHaveValue('');
  await expect(page.getByRole('status').filter({ hasText: '12.50' })).toHaveCount(0);
  await expect(page.getByText('ระบบยังไม่ยืนยันความพร้อมส่งมอบ', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
