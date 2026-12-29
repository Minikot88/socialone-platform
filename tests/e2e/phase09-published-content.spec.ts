import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('article and item feeds render only accepted types with appropriate metadata', async ({ page }) => {
  const article = { id: 'fixture-article', slug: 'fixture-article', content_type: 'article', body: { title: 'Fixture article', summary: 'Approved article summary', content: 'Published article content' } };
  const skin = { id: 'fixture-skin', slug: 'fixture-skin', content_type: 'skin', body: { title: 'Fixture skin', content: 'Published skin content' }, starts_at: '2026-12-17T12:00:00Z', ends_at: '2026-12-31T12:00:00Z' };
  let searched = false;
  await page.route('**/v1/content/activities**', async (route) => {
    const url = new URL(route.request().url());
    expect(route.request().method()).toBe('GET');
    const send = (json: unknown) => route.fulfill({ status: 200, json });
    if (url.pathname.endsWith('/activities')) {
      if (url.searchParams.get('type') === 'article') {
        searched ||= url.searchParams.get('q') === 'Fixture' && url.searchParams.get('page') === '1';
        return send({ data: [article], total: 1 });
      }
      if (url.searchParams.get('type') === 'skin') {
        return send({ data: [skin, { ...article, body: { title: 'Wrong feed fixture' } }], total: 2 });
      }
      return send({ data: [], total: 0 });
    }
    return send(url.pathname.endsWith(skin.slug) ? skin : article);
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/news');
  await page.getByLabel('ประเภทเนื้อหา').selectOption('article');
  const search = page.getByLabel('ค้นหาข่าว');
  await search.fill('Fixture');
  await search.press('Enter');
  await expect.poll(() => searched).toBe(true);
  await page.getByRole('link', { name: 'Fixture article' }).click();
  await expect(page).toHaveTitle('Fixture article | SocialOne');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Approved article summary');
  await expect(page.getByText('Published article content')).toBeVisible();
  await page.goto('/skins');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByRole('link', { name: 'Wrong feed fixture' }).click();
  await expect(page.getByText('ไม่พบรายการที่เผยแพร่ในหมวดนี้')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.getByText('Published article content')).toHaveCount(0);
  await page.getByRole('link', { name: 'สกินและไอเทมเกม', exact: true }).click();
  await page.getByRole('link', { name: 'Fixture skin' }).click();
  await expect(page).toHaveTitle('Fixture skin | SocialOne');
  await expect(page.getByText('Published skin content')).toBeVisible();
  await verifyPopulatedLayout(page);
  await expect(page.locator('time[datetime="2026-12-31T12:00:00Z"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('help and contact lead to the correct protected support entry point', async ({ page }) => {
  let sessionReads = 0;
  await page.route('**/v1/users/me', route => {
    const status = [503, 401, 200][sessionReads++] ?? 200;
    return route.fulfill({ status, json: {} });
  });
  await page.goto('/help');
  await expect(page.getByRole('link', { name: 'สร้างคำร้อง' })).toHaveAttribute('href', '/support/new');
  await page.goto('/contact');
  await expect(page.getByRole('alert')).toContainText('ตรวจสอบเซสชันไม่สำเร็จ');
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(page.getByRole('link', { name: 'เข้าสู่ระบบเพื่อส่งคำร้อง' })).toHaveAttribute('href', '/auth/login?returnTo=/contact');
  await page.reload();
  await expect(page.getByRole('link', { name: 'สร้างคำร้อง' })).toHaveAttribute('href', '/support/new');
});
