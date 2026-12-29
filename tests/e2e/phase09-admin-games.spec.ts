import { expect, test } from './phase09-browser-audit';

const id = '10000000-0000-4000-8000-000000000079';
const game = {
  id, name: 'Fixture game', slug: 'fixture-game', status: 'draft',
  fromGameGameDetailsProductId: { game_code: 'GAME-079', region_policy: 'region_locked' },
};

test('Games #79 shows stored game metadata and opens the matching catalog product', async ({ page }) => {
  const reads: string[] = [];
  await page.route('**/v1/**', route => {
    const req = route.request(), url = new URL(req.url());
    expect(req.method()).toBe('GET');
    reads.push(url.pathname);
    if (url.pathname === '/v1/games/admin') return route.fulfill({ json: { data: [game], page: 1, pageSize: 25, total: 1 } });
    if (url.pathname === '/v1/catalog/admin/products/' + id) return route.fulfill({ json: {
      ...game, product_type: 'game', canonical_id: 'fixture-game', row_version: 1, description: null,
      fromCatalogProductVariantsProductId: [],
    } });
    return route.fulfill({ status: 401, json: {} });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/games');
  const screen = page.locator('[data-v49-screen-id="79"]');
  await expect(screen.getByRole('cell', { name: 'GAME-079', exact: true })).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'จำกัดภูมิภาค', exact: true })).toBeVisible();
  const link = screen.getByRole('link', { name: game.name, exact: true });
  await expect(link).toHaveAttribute('href', '/admin/catalog/' + id);
  await link.press('Enter');
  await expect(page).toHaveURL(new RegExp('/admin/catalog/' + id + '$'));
  await expect(page.getByRole('heading', { name: 'จัดการสินค้า' })).toBeVisible();
  expect(reads).toContain('/v1/catalog/admin/products/' + id);
});

test('Games #79 clears denied rows and retries only the internal list', async ({ page }) => {
  const statuses: number[] = [];
  await page.route('**/v1/games/admin?*', route => {
    expect(route.request().method()).toBe('GET');
    const status = statuses.length ? 200 : 403;
    statuses.push(status);
    return route.fulfill({ status, json: status === 200 ? { data: [game], page: 1, pageSize: 25, total: 1 } : {} });
  });
  await page.goto('/admin/games');
  const screen = page.locator('[data-v49-screen-id="79"]');
  await expect(screen.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(screen.getByText('GAME-079')).toHaveCount(0);
  await screen.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  await expect(screen.getByRole('cell', { name: 'GAME-079' })).toBeVisible();
  expect(statuses).toEqual([403, 200]);
});
