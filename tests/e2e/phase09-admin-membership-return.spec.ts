import { expect, test } from './phase09-browser-audit';

const productId = '10000000-0000-4000-8000-000000000085';

test('Admin #85 links a membership to its authorized catalog detail and returns to memberships', async ({ page }) => {
  const reads: string[] = [];
  await page.route('**/v1/**', route => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    expect(request.method()).toBe('GET');
    if (pathname === '/v1/digital/admin/membership/products') {
      reads.push(pathname);
      expect(searchParams.get('page')).toBe('1');
      return route.fulfill({ json: { data: [{ id: productId, name: 'Fixture Membership', status: 'draft', created_at: '2026-12-28T00:00:00Z' }], total: 1, page: 1, pageSize: 25 } });
    }
    if (pathname === `/v1/catalog/admin/products/${productId}`) {
      reads.push(pathname);
      return route.fulfill({ json: { id: productId, name: 'Fixture Membership', slug: 'fixture-membership', description: null, product_type: 'membership', status: 'draft', canonical_id: 'fixture-membership', row_version: 1, fromCatalogProductVariantsProductId: [] } });
    }
    if (pathname === `/v1/catalog/admin/products/${productId}/publication-readiness`) return route.fulfill({ json: { product_id: productId, eligible: false, blockers: ['missing_price'] } });
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/admin/memberships');
  const screen = page.locator('[data-v49-screen-id="85"]');
  const link = screen.getByRole('link', { name: 'Fixture Membership', exact: true });
  await expect(link).toHaveAttribute('href', `/admin/catalog/${productId}`);
  await link.press('Enter');
  await expect(page.getByRole('heading', { name: 'จัดการสินค้า' })).toBeVisible();
  const back = page.getByRole('link', { name: 'กลับรายการสมาชิกดิจิทัล' });
  await expect(back).toHaveAttribute('href', '/admin/memberships');
  await back.press('Enter');
  await expect(link).toBeVisible();
  expect(reads).toContain(`/v1/catalog/admin/products/${productId}`);
});
