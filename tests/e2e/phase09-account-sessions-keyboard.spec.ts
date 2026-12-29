import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const sessionsPath = '/v1/users/me/sessions';
const timestamps = { created_at: '2026-12-25T00:00:00Z', expires_at: '2026-12-29T00:00:00Z', last_seen_at: null };

async function openSessions(page: Page, statuses: number[] = [], responseGate?: Promise<void>) {
  let sessions = [
    { ...timestamps, id: 'fixture-current', current: true, auth_strength: 'mfa' },
    { ...timestamps, id: 'fixture-other', current: false, auth_strength: 'password' },
  ];
  const deletes: string[] = [];
  await page.route('**/v1/users/me/sessions**', async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === 'GET' && pathname === sessionsPath) return route.fulfill({ json: sessions });
    if (request.method() === 'DELETE' && pathname === sessionsPath + '/fixture-other') {
      deletes.push(pathname);
      await responseGate;
      const status = statuses[deletes.length - 1] ?? 405;
      if (status === 200) sessions = sessions.filter(session => session.current);
      return route.fulfill({ status, json: status === 200 ? { revoked: true } : {} });
    }
    return route.fulfill({ status: 405, json: {} });
  });

  await page.goto('/account/sessions');
  const heading = page.getByRole('heading', { name: 'เซสชันที่ใช้งาน', exact: true });
  const current = page.getByRole('button', { name: 'เพิกถอนเซสชันปัจจุบัน' });
  const other = page.getByRole('button', { name: 'เพิกถอนเซสชัน 2' });
  const cancel = page.getByRole('button', { name: 'ยกเลิก', exact: true });
  const confirm = page.getByRole('button', { name: 'ยืนยันเพิกถอน', exact: true });
  await expect(other).toBeVisible();
  return { heading, current, other, cancel, confirm, deletes };
}

test('session confirmation focuses Cancel and Escape returns to the same row without a write', async ({ page }) => {
  const { current, other, cancel, confirm, deletes } = await openSessions(page);
  await other.press('Enter');
  await expect(cancel).toBeFocused();
  await expect(confirm).toHaveAccessibleDescription('เพิกถอนเซสชันนี้หรือไม่');
  await page.keyboard.press('Escape');
  await expect(other).toBeFocused();
  await expect(confirm).toHaveCount(0);

  await current.press('Enter');
  await expect(cancel).toBeFocused();
  await expect(confirm).toHaveAccessibleDescription('การเพิกถอนครั้งนี้จะออกจากบัญชี');
  await page.keyboard.press('Enter');
  await expect(current).toBeFocused();
  expect(deletes).toEqual([]);
});

test('failed revocation returns keyboard focus to retry and successful removal focuses the heading', async ({ page }) => {
  const { heading, other, confirm, deletes } = await openSessions(page, [503, 200]);
  await other.press('Enter');
  await confirm.press('Enter');

  await expect(page.getByRole('alert')).toContainText('เพิกถอนเซสชันไม่สำเร็จ');
  await expect(confirm).toBeFocused();
  await expect(confirm).toHaveAccessibleDescription(/เพิกถอนเซสชันไม่สำเร็จ/);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'เพิกถอนเซสชันแล้ว' })).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(other).toHaveCount(0);
  expect(deletes).toEqual(Array(2).fill(sessionsPath + '/fixture-other'));
});

test('revocation completion preserves focus deliberately moved during the request', async ({ page }) => {
  let finishResponse = () => {};
  const responseGate = new Promise<void>(resolve => { finishResponse = resolve; });
  const { other, confirm, deletes } = await openSessions(page, [200], responseGate);
  const breadcrumbLink = page.getByRole('navigation', { name: 'Breadcrumb', exact: true })
    .getByRole('link', { name: 'SocialOne', exact: true });
  try {
    await other.press('Enter');
    await confirm.press('Enter');
    await expect.poll(() => deletes.length).toBe(1);
    await breadcrumbLink.focus();
    await expect(breadcrumbLink).toBeFocused();
  } finally {
    finishResponse();
  }
  await expect(page.getByRole('status').filter({ hasText: 'เพิกถอนเซสชันแล้ว' })).toBeVisible();
  await expect(breadcrumbLink).toBeFocused();
  expect(deletes).toEqual([sessionsPath + '/fixture-other']);
});
