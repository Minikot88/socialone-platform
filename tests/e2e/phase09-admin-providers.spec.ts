import { expect, test } from './phase09-browser-audit';

test('signed-in provider history and mappings survive a direct load and a provider switch', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  await page.addInitScript(() => {
    const fetchFromBrowser = window.fetch;
    window.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input, location.href);
      if (url.pathname.startsWith('/v1/admin/providers/') && init?.credentials !== 'include') {
        throw new Error('Provider admin reads must include the browser session');
      }
      return fetchFromBrowser(input, init);
    };
  });
  let failByshop = true;
  await page.route('**/v1/admin/providers/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const [, provider, resource] = url.pathname.match(/\/providers\/([^/]+)\/([^/]+)$/) ?? [];
    expect(request.method()).toBe('GET');
    expect(url.origin).toBe(baseURL);
    expect(url.searchParams.get('page')).toBe('1');
    if (resource === 'sync-runs' && provider === 'byshop' && failByshop) return route.fulfill({ status: 503, json: {} });
    if (resource === 'sync-runs') return route.fulfill({ json: { total: 1, data: [{
      id: `${provider}-fixture-run`, status: 'failed', error_code: 'catalog_sync_failed_provider_details',
      started_at: '2026-12-26T10:00:00.000Z', completed_at: '2026-12-26T10:01:00.000Z',
      relatedProviderAccountId: { account_code: `${provider}-fixture`, environment: 'sandbox' },
    }] } });
    if (resource === 'mappings') return route.fulfill({ json: { total: 1, data: [{
      id: 'fixture-map', verification_state: 'pending', region_match: true, input_match: false, active: false,
      relatedProviderVariantId: { external_variant_id: 'variant-42', name: 'Fixture source', relatedProviderProductId: { external_product_id: 'product-42' } },
      relatedInternalVariantId: { name: 'Fixture catalog', relatedProductId: { status: 'draft' } },
    }] } });
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto('/admin/provider-sync');
  const history = page.getByRole('region', { name: 'ประวัติการ Sync', exact: true });
  const initial = history.getByRole('row', { name: /rexzy-fixture-run/ });
  await expect(initial).toContainText('catalog_sync_failed_provider_details');
  await expect(initial).toContainText('2026-12-26T10:01:00.000Z');
  await expect(initial).toContainText('rexzy-fixture · sandbox');
  await expect(history).toHaveAttribute('tabindex', '0');
  await history.focus();
  await expect(history).toBeFocused();
  expect(await history.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByLabel('Provider', { exact: true }).selectOption('byshop');
  await expect(page.getByRole('alert')).toContainText('โหลดข้อมูลไม่ได้');
  await expect(initial).toHaveCount(0);
  failByshop = false;
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(page.getByRole('row', { name: /byshop-fixture-run/ })).toBeVisible();
  await page.goto('/admin/provider-mappings?provider=byshop');
  const mapping = page.getByRole('row', { name: /fixture-map/ });
  await expect(mapping).toContainText('product-42 · variant-42 · Fixture source');
  await expect(mapping).toContainText('Fixture catalog · draft');
  await expect(mapping.getByRole('cell', { name: 'ปิด', exact: true })).toHaveCount(2);
});
