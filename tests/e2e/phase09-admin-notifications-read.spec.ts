import { expect, test } from './phase09-browser-audit';

test('Admin #97 reads delivery and template pages and removes the editor on denial', async ({ page, baseURL }) => {
  const headers = { 'access-control-allow-origin': new URL(baseURL!).origin, 'access-control-allow-credentials': 'true' };
  const reads: string[] = [];
  let denyTemplates = false;
  await page.route('**/v1/notifications/admin/**', route => {
    const req = route.request(), url = new URL(req.url());
    expect(req.method()).toBe('GET');
    reads.push(url.pathname + ':' + url.searchParams.get('page'));
    if (url.pathname.endsWith('/deliveries')) return route.fulfill({ headers, json: {
      data: [{ id: 'delivery', channel: 'in_app', status: 'sent', created_at: '2026-12-28T00:00:00Z', relatedNotificationId: { notification_type: 'fixture_type' } }], total: 1, page: 1, pageSize: 25,
    } });
    expect(url.pathname).toBe('/v1/notifications/admin/templates');
    if (denyTemplates) return route.fulfill({ headers, status: 403, json: {} });
    return route.fulfill({ headers, json: {
      data: [{ id: 'template', template_key: 'fixture.type', channel: 'in_app', locale: 'th-TH', version: 1, status: 'draft', updated_at: '2026-12-28T00:00:00Z' }], total: 26, page: Number(url.searchParams.get('page')), pageSize: 25,
    } });
  });
  await page.goto('/admin/notifications');
  const screen = page.locator('[data-v49-screen-id="97"]');
  await expect(screen.getByRole('table', { name: 'ประวัติการส่ง' })).toContainText('fixture_type');
  await expect(screen.getByRole('table', { name: 'แม่แบบการแจ้งเตือน' })).toContainText('fixture.type');
  await expect(screen.getByRole('form', { name: 'สร้างเวอร์ชันแม่แบบ' })).toBeVisible();
  denyTemplates = true;
  await screen.getByRole('navigation', { name: 'แบ่งหน้าแม่แบบ' }).getByRole('button', { name: 'ถัดไป' }).press('Enter');
  await expect(screen.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(screen.getByRole('form', { name: 'สร้างเวอร์ชันแม่แบบ' })).toHaveCount(0);
  await expect(screen.getByText('fixture.type')).toHaveCount(0);
  expect(reads).toContain('/v1/notifications/admin/templates:2');
});
