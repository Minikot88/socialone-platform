import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const accountId = '00000000-0000-4000-8000-000000000001';
const originalTierId = '00000000-0000-4000-8000-000000000002';
const targetTierId = '00000000-0000-4000-8000-000000000003';
const updatedTierId = '00000000-0000-4000-8000-000000000004';
const basePath = '/v1/memberships/admin/loyalty';
const qualificationPath = `${basePath}/accounts/${accountId}/tiers/${targetTierId}/qualification`;

test('admin edits a tier and refreshes qualification after a conflicting assignment', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-loyalty-csrf', url: baseURL! }]);
  const rule = { policy: 'manual_balance_points_v1', minimum_points: '1500' };
  const target = { id: targetTierId, code: 'GOLD', name: 'ระดับทดสอบ', rank: 2, status: 'active', qualification_rules: rule, benefits: {} };
  const program = {
    id: 'fixture-program', code: 'FIXTURE', name: 'โปรแกรมทดสอบ', status: 'active', qualification_enabled: false, rewards_enabled: false,
    _count: { fromDigitalLoyaltyAccountsProgramId: 1 }, fromDigitalLoyaltyTiersProgramId: [target],
  };
  let currentTierId = originalTierId;
  let editRequests = 0;
  const assignments: string[] = [];
  const preview = (eligible: boolean, reason: string) => ({ accountId, tierId: targetTierId, currentTierId, eligible, reason });

  await page.route('**/v1/memberships/admin/loyalty/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    if (request.method() === 'GET') {
      if (path === `${basePath}/programs`) return send(200, [program]);
      if (path === qualificationPath) return send(200, program.qualification_enabled ? preview(true, 'qualified') : preview(false, 'qualification_disabled'));
    }
    expect(request.method()).toBe('PATCH');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-loyalty-csrf');
    if (path === `${basePath}/tiers/${targetTierId}`) {
      expect(request.postDataJSON()).toEqual({ rank: 3 });
      if (++editRequests === 1) return send(503, {});
      target.rank = 3;
      return send(200, target);
    }
    if (path === `${basePath}/programs/${program.id}`) {
      expect(request.postDataJSON()).toEqual({ qualification_enabled: true });
      program.qualification_enabled = true;
      return send(200, program);
    }
    expect(path).toBe(qualificationPath);
    expect(request.postDataJSON()).toEqual({ expected_current_tier_id: currentTierId });
    assignments.push(currentTierId);
    if (assignments.length === 1) {
      currentTierId = updatedTierId;
      return send(409, {});
    }
    currentTierId = targetTierId;
    return send(200, { ...preview(true, 'qualified'), changed: true });
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/loyalty');
  const edit = page.getByRole('button', { name: 'แก้ไขระดับ ระดับทดสอบ' });
  await expect(edit).toBeVisible();
  await verifyPopulatedLayout(page);
  await edit.click();
  const editor = page.getByRole('form', { name: 'แก้ไขระดับ ระดับทดสอบ' });
  await expect(editor.getByLabel('ชื่อ', { exact: true })).toBeFocused();
  await editor.getByLabel('ลำดับ', { exact: true }).fill('3');
  const save = editor.getByRole('button', { name: 'บันทึกระดับ' });
  page.once('dialog', dialog => dialog.dismiss());
  await save.click();
  expect(editRequests).toBe(0);
  page.once('dialog', dialog => dialog.accept());
  await save.click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(editor.getByLabel('ลำดับ', { exact: true })).toHaveValue('3');
  await expect(editor.getByLabel('Qualification rules JSON')).toHaveValue(JSON.stringify(rule, null, 2));
  page.once('dialog', dialog => dialog.accept());
  await save.click();
  await expect(editor).toHaveCount(0);
  await expect(edit).toBeFocused();
  expect(editRequests).toBe(2);

  await page.getByLabel('UUID บัญชี Loyalty').fill(accountId);
  await page.getByLabel('ระดับเป้าหมาย').selectOption(targetTierId);
  const inspect = page.getByRole('button', { name: 'ตรวจคุณสมบัติ', exact: true });
  const assign = page.getByRole('button', { name: 'ยืนยันกำหนดระดับ' });
  await inspect.click();
  await expect(page.getByText('โปรแกรมยังไม่เปิดการตรวจคุณสมบัติ')).toBeVisible();
  await expect(assign).toBeDisabled();
  const enable = page.getByRole('checkbox', { name: 'Qualification' });
  page.once('dialog', dialog => dialog.accept());
  await enable.click();
  await expect(enable).toBeChecked();
  await inspect.click();
  await expect(assign).toBeEnabled();
  page.once('dialog', dialog => dialog.accept());
  await assign.click();
  await expect(page.getByRole('alert')).toContainText('ข้อมูลขัดแย้ง');
  await expect(assign).toBeDisabled();
  await inspect.click();
  await expect(assign).toBeEnabled();
  page.once('dialog', dialog => dialog.accept());
  await assign.click();
  await expect(page.getByText('กำหนดระดับสมาชิกแล้ว')).toBeVisible();
  await expect(assign).toBeDisabled();
  expect(assignments).toEqual([originalTierId, updatedTierId]);
});
