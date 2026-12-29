import { expect, test } from './phase09-browser-audit';

const id = '10000000-0000-4000-8000-000000000001';
const cart = {
  cart_id: id, market_id: id, currency_code: 'THB', subtotal_minor: '5000',
  discount_minor: '0', total_minor: '5000',
  items: [{ id, product_name: 'Fixture card', variant_name: 'Standard', quantity: '1', line_total_minor: '5000', available: true }],
};

for (const [name, response] of [
  ['negative', { ...cart, total_minor: '-1' }],
  ['wrong cart', { ...cart, cart_id: 'other' }],
  ['wrong currency', { ...cart, currency_code: 'USD' }],
  ['inconsistent total', { ...cart, total_minor: '1' }],
  ['numeric amount', { ...cart, total_minor: 5000 }],
  ['missing items', { ...cart, items: null }],
] as const) {
  test(`checkout rejects ${name} quote`, async ({ page, baseURL }) => {
    const headers = { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' };
    await page.route('**/v1/commerce/**', route => {
      expect(route.request().method()).toBe('GET');
      return route.fulfill({ headers, json: new URL(route.request().url()).pathname.endsWith('/cart') ? cart : response });
    });
    await page.goto('/checkout');
    await expect(page.getByRole('alert')).toContainText('ตรวจสอบยอดไม่ได้');
    await expect(page.getByText('ยอดสุทธิ')).toHaveCount(0);
  });
}

test('checkout does not retry a forbidden quote', async ({ page, baseURL }) => {
  let quotes = 0;
  const headers = { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' };
  await page.route('**/v1/commerce/**', route => {
    expect(route.request().method()).toBe('GET');
    if (new URL(route.request().url()).pathname.endsWith('/cart')) return route.fulfill({ headers, json: cart });
    quotes++;
    return route.fulfill({ status: 403, headers, json: {} });
  });
  await page.goto('/checkout');
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์ตรวจสอบยอด');
  await expect(page.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ตรวจสอบรหัส' })).toBeDisabled();
  expect(quotes).toBe(1);
});
