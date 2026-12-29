import { expect, test } from './phase09-browser-audit';

test('affiliate partner programs show the API channel and keep the full unpaged list on retry', async ({ page }) => {
  const programs = Array.from({ length: 26 }, (_, index) => ({
    id: 'fixture-program-' + (index + 1),
    name: 'Fixture store ' + (index + 1),
    code: 'FIXTURE-' + (index + 1),
    network: index === 25 ? 'Fixture storefront channel' : 'Fixture affiliate network',
    status: index === 25 ? 'suspended' : 'inactive',
    terms_url: null,
  }));
  const reads: string[] = [];
  await page.route('**/v1/digital/admin/affiliate-programs**', route => {
    const request = route.request();
    const target = new URL(request.url());
    reads.push(request.method() + ' ' + target.pathname + target.search);
    return reads.length === 1 ? route.fulfill({ status: 403, json: {} }) : route.fulfill({ json: programs });
  });

  await page.goto('/admin/partners');
  const screen = page.locator('[data-v49-screen-id="86"]');
  await expect(screen.getByRole('heading', { name: 'จัดการพันธมิตรและร้านค้า' })).toBeVisible();
  await expect(screen.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(screen.getByRole('table').getByRole('columnheader', { name: 'ช่องทาง' })).toBeVisible();
  await expect(screen.getByRole('cell', { name: 'Fixture store 26' })).toHaveCount(0);
  await screen.getByRole('button', { name: 'โหลดใหม่' }).press('Enter');

  const table = screen.getByRole('table');
  await expect(table.getByRole('columnheader')).toHaveText(['ร้านค้า/โปรแกรม', 'รหัส', 'ช่องทาง', 'สถานะ', 'จัดการ']);
  const rows = table.getByRole('row').filter({ has: page.getByRole('cell') });
  await expect(rows).toHaveCount(26);
  for (const name of ['Fixture store 26', 'FIXTURE-26', 'Fixture storefront channel', 'suspended']) {
    await expect(rows.last().getByRole('cell', { name, exact: true })).toBeVisible();
  }
  await expect(screen.getByRole('navigation', { name: 'แบ่งหน้า' })).toHaveCount(0);
  expect(reads).toEqual(['GET /v1/digital/admin/affiliate-programs', 'GET /v1/digital/admin/affiliate-programs']);
});
