import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('Admin listing reports show the stored reason and linked listing and preserve the status filter on retry', async ({ page }) => {
  const listingId = '10000000-0000-4000-8000-000000000083';
  const reads: Array<string | null> = [];
  await page.route('**/v1/marketplace/admin/listing-reports?*', route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    const query = new URL(request.url()).searchParams;
    expect(query.get('page')).toBe('1');
    reads.push(query.get('status'));
    if (reads.length === 1) return route.fulfill({ status: 403, json: {} });
    if (reads.length === 3) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { data: [{
      id: '10000000-0000-4000-8000-000000000021',
      listing_id: listingId,
      reason_code: 'unsafe_contact',
      reporter_id: 'fixture-private-reporter',
      details: 'fixture-private-details',
      status: query.get('status') ?? 'open',
      created_at: '2026-12-27T06:00:00Z',
    }], total: 1, page: 1, pageSize: 25 } });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/listing-reports');
  const main = page.getByRole('main');
  await expect(main.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(main.getByRole('table')).toHaveCount(0);
  const reload = main.getByRole('button', { name: 'โหลดใหม่' });
  await reload.press('Enter');
  const table = main.getByRole('table');
  await expect(table.getByRole('cell', { name: 'ช่องทางติดต่อไม่ปลอดภัย' })).toBeVisible();
  await expect(table.getByRole('link', { name: 'ดูประกาศที่ถูกรายงาน' })).toHaveAttribute('href', `/admin/classifieds/${listingId}`);
  await expect(table).not.toContainText('fixture-private');
  const picker = main.getByRole('combobox', { name: 'สถานะรายงาน' });
  await picker.selectOption('reviewing');
  await expect(main.getByRole('alert')).toContainText('โหลดข้อมูลไม่ได้');
  await expect(table).toHaveCount(0);
  await reload.press('Enter');
  await expect(picker).toHaveValue('reviewing');
  await expect(table.getByRole('cell', { name: 'กำลังตรวจสอบ' })).toBeVisible();
  expect(reads).toEqual([null, null, 'reviewing', 'reviewing']);
  const reference = table.getByRole('cell', { name: '10000000-0000-4000-8000-000000000021' });
  await verifyPopulatedLayout(page, async label => {
    expect(await reference.evaluate(cell => cell.scrollWidth - cell.clientWidth), label).toBeLessThanOrEqual(1);
  });
});

test('moderation reads the report after an unknown save and blocks a second write when it changed', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000021';
  const initial = '2026-12-27T06:00:00.000Z';
  const persisted = '2026-12-27T06:00:01.000Z';
  let outcome = 'open';
  let writes = 0;
  let statusReads = 0;
  await context.addCookies([
    { name: 'session', value: 'listing-report-moderator-fixture', url: baseURL!, httpOnly: true },
    { name: 'csrf_token', value: 'listing-report-browser-fixture', url: baseURL! },
  ]);
  await page.route('**/v1/marketplace/admin/listing-reports?*', route => route.fulfill({ json: {
    data: [{ id, reason_code: 'duplicate', status: outcome, created_at: initial, updated_at: outcome === 'open' ? initial : persisted }], total: 1,
  } }));
  await page.route(`**/v1/marketplace/admin/listing-reports/${id}`, async route => {
    const request = route.request();
    if (request.method() === 'GET') {
      statusReads++;
      return route.fulfill({ json: { id, status: outcome, updated_at: persisted } });
    }
    expect(request.method()).toBe('PATCH');
    expect(await request.headerValue('x-csrf-token')).toBe('listing-report-browser-fixture');
    expect(request.postDataJSON()).toEqual({ status: 'actioned', expected_status: 'open', expected_updated_at: initial });
    writes++;
    outcome = 'actioned';
    return route.fulfill({ status: 503, json: {} });
  });

  await page.goto('/admin/listing-reports');
  const open = page.getByRole('button', { name: `พิจารณารายงาน ${id}` });
  const form = page.getByRole('form', { name: 'บันทึกผลพิจารณารายงาน' });
  const decision = form.getByRole('combobox', { name: 'ผลพิจารณา' });
  await open.press('Enter');
  await expect(decision).toBeFocused();
  await decision.press('Escape');
  await expect(open).toBeFocused();
  expect(writes).toBe(0);

  await open.press('Enter');
  await decision.selectOption('actioned');
  await verifyPopulatedLayout(page, async () => { await expect(decision).toHaveValue('actioned'); });
  const save = form.getByRole('button', { name: 'ยืนยันผล' });
  await save.press('Enter');
  const check = form.getByRole('button', { name: 'ตรวจสอบสถานะล่าสุด' });
  await expect(check).toBeFocused();
  await expect(form.getByRole('alert')).toContainText('ยังยืนยันผลการบันทึกไม่ได้');
  await expect(save).toBeDisabled();
  expect(statusReads).toBe(0);

  await check.press('Enter');
  await expect(form.getByRole('alert')).toContainText('สถานะล่าสุด: ดำเนินการแล้ว');
  await expect(form.getByRole('alert')).toBeFocused();
  await expect(decision).toHaveValue('actioned');
  await expect(save).toBeDisabled();
  await form.getByRole('button', { name: 'ปิด', exact: true }).press('Enter');
  await expect(page.getByRole('combobox', { name: 'สถานะรายงาน' })).toBeFocused();
  expect(writes).toBe(1);
  expect(statusReads).toBe(1);
});
