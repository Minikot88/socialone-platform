import { expect, test } from './phase09-browser-audit';

test('checkout validates trimmed promotion codes and retries only the submitted quote', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const id = '10000000-0000-4000-8000-000000000001';
  const cart = {
    cart_id: id, market_id: id, currency_code: 'THB',
    subtotal_minor: '5000', discount_minor: '0', total_minor: '5000',
    items: [{ id, product_name: 'Fixture card', variant_name: 'Standard', quantity: '1', line_total_minor: '5000', available: true }],
  };
  const quotes: Array<string | null> = [];
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/v1/commerce/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' };
    expect(request.method()).toBe('GET');
    if (url.pathname === '/v1/commerce/cart') return route.fulfill({ headers, json: cart });
    expect(url.pathname).toBe('/v1/commerce/checkout/preview');
    expect(url.searchParams.get('cartId')).toBe(id);
    const code = url.searchParams.get('promotionCode');
    quotes.push(code);
    if (code === 'SAVE10' && quotes.length === 2) {
      await held;
      return route.fulfill({ status: 503, headers, json: {} });
    }
    return route.fulfill({ headers, json: code
      ? { ...cart, promotion: { eligible: true, reason: 'eligible' }, discount_minor: '1000', total_minor: '4000' }
      : { ...cart, promotion: null } });
  });

  await page.goto('/checkout');
  await expect(page.getByText('ยอดสุทธิ')).toBeVisible();
  const code = page.getByLabel('รหัสโปรโมชั่น (ถ้ามี)');
  await code.fill(' a ');
  await code.press('Enter');
  await expect(page.getByRole('alert')).toContainText('กรอกรหัสโปรโมชั่น 3–64 ตัวอักษร');
  await expect(code).toBeFocused();
  await expect(code).toHaveAttribute('aria-invalid', 'true');
  expect(quotes).toEqual([null]);

  await code.fill('  SAVE10  ');
  await expect(code).not.toHaveAttribute('aria-invalid', 'true');
  await code.press('Enter');
  try {
    await expect.poll(() => quotes.length).toBe(2);
    await page.locator('form').filter({ has: code }).evaluate(form =>
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(quotes).toEqual([null, 'SAVE10']);
  } finally {
    release();
  }
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบยอดไม่ได้');
  await code.fill('OTHER99');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(page.locator('dl div').filter({ hasText: 'ยอดสุทธิ' })).toContainText('40.00');
  await expect(page.locator('.applied-code')).toHaveText('SAVE10 ·');
  await expect(code).toHaveValue('OTHER99');
  await expect(page.getByRole('button', { name: 'ชำระเงินยังไม่พร้อม' })).toBeDisabled();
  expect(quotes).toEqual([null, 'SAVE10', 'SAVE10']);
});
