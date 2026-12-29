import { expect, test } from './phase09-browser-audit';
test('revoked favorites session hides cached private rows and focuses sign-in', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000038';
  await context.addCookies([{ name: 'csrf_token', value: 'fixture', url: new URL(baseURL!).origin }]);
  let writes = 0;
  await page.route('**/v1/commerce/favorites**', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: [{ product_id: id, relatedProductId: { id, slug: id, name: 'Private fixture' } }] });
    expect(route.request().method()).toBe('DELETE'); writes++;
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/favorites');
  await page.getByRole('button', { name: 'นำออก Private fixture' }).click();
  await page.getByRole('button', { name: 'ยืนยันนำออก' }).click();
  const login = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(login).toBeFocused();
  await expect(page.getByText('Private fixture')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'ยืนยันนำออก' })).toHaveCount(0);
  expect(writes).toBe(1);
});
test('recent history clear cancel restores focus and confirmed clear focuses empty state', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000039';
  await page.addInitScript(id => localStorage.setItem('socialone.recent-products', JSON.stringify([id])), id);
  await page.route('**/v1/catalog/products/'+id, route => route.fulfill({ json: { id, slug: id, name: 'Viewed fixture' } }));
  await page.goto('/recently-viewed');
  await expect(page.getByRole('link', { name: 'เปิดรายการ Viewed fixture' })).toBeVisible();
  const clear = page.getByRole('button', { name: 'ล้างประวัติในอุปกรณ์นี้' });
  await clear.click(); await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(clear).toBeFocused();
  await clear.click(); await page.getByRole('button', { name: 'ยืนยันล้างประวัติ' }).click();
  await expect(page.getByText('ยังไม่มีเกมที่ดูล่าสุด')).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('socialone.recent-products'))).toBeNull();
});
