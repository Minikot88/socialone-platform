import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('mobile review preserves leading zeroes and input after a failed quote', async ({ page }) => {
  const first = 'mobile-a';
  const second = 'mobile-b';
  const product = {
    id: 'mobile-fixture',
    name: 'ทดสอบเติมเงินมือถือ',
    fromCatalogProductVariantsProductId: [
      { id: first, name: 'แพ็กเกจ 10', fromDigitalMobileDetailsVariantId: { relatedOperatorBrandId: { name: 'เครือข่าย A' }, currency_code: 'USD' }, fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: '1250' }] },
      { id: second, name: 'แพ็กเกจ 20', fromDigitalMobileDetailsVariantId: { relatedOperatorBrandId: { name: 'เครือข่าย B' }, currency_code: 'THB' }, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '2000' }] },
    ],
  };
  let quotes = 0;
  await page.route('**/v1/digital/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (request.method() === 'GET' && path.endsWith('/mobile/products/mobile-fixture')) return send(200, product);
    if (request.method() === 'GET' && path.endsWith('/input-requirements')) {
      return send(200, { fields: [{ field_key: 'mobile_number', label: 'หมายเลขมือถือ', required: true, value_type: 'text' }] });
    }
    if (request.method() === 'POST' && path.endsWith('/input-validation')) {
      const { mobile_number: mobileNumber } = request.postDataJSON();
      expect(typeof mobileNumber).toBe('string');
      if (mobileNumber !== '0701234567') return send(200, { valid: false, errors: { mobile_number: 'หมายเลขไม่ตรงกับเครือข่าย' } });
      return send(200, { valid: true, errors: {} });
    }
    if (request.method() === 'POST' && path.endsWith('/price-preview')) {
      expect(request.postDataJSON()).toEqual({ currency_code: 'USD' });
      quotes++;
      return quotes === 1 ? send(503, {}) : send(200, { currency_code: 'USD', retail_minor: '1250' });
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/utility/mobile/mobile-fixture');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  const current = page.getByRole('radio', { name: /เครือข่าย A/u });
  await expect(current).toBeChecked();
  const phone = page.getByLabel('หมายเลขมือถือ');
  const review = page.getByRole('button', { name: 'ตรวจข้อมูลและราคา' });
  await expect(phone).toBeEnabled();
  await phone.fill('QA Mock');
  await review.click();
  await expect(page.getByRole('alert')).toContainText('หมายเลขไม่ตรงกับเครือข่าย');
  expect(quotes).toBe(0);
  await phone.fill('0801234567');
  await review.click();
  await expect(page.getByRole('alert')).toContainText('หมายเลขไม่ตรงกับเครือข่าย');
  expect(quotes).toBe(0);
  await phone.fill('0701234567');
  await review.click();
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบไม่ได้');
  await expect(phone).toHaveValue('0701234567');
  await review.click();
  await expect(page.getByRole('status')).toContainText('12.50');
  await current.click();
  await expect(current).toBeChecked();
  await expect(phone).toHaveValue('0701234567');
  await expect(page.getByRole('status')).toContainText('12.50');
  expect(quotes).toBe(2);
  await verifyPopulatedLayout(page);
  await page.getByRole('radio', { name: /เครือข่าย B/u }).check();
  await expect(phone).toHaveValue('');
  await expect(page.getByText('12.50', { exact: false })).toHaveCount(0);
  await expect(page.getByText('เติมเงินจริงและสั่งซื้อยังปิดอยู่')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
