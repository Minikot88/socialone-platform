import { expect, test } from './phase09-browser-audit';

for (const kind of ['mobile', 'prepaid'] as const) {
  for (const sample of ['bad-validation', 'wrong-currency', 'negative'] as const) {
    test(`${kind} rejects ${sample} preview`, async ({ page, baseURL }) => {
      const headers = { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' };
      let quotes = 0;
      const product = {
        id: `${kind}-fixture`, name: 'Fixture product', fromCatalogProductVariantsProductId: [{
          id: 'fixture-variant', name: 'Fixture package',
          fromDigitalMobileDetailsVariantId: { currency_code: 'USD', relatedOperatorBrandId: { name: 'Fixture operator' } },
          fromDigitalPrepaidDetailsVariantId: { currency_code: 'USD' },
          fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: '1250' }],
        }],
      };
      await page.route('**/v1/digital/**', route => {
        const request = route.request(), path = new URL(request.url()).pathname;
        if (request.method() === 'GET') {
          if (path.endsWith(`/${kind}-fixture`)) return route.fulfill({ headers, json: product });
          if (path.endsWith('/input-requirements')) return route.fulfill({ headers, json: { fields: [{
            field_key: kind === 'mobile' ? 'mobile_number' : 'email', label: kind === 'mobile' ? 'หมายเลขมือถือ' : 'อีเมลผู้รับ', required: true, value_type: 'text',
          }] } });
          if (path.endsWith('/availability')) return route.fulfill({ headers, json: { available: false } });
          return route.fulfill({ headers, status: 404, json: {} });
        }
        expect(request.method()).toBe('POST');
        if (path.endsWith('/input-validation')) return route.fulfill({ headers, json: { valid: sample === 'bad-validation' ? 'yes' : true, errors: {} } });
        expect(path.endsWith('/price-preview')).toBe(true);
        quotes++;
        return route.fulfill({ headers, json: { currency_code: sample === 'wrong-currency' ? 'THB' : 'USD', retail_minor: sample === 'negative' ? '-1' : '1250' } });
      });
      await page.goto(`/utility/${kind}/${kind}-fixture`);
      const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
      if (await retry.isVisible()) await retry.click();
      await page.getByLabel(kind === 'mobile' ? 'หมายเลขมือถือ' : 'อีเมลผู้รับ').fill(kind === 'mobile' ? '0701234567' : 'fixture@example.test');
      await page.getByRole('button', { name: kind === 'mobile' ? 'ตรวจข้อมูลและราคา' : 'ตรวจสอบข้อมูลและราคา' }).click();
      await expect(page.getByRole('alert')).toContainText('เชื่อมต่อระบบไม่ได้');
      await expect(page.locator('.form-success')).toHaveCount(0);
      expect(quotes).toBe(sample === 'bad-validation' ? 0 : 1);
    });
  }
}
