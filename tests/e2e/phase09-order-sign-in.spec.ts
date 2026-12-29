import { expect, test } from './phase09-browser-audit';

test('order and Social history links return to the requested protected screen after sign-in', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000050';
  const reads: string[] = [];
  await page.route('**/v1/commerce/orders/me**', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    reads.push(new URL(request.url()).pathname);
    return route.fulfill({ status: 401, json: {} });
  });
  for (const path of ['/orders', `/orders/${id}`, `/orders/status/${id}`, '/social/history', '/en/orders']) {
    await page.goto(path);
    const link = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
    const destination = new URL((await link.getAttribute('href'))!, page.url());
    expect(destination.origin).toBe(new URL(page.url()).origin);
    expect(destination.pathname).toBe('/auth/login');
    expect(destination.searchParams.get('returnTo')).toBe(path);
  }
  expect(reads).toEqual(['/v1/commerce/orders/me', `/v1/commerce/orders/me/${id}`,
    `/v1/commerce/orders/me/${id}`, '/v1/commerce/orders/me', '/v1/commerce/orders/me']);
});
