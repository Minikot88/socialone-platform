import { expect, test } from './phase09-browser-audit';

const endpoint = '/v1/content/admin/activities';
const stamp = '2026-12-28T00:00:00.000Z';
const initial = { id: 'fixture-cms-94', content_type: 'event', slug: 'fixture-event', status: 'draft',
  body: { title: 'Fixture Event', summary: 'Summary', content: 'Content' }, published_at: null, updated_at: stamp };
const pageOf = (data: unknown[]) => ({ data, total: data.length, page: 1, pageSize: 25 });

test('CMS #94 validates and reconciles an uncertain draft creation without duplicate writes', async ({ page }) => {
  const writes: unknown[] = [];
  let saved = false;
  await page.route('**/v1/**', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname !== endpoint) return route.fulfill({ status: 401, json: {} });
    if (req.method() === 'GET') {
      if (url.searchParams.get('slug') === 'fixture-event') return route.fulfill({ json: pageOf(saved ? [initial] : []) });
      return route.fulfill({ json: pageOf(saved ? [initial] : []) });
    }
    expect(req.method()).toBe('POST');
    writes.push(req.postDataJSON()); saved = true;
    return route.fulfill({ status: 503, json: {} });
  });
  await page.goto('/admin/cms-activities');
  await page.getByRole('button', { name: 'เพิ่มเนื้อหาเว็บไซต์' }).click();
  const form = page.getByRole('form', { name: 'สร้างเนื้อหาฉบับร่าง' });
  await form.getByRole('button', { name: 'บันทึกฉบับร่าง' }).press('Enter');
  expect(writes).toHaveLength(0);
  await form.getByLabel('หัวข้อ', { exact: true }).fill('Fixture Event');
  await form.getByLabel('Slug').fill('fixture-event');
  await form.getByRole('combobox').selectOption('event');
  await form.getByLabel('สรุป').fill('Summary');
  await form.getByLabel('เนื้อหา', { exact: true }).fill('Content');
  await form.getByRole('button', { name: 'บันทึกฉบับร่าง' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('ยืนยันผลการบันทึกไม่ได้');
  await expect(form.getByRole('button', { name: 'บันทึกฉบับร่าง' })).toBeDisabled();
  await form.getByRole('button', { name: 'ตรวจผลการบันทึก' }).press('Enter');
  await expect(page.getByRole('status')).toContainText('พบฉบับร่างที่ตรงกับข้อมูลที่ส่งแล้ว');
  expect(writes).toEqual([{ content_type: 'event', slug: 'fixture-event', body: initial.body, status: 'draft' }]);
});

test('CMS #94 checks the latest draft before editing and prevents a stale write', async ({ page }) => {
  let writes = 0;
  await page.route('**/v1/**', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() !== 'GET') { writes++; return route.fulfill({ status: 405, json: {} }); }
    if (url.pathname === endpoint) return route.fulfill({ json: pageOf([initial]) });
    if (url.pathname === endpoint + '/' + initial.id) return route.fulfill({ json: { ...initial, updated_at: '2026-12-29T00:00:00.000Z' } });
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/admin/cms-activities');
  await page.getByRole('button', { name: 'แก้ไข Fixture Event' }).click();
  const form = page.getByRole('form', { name: 'แก้ไขเนื้อหาฉบับร่าง' });
  await form.getByLabel('หัวข้อ', { exact: true }).fill('Changed');
  await form.getByRole('button', { name: 'บันทึกฉบับร่าง' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('ฉบับร่างเปลี่ยนแปลงแล้ว');
  await expect(form.getByRole('button', { name: 'บันทึกฉบับร่าง' })).toBeDisabled();
  await form.getByRole('button', { name: 'โหลดรายการล่าสุด' }).press('Enter');
  await expect(page.getByRole('button', { name: 'แก้ไข Fixture Event' })).toBeVisible();
  expect(writes).toBe(0);
});

test('CMS #94 clears protected draft controls after a denied edit', async ({ page }) => {
  let writes = 0;
  await page.route('**/v1/**', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() === 'GET' && url.pathname === endpoint) return route.fulfill({ json: pageOf([initial]) });
    if (req.method() === 'GET' && url.pathname === endpoint + '/' + initial.id) return route.fulfill({ json: initial });
    if (req.method() === 'PATCH' && url.pathname === endpoint + '/' + initial.id) { writes++; return route.fulfill({ status: 403, json: {} }); }
    return route.fulfill({ status: 401, json: {} });
  });
  await page.goto('/admin/cms-activities');
  await page.getByRole('button', { name: 'แก้ไข Fixture Event' }).click();
  const form = page.getByRole('form', { name: 'แก้ไขเนื้อหาฉบับร่าง' });
  await form.getByLabel('หัวข้อ', { exact: true }).fill('Changed');
  await form.getByRole('button', { name: 'บันทึกฉบับร่าง' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'เพิ่มเนื้อหาเว็บไซต์' })).toHaveCount(0);
  expect(writes).toBe(1);
});

for (const status of [401, 403]) {
  test(`an uncertain existing draft clears protected controls when recovery returns ${status}`, async ({ page }) => {
    let detailReads = 0;
    const writes: unknown[] = [];
    await page.route('**/v1/**', route => {
      const request = route.request(), pathname = new URL(request.url()).pathname;
      if (request.method() === 'GET' && pathname === endpoint) return route.fulfill({ json: pageOf([initial]) });
      if (request.method() === 'GET' && pathname === endpoint + '/' + initial.id) {
        if (++detailReads === 1) return route.fulfill({ json: initial });
        return route.fulfill({ status, json: {} });
      }
      if (request.method() === 'PATCH' && pathname === endpoint + '/' + initial.id) {
        writes.push(request.postDataJSON());
        return route.fulfill({ status: 503, json: {} });
      }
      return route.fulfill({ status: 401, json: {} });
    });
    await page.goto('/admin/cms-activities');
    await page.getByRole('button', { name: 'แก้ไข Fixture Event' }).click();
    const form = page.getByRole('form', { name: 'แก้ไขเนื้อหาฉบับร่าง' });
    await form.getByLabel('หัวข้อ', { exact: true }).fill('Changed');
    await form.getByRole('button', { name: 'บันทึกฉบับร่าง' }).click();
    await expect(page.getByRole('alert')).toContainText('ยืนยันผลการบันทึกไม่ได้');
    await form.getByRole('button', { name: 'ตรวจผลการบันทึก' }).click();
    await expect(page.getByRole('alert')).toContainText(status === 401 ? 'เข้าสู่ระบบ' : 'ไม่มีสิทธิ์');
    await expect(form).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'เพิ่มเนื้อหาเว็บไซต์' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'แก้ไข Fixture Event' })).toHaveCount(0);
    expect(detailReads).toBe(2);
    expect(writes).toHaveLength(1);
  });
}
