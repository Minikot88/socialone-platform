import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const accountId = '00000000-0000-4000-8000-000000000042';
const couponId = '00000000-0000-4000-8000-000000000092';
const coupon = {
  id: couponId, code: 'FIXTUREPRIVATE', name: 'คูปองทดสอบ', discount_type: 'percent', discount_value: '10',
  currency_code: null, ends_at: '2030-01-01T00:00:00.000Z',
};

test('account coupons require sign-in, recover a failed load, and stay separate from public promotions', async ({ page }) => {
  let account: 'guest' | 'owner' | 'other' = 'guest';
  let fail = false;
  await page.route('**/v1/content/account/promotions', route => {
    if (account === 'guest') return route.fulfill({ status: 401, json: {} });
    if (fail) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: account === 'owner' ? [coupon] : [] });
  });
  await page.route('**/v1/content/promotions', route => route.fulfill({ json: [] }));
  await page.goto('/account/coupons');
  const signIn = page.getByRole('link', { name: 'เข้าสู่ระบบ', exact: true });
  await expect(signIn).toBeVisible();
  expect(new URL((await signIn.getAttribute('href'))!, page.url()).searchParams.get('returnTo')).toBe('/account/coupons');
  account = 'owner';
  fail = true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('โหลดคูปองไม่สำเร็จ');
  fail = false;
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(page.getByText(coupon.code, { exact: true })).toBeVisible();
  await verifyPopulatedLayout(page);
  await page.getByRole('link', { name: 'ดูโปรโมชันสาธารณะ' }).click();
  await expect(page.getByRole('heading', { name: 'โปรโมชันที่เปิดใช้งาน' })).toBeVisible();
  await expect(page.getByText(coupon.code, { exact: true })).toHaveCount(0);
  account = 'other';
  await page.getByRole('link', { name: 'คูปองของฉัน' }).click();
  await expect(page.getByText('ยังไม่มีคูปองสำหรับบัญชีนี้')).toBeVisible();
  await expect(page.getByText(coupon.code, { exact: true })).toHaveCount(0);
});

test('coupon admin creates a draft, cancels editing, retains a rejected edit and retries', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-coupon-csrf', url: baseURL! }]);
  let allowed = false;
  let draft = false;
  let writes = 0;
  let users = [accountId];
  await page.route('**/v1/content/admin/promotions**', async route => {
    const request = route.request();
    const send = (status: number, json: unknown) => route.fulfill({ status, json });
    if (!allowed) return send(403, {});
    if (request.method() === 'GET') return send(200, { total: draft ? 1 : 0, data: draft ? [{ ...coupon, status: 'draft', fromContentPromotionConditionsPromotionId: [{ condition_type: 'customer_segment', condition_value: { user_ids: users } }] }] : [] });
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-coupon-csrf');
    if (request.method() === 'POST') {
      expect(request.postDataJSON()).toMatchObject({ status: 'draft', conditions: [{ condition_type: 'customer_segment', condition_value: { user_ids: [accountId] } }] });
      draft = true;
      return send(201, { id: couponId });
    }
    expect(request.method()).toBe('PATCH');
    expect(new URL(request.url()).pathname).toMatch(new RegExp(`${couponId}/accounts$`));
    expect(request.postDataJSON()).toEqual({ user_ids: [] });
    if (++writes === 1) return send(503, {});
    users = [];
    return send(200, { promotion_id: couponId, account_count: 0 });
  });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/admin/promotions');
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' }).getByRole('button', { name: 'ตั้งค่า' }).press('Enter');
  await expect(page.getByRole('navigation', { name: 'เมนูผู้ดูแล', exact: true }).getByRole('link', { name: 'จัดการกิจกรรมและคูปอง' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('navigation', { name: 'เมนูผู้ดูแลสำหรับมือถือ' }).getByRole('button', { name: 'ตั้งค่า' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('ไม่มีสิทธิ์');
  const create = page.getByRole('button', { name: 'สร้างคูปองเฉพาะบัญชี' });
  await expect(create).toHaveCount(0);
  allowed = true;
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await create.click();
  await expect(page.getByLabel('ชื่อคูปอง')).toBeFocused();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(create).toBeFocused();
  await create.click();
  await page.getByLabel('ชื่อคูปอง').fill(coupon.name);
  await page.getByLabel('รหัสคูปอง').fill(coupon.code);
  await page.getByLabel('ส่วนลด (%)').fill('10');
  await page.getByLabel('วันเริ่มต้น').fill('2029-12-01T00:00');
  await page.getByLabel('วันหมดอายุ').fill('2030-01-01T00:00');
  await page.getByLabel('UUID บัญชีที่ได้รับคูปอง').fill(accountId);
  await page.getByRole('button', { name: 'บันทึกฉบับร่าง' }).click();
  const edit = page.getByRole('button', { name: `แก้ไขบัญชีสำหรับ ${coupon.name}` });
  await expect(edit).toBeVisible();
  await expect(create).toBeFocused();
  await verifyPopulatedLayout(page);
  await edit.click();
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(edit).toBeFocused();
  expect(writes).toBe(0);
  await edit.click();
  const account = page.getByLabel('UUID บัญชีที่ได้รับคูปอง');
  await expect(account).toBeFocused();
  await expect(account).toHaveValue(accountId);
  await account.clear();
  const save = page.getByRole('button', { name: 'บันทึกบัญชี' });
  await save.click();
  await expect(page.getByRole('alert').filter({ hasText: 'บันทึกคูปองไม่สำเร็จ' })).toBeVisible();
  await expect(account).toHaveValue('');
  await expect(account).toBeFocused();
  await save.click();
  await expect(page.getByRole('cell', { name: 'ไม่มีบัญชีในกลุ่ม', exact: true })).toBeVisible();
  await expect(edit).toBeFocused();
  expect(writes).toBe(2);
});
