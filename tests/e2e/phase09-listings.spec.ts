import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('published listing links to safe contact and the cancellable isolated report form', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000020';
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-listing-csrf', url: new URL(baseURL!).origin }]);
  const listing = {
    id, title: 'Fixture listing', description: 'Published listing fixture details', published_at: '2026-12-25T12:00:00Z',
    game: { name: 'Fixture game' }, asking_price_minor: '120000', currency_code: 'THB',
    contacts: [{ id: 'safe', channel: 'website', value: 'https://example.test/contact' }, { id: 'plain', channel: 'telegram', value: 'http://example.test/contact' }],
  };
  let reports = 0;
  let filtered = false;
  const category = '10000000-0000-4000-8000-000000000023';
  await page.route('**/v1/marketplace/listings**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (request.method() === 'GET') {
      if (path.endsWith('/categories')) return route.fulfill({ status: 200, json: [{ id: category, name: 'Fixture category' }] });
      if (path.endsWith('/listings')) {
        filtered ||= url.searchParams.get('category_id') === category && url.searchParams.get('q') === 'Fixture' && url.searchParams.get('page') === '1';
        return route.fulfill({ status: 200, json: { data: [listing], total: 26 } });
      }
      return route.fulfill({ status: path.endsWith(id) ? 200 : 404, json: path.endsWith(id) ? listing : {} });
    }
    expect(path).toBe(`/v1/marketplace/listings/${id}/reports`);
    expect(request.method()).toBe('POST');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-listing-csrf');
    expect(request.postDataJSON()).toEqual({ reason_code: 'other', details: 'Fixture report body' });
    return route.fulfill({ status: ++reports === 1 ? 503 : 201, json: {} });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/marketplace/accounts');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  const retryCategories = page.getByRole('button', { name: 'ลองโหลดหมวดหมู่อีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  if (await retryCategories.isVisible()) await retryCategories.click();
  await page.getByRole('navigation', { name: 'หน้าตลาดประกาศไอดีเกม' }).getByRole('button', { name: 'ถัดไป' }).click();
  await page.getByText('ตัวกรอง', { exact: true }).click();
  await page.getByRole('combobox', { name: /^หมวดหมู่/ }).selectOption(category);
  await page.getByLabel('ค้นหาประกาศ').fill('Fixture');
  await expect.poll(() => filtered).toBe(true);
  await page.getByRole('link', { name: /Fixture listing/ }).click();
  await expect(page.getByRole('heading', { name: 'Fixture listing' })).toBeVisible();
  await verifyPopulatedLayout(page);
  await expect(page.getByText(/1,200\.00/)).toBeVisible();
  await page.getByRole('link', { name: 'ติดต่อผู้ลงประกาศ' }).click();
  await expect(page.getByRole('link', { name: 'เปิดช่องทางติดต่อ เว็บไซต์' })).toHaveAttribute('href', 'https://example.test/contact');
  await expect(page.getByRole('link', { name: 'เปิดช่องทางติดต่อ Telegram' })).toHaveCount(0);
  await page.getByRole('link', { name: 'รายละเอียดประกาศ' }).click();
  const openReport = page.getByRole('link', { name: 'รายงานประกาศ' });
  await openReport.click();
  await page.getByRole('link', { name: 'ยกเลิก' }).click();
  expect(reports).toBe(0);
  await openReport.click();
  await page.getByLabel('เหตุผล').selectOption('other');
  const details = page.getByLabel('รายละเอียด', { exact: true });
  await details.fill('Fixture report body');
  const submit = page.getByRole('button', { name: 'ส่งรายงาน' });
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('ส่งรายงานไม่สำเร็จ');
  await expect(details).toHaveValue('Fixture report body');
  await submit.click();
  await expect(page.getByRole('status').filter({ hasText: 'รับรายงานแล้ว' })).toBeVisible();
  expect(reports).toBe(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('listing report authentication expiry stops retries and restores the report route', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000020';
  const reportPath = `/marketplace/accounts/${id}/report`;
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-report-csrf', url: new URL(baseURL!).origin }]);
  let reports = 0;
  await page.route(`**/v1/marketplace/listings/${id}/reports`, async (route) => {
    const request = route.request();
    expect(request.method()).toBe('POST');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-report-csrf');
    expect(request.postDataJSON()).toEqual({ reason_code: 'other', details: 'Preserved fixture text' });
    reports++;
    return route.fulfill({ status: 401, json: {} });
  });

  await page.goto(reportPath);
  await expect(page.getByRole('button', { name: 'ส่งรายงาน' })).toBeVisible();
  await verifyPopulatedLayout(page);
  await page.getByLabel('เหตุผล').selectOption('other');
  const details = page.getByLabel('รายละเอียด', { exact: true });
  await details.fill('Preserved fixture text');
  const submit = page.getByRole('button', { name: 'ส่งรายงาน' });
  await submit.press('Enter');

  const login = page.getByRole('alert').getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(login).toBeFocused();
  const destination = new URL((await login.getAttribute('href'))!, baseURL);
  expect(destination.origin).toBe(new URL(baseURL!).origin);
  expect(destination.pathname).toBe('/auth/login');
  expect(destination.searchParams.get('returnTo')).toBe(reportPath);
  await expect(details).toHaveValue('Preserved fixture text');
  await expect(submit).toBeDisabled();
  await verifyPopulatedLayout(page);
  expect(reports).toBe(1);
});

test('contact retry restores keyboard focus to the new content and localized channels at 320px', async ({ page, browserName }) => {
  const id = '10000000-0000-4000-8000-000000000024';
  const path = `/marketplace/accounts/${id}`;
  const detail = `**/v1/marketplace/listings/${id}`;
  const title = 'ชื่อประกาศ'.repeat(45);
  await page.route(detail, route => route.fulfill({ status: 503, json: {} }));
  await page.setViewportSize({ width: 320, height: 720 });
  // Navigate via the parent, so the contact lookup and retries use the browser fixture.
  await page.goto(`${path}/report`);
  await expect(page.getByLabel('เหตุผล')).toBeEnabled();
  await page.getByRole('link', { name: 'รายละเอียดประกาศ' }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดประกาศไม่สำเร็จ');

  await page.unroute(detail);
  await page.route(detail, route => route.fulfill({ status: 200, json: { id, title: 'ประกาศสำหรับทดสอบ', description: '', published_at: null, game: null, contacts: [] } }));
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).press('Enter');
  const contact = page.getByRole('link', { name: 'ติดต่อผู้ลงประกาศ' });
  await expect(contact).toBeVisible();
  let reads = 0;
  await page.unroute(detail);
  await page.route(detail, route => route.fulfill(++reads <= 2 ? { status: 503, json: {} } : {
    status: 200, json: { id, title, contacts: [
      { id: 'public-web', channel: 'website', value: 'https://example.test/contact' },
      { id: 'public-email', channel: 'email', value: 'sales+test@example.test' },
      { id: 'invalid-telegram', channel: 'telegram', value: 'http://example.test/contact' },
    ] },
  }));
  await contact.press('Enter');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await expect(retry).toBeEnabled();
  await retry.press('Enter');
  await expect.poll(() => reads).toBe(2);
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(page.getByText(title, { exact: true })).toBeFocused();
  const website = page.getByRole('link', { name: 'เปิดช่องทางติดต่อ เว็บไซต์' });
  if (browserName === 'webkit') await website.focus();
  else await page.keyboard.press('Tab');
  await expect(website).toBeFocused();
  await expect(website).toHaveAttribute('href', 'https://example.test/contact');
  await expect(website).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.getByRole('link', { name: 'เปิดช่องทางติดต่อ อีเมล' })).toHaveAttribute('href', 'mailto:sales%2Btest@example.test');
  await expect(page.getByRole('link', { name: 'เปิดช่องทางติดต่อ Telegram' })).toHaveCount(0);
  const report = page.getByRole('link', { name: 'รายงานประกาศ' });
  await expect(report).toHaveAttribute('href', `${path}/report`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await report.press('Enter');
  await expect(page.getByRole('heading', { name: 'รายงานประกาศ' })).toBeVisible();
});

test('report focuses the error then the receipt and preserves reference text on retry', async ({ page, browserName }) => {
  const id = '10000000-0000-4000-8000-000000000021';
  const draft = 'หลักฐานประกอบ https://example.test/reference';
  let writes = 0;
  await page.route(`**/v1/marketplace/listings/${id}/reports`, route => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().postDataJSON()).toEqual({ reason_code: 'misleading', details: draft });
    return route.fulfill(++writes === 1 ? { status: 503, json: {} } : { status: 201, json: { id: 'report-fixture', status: 'open' } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`/marketplace/accounts/${id}/report`);
  const details = page.getByLabel('รายละเอียด', { exact: true });
  await expect(details).toHaveAccessibleDescription('ระบุข้อมูลหรือ URL สำหรับอ้างอิงในรายละเอียดได้');
  await page.getByLabel('เหตุผล').selectOption('misleading');
  await details.fill(draft);
  const submit = page.getByRole('button', { name: 'ส่งรายงาน', exact: true });
  await submit.press('Enter');
  const error = page.getByRole('alert').filter({ hasText: 'ส่งรายงานไม่สำเร็จ' });
  await expect(error).toBeFocused();
  await expect(details).toHaveValue(draft);
  await page.keyboard.press('Tab');
  await expect(submit).toBeFocused();
  await submit.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'รับรายงานแล้ว' })).toBeFocused();
  const back = page.getByRole('link', { name: 'กลับไปตลาด' });
  if (browserName === 'webkit') await back.focus();
  else await page.keyboard.press('Tab');
  await expect(back).toBeFocused();
  await expect(back).toHaveAttribute('href', '/marketplace/accounts');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(writes).toBe(2);
});

for (const [status, message] of [[403, 'บัญชีนี้ไม่มีสิทธิ์ส่งรายงาน'], [404, 'ไม่พบประกาศที่เผยแพร่'], [409, 'บัญชีนี้รายงานประกาศแล้ว']] as const) {
  test(`report ${status} focuses a specific status and stops invalid resubmission`, async ({ page }) => {
    const id = '10000000-0000-4000-8000-000000000021';
    let writes = 0;
    await page.route(`**/v1/marketplace/listings/${id}/reports`, route => {
      writes++;
      return route.fulfill({ status, json: {} });
    });
    await page.goto(`/marketplace/accounts/${id}/report`);
    await page.getByLabel('เหตุผล').selectOption('other');
    const details = page.getByLabel('รายละเอียด', { exact: true });
    await details.fill('ข้อความที่กรอกไว้');
    const submit = page.getByRole('button', { name: 'ส่งรายงาน', exact: true });
    await submit.press('Enter');
    const error = page.getByRole('alert').filter({ hasText: message });
    await expect(error).toBeFocused();
    await expect(details).toHaveValue('ข้อความที่กรอกไว้');
    await expect(submit).toBeDisabled();
    const cancel = page.getByRole('link', { name: 'ยกเลิก' });
    await expect(cancel).toHaveAttribute('href', `/marketplace/accounts/${id}`);
    expect(writes).toBe(1);
  });
}
