import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('populated SEO editor keeps long titles and paths readable', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000096';
  const title = 'FixtureSeoTitle'.repeat(8);
  const path = '/' + 'fixture-seo-path-'.repeat(8);
  await page.route('**/v1/**', route => {
    expect(route.request().method()).toBe('GET');
    switch (new URL(route.request().url()).pathname) {
      case '/v1/system/languages':
        return route.fulfill({ json: [{ id, locale: 'th-TH', name: 'Thai', native_name: 'ไทย', active: true }] });
      case '/v1/content/admin/seo':
        return route.fulfill({ json: { data: [{ id, entity_type: 'page', entity_id: id, locale: 'th-TH', path,
          title, description: null, canonical_url: null, robots: 'index,follow', include_in_sitemap: false, status: 'draft',
        }], total: 1 } });
      case '/v1/content/admin/legal':
        return route.fulfill({ json: [] });
      default:
        return route.fulfill({ status: 401, json: {} });
    }
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/dashboard');
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' })
    .getByRole('button', { name: 'ตั้งค่า' }).press('Enter');
  const group = page.getByRole('button', { name: 'เนื้อหาและการตั้งค่า' });
  if (await group.getAttribute('aria-expanded') !== 'true') await group.click();
  await page.getByRole('link', { name: 'จัดการภาษาและ SEO', exact: true }).click();
  const titleLabel = page.getByText(title, { exact: true });
  const pathLabel = page.getByText(`th-TH · ${path} · draft`, { exact: true });
  await expect(titleLabel).toBeVisible();
  await expect(pathLabel).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  await expect(page.getByRole('combobox', { name: `Robots สำหรับ ${title} (th-TH ${path})` })).toBeVisible();
  await verifyPopulatedLayout(page);
});
