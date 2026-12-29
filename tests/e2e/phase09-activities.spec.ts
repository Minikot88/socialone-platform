import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('published activities can be searched, paginated and opened from list and homepage', async ({ page }) => {
  const published = {
    id: 'activity-one', slug: 'activity-one', starts_at: '2026-12-25T12:00:00Z',
    body: { title: 'รายการกิจกรรมหนึ่ง', summary: 'สรุปกิจกรรม', content: 'รายละเอียดกิจกรรมที่เผยแพร่' },
  };
  const next = {
    ...published, id: 'activity-two', slug: 'activity-two',
    body: { ...published.body, title: 'รายการกิจกรรมสอง' },
  };
  let detailReads = 0;
  await page.route('**/v1/content/activities**', async (route) => {
    const url = new URL(route.request().url());
    const send = (status: number, json: object) => route.fulfill({ status, json });
    expect(route.request().method()).toBe('GET');
    if (url.pathname.endsWith('/homepage/slider')) return send(200, { data: [published], total: 1 });
    if (url.pathname.endsWith('/activities')) {
      const q = url.searchParams.get('q');
      const pageNumber = Number(url.searchParams.get('page'));
      if (q === 'ไม่มีผลลัพธ์') return send(200, { data: [], page: 1, pageSize: 12, total: 0 });
      if (q === 'ที่ค้นหา') {
        return send(200, { data: pageNumber === 2 ? [next] : [published], page: pageNumber, pageSize: 12, total: 13 });
      }
      return send(200, { data: [published], page: 1, pageSize: 12, total: 1 });
    }
    if (url.pathname.endsWith('/activity-two')) {
      return ++detailReads === 1 ? send(503, {}) : send(200, next);
    }
    if (url.pathname.endsWith('/activity-one')) return send(200, published);
    return send(404, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/activities');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  const search = page.getByRole('searchbox', { name: 'ค้นหากิจกรรม' });
  const submit = page.getByRole('main').getByRole('button', { name: 'ค้นหา', exact: true });
  await expect(search).toBeEnabled();
  await search.fill('ไม่มีผลลัพธ์');
  await submit.click();
  await expect(page.getByText('ไม่พบกิจกรรมที่ตรงกับคำค้น')).toBeVisible();
  await search.fill('ที่ค้นหา');
  await submit.click();
  await expect(page.getByRole('link', { name: /รายการกิจกรรมหนึ่ง/u })).toBeVisible();
  await page.getByRole('button', { name: 'ถัดไป' }).click();
  await expect(search).toHaveValue('ที่ค้นหา');
  await page.getByRole('link', { name: /รายการกิจกรรมสอง/u }).click();
  await expect(page.getByRole('alert')).toContainText('โหลดรายละเอียดกิจกรรมไม่สำเร็จ');
  await retry.click();
  await expect(page.getByRole('heading', { name: 'รายการกิจกรรมสอง' })).toBeVisible();
  await expect(page.getByText('รายละเอียดกิจกรรมที่เผยแพร่')).toBeVisible();
  await verifyPopulatedLayout(page);
  await page.getByRole('link', { name: 'กลับไปหน้ากิจกรรม' }).click();
  await page.getByRole('link', { name: 'หน้าแรก', exact: true }).first().click();
  await expect(page).toHaveURL(/\/$/u);
  await page.getByRole('region', { name: 'กิจกรรมเกมและอีเวนต์' }).getByRole('link', { name: /รายการกิจกรรมหนึ่ง/u }).click();
  await expect(page.getByRole('heading', { name: 'รายการกิจกรรมหนึ่ง' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('published events link from search to detail and the selected calendar month', async ({ page }) => {
  const now = new Date();
  const event = {
    id: 'fixture-event', slug: 'fixture-event', content_type: 'event',
    starts_at: new Date(now.getFullYear(), now.getMonth(), 14, 12).toISOString(),
    body: { title: 'อีเวนต์ทดสอบ', content: 'รายละเอียดและวิธีเข้าร่วมทดสอบ' },
  };
  let searchSent = false;
  await page.route('**/v1/content/activities**', async (route) => {
    const url = new URL(route.request().url());
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (url.pathname.endsWith('/activities')) {
      expect(url.searchParams.get('type')).toBe('event');
      if (url.searchParams.get('q') === 'รายการทดสอบ') searchSent = true;
      return send(200, { data: [event], total: 1 });
    }
    if (url.pathname.endsWith('/fixture-event')) return send(200, event);
    return send(404, {});
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/events');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) await retry.click();
  await page.getByRole('searchbox', { name: 'ค้นหาอีเวนต์' }).fill('รายการทดสอบ');
  expect(searchSent).toBe(false);
  await page.getByRole('main').getByRole('button', { name: 'ค้นหา', exact: true }).click();
  await expect.poll(() => searchSent).toBe(true);
  await page.getByRole('link', { name: /อีเวนต์ทดสอบ/u }).click();
  await expect(page.getByText('รายละเอียดและวิธีเข้าร่วมทดสอบ')).toBeVisible();
  await page.getByRole('link', { name: 'ดูปฏิทินกิจกรรม' }).click();
  const calendarEvent = page.getByRole('link', { name: 'อีเวนต์ทดสอบ', exact: true });
  await expect(calendarEvent).toBeVisible();
  await page.getByRole('button', { name: 'เดือนถัดไป' }).click();
  await expect(calendarEvent).toHaveCount(0);
  await expect(page.getByText('ไม่มีอีเวนต์ที่กำหนดเวลาในเดือนนี้')).toBeVisible();
  await page.getByRole('button', { name: 'เดือนก่อน' }).click();
  await calendarEvent.click();
  await expect(page.getByRole('heading', { name: 'อีเวนต์ทดสอบ' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
