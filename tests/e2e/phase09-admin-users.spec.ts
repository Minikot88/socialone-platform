import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('member status editing respects permission and supports cancel and retries', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL ?? 'http://127.0.0.1:3000').origin;
  await context.addCookies([
    { name: 'session', value: 'fixture-admin', url: origin, httpOnly: true },
    { name: 'csrf_token', value: 'fixture-csrf', url: origin },
  ]);
  const member = { id: 'fixture-member', username_normalized: 'fixture-user', email_normalized: 'fixture@example.test', status: 'active', email_verified_at: '2026-12-26T12:00:00Z', created_at: '2026-12-26T12:00:00Z' };
  let readStatus = 401;
  let canUpdateStatus = false;
  let writes = 0;
  await page.route('**/v1/admin/users**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (request.method() === 'GET' && path.endsWith('/admin/users')) {
      if (readStatus !== 200) return send(readStatus, {});
      return send(200, { data: [member], total: 1, page: 1, pageSize: 25, canUpdateStatus });
    }
    if (request.method() === 'PATCH' && path.endsWith('/fixture-member/status')) {
      expect(await request.headerValue('x-csrf-token')).toBe('fixture-csrf');
      expect(request.postDataJSON()).toEqual({ status: 'suspended', reason: 'ทดสอบสถานะสมาชิก' });
      writes++;
      if (writes === 1) return send(403, {});
      if (writes === 2) return send(503, {});
      member.status = 'suspended';
      return send(200, member);
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/admin/users');
  await expect(page.getByRole('alert')).toContainText('เข้าสู่ระบบ');
  readStatus = 403;
  await page.getByRole('button', { name: 'โหลดใหม่' }).click();
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  readStatus = 200;
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  const row = page.getByRole('row', { name: /fixture-user/u });
  const change = row.getByRole('button', { name: 'เปลี่ยนสถานะ fixture-user' });
  await expect(row).toBeVisible();
  await expect(change).toHaveCount(0);
  canUpdateStatus = true;
  await page.getByRole('button', { name: 'โหลดใหม่' }).click();
  await expect(change).toBeVisible();
  await verifyPopulatedLayout(page);
  await change.click();
  const form = page.getByRole('form', { name: 'เปลี่ยนสถานะสมาชิก' });
  const status = form.getByLabel('สถานะใหม่');
  const reason = form.getByLabel('เหตุผล');
  const save = form.getByRole('button', { name: 'บันทึกสถานะ' });
  await expect(status).toBeFocused();
  await status.selectOption('suspended');
  await reason.fill('ยกเลิกการแก้ไข');
  await form.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(change).toBeFocused();
  expect(writes).toBe(0);
  await change.click();
  await status.selectOption('suspended');
  await reason.fill('ทดสอบสถานะสมาชิก');
  await save.click();
  await expect(form.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  await expect(reason).toHaveValue('ทดสอบสถานะสมาชิก');
  await save.click();
  await expect(form.getByRole('alert')).toContainText('บันทึกสถานะไม่สำเร็จ');
  await expect(status).toHaveValue('suspended');
  await save.click();
  await expect(page.getByRole('status')).toContainText('บันทึกสถานะสมาชิกแล้ว');
  await expect(row).toContainText('suspended');
  expect(writes).toBe(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
