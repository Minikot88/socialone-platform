import { expect, test } from './phase09-browser-audit';

test('recently viewed history keeps keyboard focus through cancel and clear', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000039';
  const storageKey = 'socialone.recent-products';
  await page.addInitScript(({ key, id }) => localStorage.setItem(key, JSON.stringify([id])), { key: storageKey, id });
  await page.route(`**/v1/catalog/products/${id}`, async (route) => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { id, slug: 'viewed-product-fixture', name: 'Viewed product fixture' } });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/recently-viewed');
  const item = page.getByRole('link', { name: 'Viewed product fixture' });
  const clear = page.getByRole('button', { name: 'ล้างประวัติในอุปกรณ์นี้' });
  const cancel = page.getByRole('button', { name: 'ยกเลิก' });
  await expect(item).toBeVisible();
  await clear.press('Enter');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(clear).toBeFocused();
  await expect(item).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBe(JSON.stringify([id]));

  await page.keyboard.press('Enter');
  await expect(cancel).toBeFocused();
  await page.getByRole('button', { name: 'ยืนยันล้างประวัติ' }).press('Enter');
  await expect(page.getByText('ไม่มีสินค้าที่เปิดดูและยังเผยแพร่อยู่')).toBeFocused();
  await expect(item).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'เลือกเกม', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/catalog\/game-topup$/u);
});
