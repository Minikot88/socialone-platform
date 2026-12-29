import { expect, test } from './phase09-browser-audit';

test('favorites can retry a temporary failure and stop removal when the session expires', async ({ page, context, baseURL }) => {
  const firstId = '10000000-0000-4000-8000-000000000038';
  const secondId = '10000000-0000-4000-8000-000000000039';
  const favorite = (id: string, name: string) => ({ product_id: id, relatedProductId: { id, name, slug: id } });
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-favorite-session-csrf', url: new URL(baseURL!).origin }]);
  let attempts = 0;
  await page.route('**/v1/commerce/favorites**', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.fulfill({ json: [favorite(firstId, 'First favorite'), favorite(secondId, 'Second favorite')] });
    expect(request.method()).toBe('DELETE');
    expect(new URL(request.url()).pathname).toBe(`/v1/commerce/favorites/${firstId}`);
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-favorite-session-csrf');
    return route.fulfill({ status: ++attempts === 1 ? 503 : 401, json: {} });
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/favorites');
  const opener = page.getByRole('button', { name: 'นำออก First favorite' });
  const secondOpener = page.getByRole('button', { name: 'นำออก Second favorite' });
  const confirm = page.getByRole('button', { name: 'ยืนยันนำออก' });
  await opener.press('Enter');
  await confirm.press('Enter');
  await expect(page.getByRole('alert')).toContainText('นำสินค้าออกไม่สำเร็จ กรุณาลองอีกครั้ง');
  await expect(confirm).toBeEnabled();
  await expect(page.getByRole('link', { name: 'First favorite' })).toBeVisible();

  await confirm.press('Enter');
  const signIn = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeFocused();
  const destination = new URL((await signIn.getAttribute('href'))!, baseURL);
  expect(destination.origin).toBe(new URL(baseURL!).origin);
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe('/favorites');
  await expect(confirm).toBeDisabled();
  await expect(secondOpener).toBeDisabled();
  await expect(page.getByRole('link', { name: 'First favorite' })).toBeVisible();

  await page.getByRole('button', { name: 'ยกเลิก' }).press('Enter');
  await expect(opener).toBeDisabled();
  await expect(signIn).toBeVisible();
  expect(attempts).toBe(2);
});

test('favorites sign-in after a failed initial load returns to favorites', async ({ page, baseURL }) => {
  await page.route('**/v1/commerce/favorites', async (route) => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/favorites');
  const signIn = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeVisible();
  const destination = new URL((await signIn.getAttribute('href'))!, baseURL);
  expect(destination.origin).toBe(new URL(baseURL!).origin);
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe('/favorites');
});
