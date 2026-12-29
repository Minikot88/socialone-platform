import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const id = '10000000-0000-4000-8000-000000000083';
const title = 'Fixture listing for review';
const apiPath = `/v1/marketplace/admin/listings/${id}`;
const pagePath = `/admin/classifieds/${id}`;
const review = {
  id, title, seller_id: '20000000-0000-4000-8000-000000000083', status: 'review', row_version: 4,
  fromMarketplaceListingDetailsListingId: { rank: 'Fixture rank', relatedGameId: { relatedProductId: { name: 'Fixture game' } } },
};

test('Classifieds moderation confirms or cancels a guarded action and keeps the reason on retry', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-moderation-csrf', url: baseURL! }]);
  let status = review.status;
  const writes: unknown[] = [];
  await page.route('**/v1/marketplace/admin/listings?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { data: [{ ...review, game_name: 'Fixture game', status }], total: 1, page: 1, pageSize: 25 } });
  });
  await page.route(`**${apiPath}`, route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { ...review, status } });
  });
  await page.route(`**${apiPath}/moderation`, async route => {
    expect(route.request().method()).toBe('PATCH');
    expect(await route.request().headerValue('x-csrf-token')).toBe('fixture-moderation-csrf');
    writes.push(route.request().postDataJSON());
    if (writes.length === 1) return route.fulfill({ status: 503, json: {} });
    status = 'rejected';
    return route.fulfill({ json: { id, status, published_at: null } });
  });
  await page.goto('/admin/classifieds');
  await page.getByRole('link', { name: title }).press('Enter');
  await expect(page).toHaveURL(new RegExp(pagePath + '$'));
  await expect(page.getByText('Fixture rank', { exact: true })).toBeVisible();
  const reject = page.getByRole('button', { name: 'ปฏิเสธประกาศ' });
  await reject.press('Enter');
  const cancel = page.getByRole('button', { name: 'ยกเลิก' });
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reject).toBeFocused();
  expect(writes).toHaveLength(0);

  await page.keyboard.press('Enter');
  const reason = page.getByLabel('เหตุผล (ไม่บังคับ)');
  await reason.fill('Fixture evidence needs review');
  const confirm = page.getByRole('button', { name: 'ยืนยันการปฏิเสธ' });
  await verifyPopulatedLayout(page, async () => { await expect(reason).toHaveValue('Fixture evidence needs review'); });
  await confirm.press('Enter');
  await expect(page.getByRole('alert')).toContainText('บันทึกสถานะไม่สำเร็จ');
  await expect(reason).toHaveValue('Fixture evidence needs review');
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('อัปเดตสถานะประกาศแล้ว');
  await expect(page.getByRole('status')).toBeFocused();
  await expect(page.getByText('ปฏิเสธแล้ว', { exact: true })).toBeVisible();
  expect(writes).toEqual(Array(2).fill({ status: 'rejected', row_version: 4, reason: 'Fixture evidence needs review' }));
  await verifyPopulatedLayout(page);
});

test('Classifieds moderation rechecks the current listing before sending a write', async ({ page }) => {
  let reads = 0;
  await page.route(`**${apiPath}`, route => route.fulfill({ json: {
    ...review, status: ++reads === 1 ? 'published' : 'archived', row_version: reads === 1 ? 8 : 9,
  } }));
  await page.route(`**${apiPath}/moderation`, () => { throw new Error('Changed status must not be written'); });
  await page.goto(pagePath);
  await page.getByRole('button', { name: 'ซ่อนประกาศ' }).press('Enter');
  await page.getByRole('button', { name: 'ยืนยันการซ่อน' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('สถานะประกาศเปลี่ยนแล้ว');
  await expect(page.getByText('เก็บถาวร', { exact: true })).toBeVisible();
  expect(reads).toBe(2);
});

for (const statusCode of [401, 403]) {
  test(`Classifieds moderation keeps protected content and actions hidden on ${statusCode}`, async ({ page }) => {
    await page.route(`**${apiPath}`, route => route.fulfill({ status: statusCode, json: {} }));
    await page.goto(pagePath);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'ปฏิเสธประกาศ' })).toHaveCount(0);
    if (statusCode === 401) {
      const link = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
      const location = new URL((await link.getAttribute('href'))!, page.url());
      expect(location.origin).toBe(new URL(page.url()).origin);
      expect(location.searchParams.get('returnTo')).toBe(pagePath);
    }
  });
}
