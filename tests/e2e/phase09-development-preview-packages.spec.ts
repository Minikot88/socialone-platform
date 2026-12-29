import { expect, test } from './phase09-browser-audit';

const id = '10000000-0000-4000-8000-000000000001';
const product = {
  id, name: 'Stored game', product_type: 'game', status: 'draft', variant_count: 2,
  market: { name: 'Thailand', code: 'TH', currency_code: 'THB', active: true },
  categories: [], images: [], description: 'Stored description', game_code: 'G1', publisher: null,
  region_policy: 'region_locked', servers: [{ label: 'Asia', region_code: 'AS', server_code: 'AS-1', active: true, verified_at: null }],
};
const base = { status: 'inactive', sku: null, unit: 'catalog units', fulfillment_mode: 'manual', stock_available: null, source_count: 0, input: null, sources: [] };
const packages = [
  { ...base, id: 'p1', name: 'First package', quantity: '4', game_quantity: '100.5', game_currency: 'Gems', region_code: 'AS', price: { currency_code: 'USD', retail_minor: '1599' } },
  { ...base, id: 'p2', name: 'Second package', quantity: '8', game_quantity: null, game_currency: null, region_code: null, price: { currency_code: 'USD', retail_minor: 'bad' } },
  { ...base, id: 'p3', name: 'Invalid numeric price', quantity: '2', game_quantity: null, game_currency: null, region_code: null, price: { currency_code: 'USD', retail_minor: 1599 } },
];

for (const denied of [false, true]) {
  test(`development preview ${denied ? 'denies access' : 'distinguishes stored quantities and prices'}`, async ({ page, baseURL }) => {
    const headers = { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' };
    await page.route('**/v1/catalog/admin/development-preview**', route => {
      expect(route.request().method()).toBe('GET');
      return route.fulfill({ headers, status: denied ? 403 : 200, json: denied ? {} : {
        product, packages: { data: packages, total: 3, page: 1, pageSize: 12 }, publication: { eligible: false, blockers: [] },
      } });
    });
    await page.goto('/en/admin/development-preview?product=' + id);
    if (denied) {
      await expect(page.getByText('Your account cannot read this preview.')).toBeVisible();
      await expect(page.getByText('Stored game')).toHaveCount(0);
      return;
    }
    const first = page.locator('.preview-card').filter({ has: page.getByRole('heading', { name: 'First package' }) });
    const second = page.locator('.preview-card').filter({ has: page.getByRole('heading', { name: 'Second package' }) });
    await expect(first).toContainText('100.5');
    await expect(first).toContainText('Gems');
    await expect(first).toContainText('4 catalog units');
    await expect(first).toContainText('15.99');
    await expect(second).toContainText('Approved price not set');
    await expect(second).toContainText('Unknown');
    await expect(page.locator('.preview-card').filter({ has: page.getByRole('heading', { name: 'Invalid numeric price' }) })).toContainText('Approved price not set');
    await expect(page.locator('.catalog-preview')).toContainText('AS-1');
  });
}
