import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const endpoint = '/v1/catalog/products';
const alpha = { id: 'fixture-game-alpha', name: 'Magic Chess: Go Go', amount: '308' };
const zeta = { id: 'fixture-game-zeta', name: 'Blood Strike', amount: '2969' };
const onPageTwo = { id: 'fixture-game-more', name: 'Next-page game', amount: '1500' };
const makeProduct = (item: typeof alpha) => ({
  id: item.id,
  slug: item.id,
  name: item.name,
  product_type: 'game',
  description: null,
  fromCatalogProductVariantsProductId: [{
    id: item.id + '-s',
    name: 'แพ็กเกจทดสอบ',
    fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: item.amount }],
  }],
});

test('#6 applies search, sort and mobile reset to the same published-game result set', async ({ page }) => {
  const reads: Array<Record<string, string>> = [];
  await page.route(`**${endpoint}?*`, route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const params = Object.fromEntries(new URL(request.url()).searchParams);
    reads.push(params);
    const visible = params.page === '2' ? [onPageTwo] : params.q ? [alpha] : params.sort === 'newest' ? [zeta, alpha] : [alpha, zeta];
    return route.fulfill({ json: {
      data: visible.map(makeProduct), page: Number(params.page), pageSize: 24, total: params.q ? 1 : 25,
    } });
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/status/empty');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.evaluate(async () => {
    const root = document.querySelector('#__nuxt') as Element & {
      __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
    };
    await root.__vue_app__.config.globalProperties.$router.push('/catalog/game-topup');
  });
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) {
    await expect(retry).toBeEnabled();
    await retry.press('Enter');
  }
  const grid = page.locator('.product-grid');
  const titles = grid.getByRole('heading', { level: 2 });
  await expect(titles).toHaveText([alpha.name, zeta.name]);
  await page.getByRole('button', { name: 'ตัวกรอง' }).click();
  const reset = page.getByRole('button', { name: 'ล้างตัวกรอง' });
  await expect(reset).toBeVisible();
  const sort = page.getByRole('combobox', { name: 'เรียงรายการในแค็ตตาล็อก' });
  await expect(sort.getByRole('option')).toHaveText(['เรียงตาม: ชื่อ', 'เรียงตาม: ใหม่ล่าสุด']);
  await expect(grid.getByRole('link', { name: /Magic Chess/u })).toHaveAttribute('href', '/games/fixture-game-alpha');
  await expect(grid.getByText('฿3.08')).toBeVisible();

  const search = page.getByRole('textbox', { name: 'ค้นหาเกม' });
  const next = page.getByRole('button', { name: 'ถัดไป' });
  const previous = page.getByRole('button', { name: 'ก่อนหน้า' });
  const defaults = { productType: 'game', page: '1', pageSize: '24', sort: 'name' };
  const beforePage = reads.length;
  await next.press('Enter');
  await expect(titles).toHaveText([onPageTwo.name]);
  expect(reads.slice(beforePage)).toEqual([{ ...defaults, page: '2' }]);

  const beforeSearch = reads.length;
  await search.fill('  Magic Chess  ');
  await search.press('Enter');
  await expect(titles).toHaveText([alpha.name]);
  expect(reads.slice(beforeSearch)).toEqual([{ ...defaults, q: 'Magic Chess' }]);
  await expect(previous).toBeDisabled();

  const beforeSort = reads.length;
  await sort.selectOption('newest');
  await expect(titles).toHaveText([alpha.name]);
  await expect.poll(() => reads.slice(beforeSort)).toEqual([{ ...defaults, q: 'Magic Chess', sort: 'newest' }]);
  await expect(search).toHaveValue('  Magic Chess  ');

  const beforeReset = reads.length;
  await reset.press('Enter');
  await expect(titles).toHaveText([alpha.name, zeta.name]);
  expect(reads.slice(beforeReset)).toEqual([defaults]);
  await expect(search).toHaveValue('');
  await expect(sort).toHaveValue('name');
  await verifyPopulatedLayout(page, async label => {
    await expect(reset, label).toBeVisible();
    await expect(sort, label).toBeVisible();
  });
});
