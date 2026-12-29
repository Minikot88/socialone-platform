import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const ticketId = '00000000-0000-4000-8000-000000000064';
const ticketPath = '/v1/support/tickets';
const subject = 'ปัญหาการใช้งานระบบ';
const details = 'รายละเอียดปัญหาที่พบ';

test('the ticket form waits for hydration before accepting text or submission', async ({ page }) => {
  let releaseScripts = () => {};
  const scriptsMayLoad = new Promise<void>(resolve => { releaseScripts = resolve; });
  await page.route('**/_nuxt/**', async route => {
    if (route.request().resourceType() === 'script') await scriptsMayLoad;
    return route.continue();
  });
  await page.route('**/v1/support/ticket-categories', route => route.fulfill({ json: [] }));
  await page.goto('/support/new', { waitUntil: 'commit' });
  const subjectField = page.getByLabel('หัวข้อ', { exact: true });
  const submit = page.getByRole('button', { name: 'ส่งคำร้อง', exact: true });
  try {
    await expect(subjectField).toBeDisabled();
    await expect(submit).toBeDisabled();
  } finally {
    releaseScripts();
  }
  await expect(subjectField).toBeEditable();
  await expect(submit).toBeEnabled();
});

async function fillTicket(page: Page, testInfo: TestInfo, statuses: number[], responseGate?: Promise<void>) {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const writes: unknown[] = [];
  const headers = {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type, x-csrf-token',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  };
  await page.route('**/v1/support/**', async route => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'GET' && pathname === '/v1/support/ticket-categories') {
      return route.fulfill({ headers, json: [] });
    }
    if (request.method() === 'POST' && pathname === ticketPath) {
      writes.push(request.postDataJSON());
      await responseGate;
      const status = statuses[writes.length - 1] ?? 409;
      return route.fulfill({ status, headers, json: status === 201 ? { id: ticketId } : {} });
    }
    return route.fulfill({ status: 405, headers, json: {} });
  });
  await page.goto('/support/new');
  await expect(page.getByRole('heading', { name: 'สร้างคำร้อง', exact: true })).toBeVisible();
  await page.getByLabel('หัวข้อ', { exact: true }).fill(subject);
  await page.getByLabel('รายละเอียด', { exact: true }).fill(details);
  return { submit: page.getByRole('button', { name: 'ส่งคำร้อง', exact: true }), writes };
}

test('ticket failure restores keyboard focus and the next Tab reaches retry', async ({ page }, testInfo) => {
  const { submit, writes } = await fillTicket(page, testInfo, [409, 201]);
  await submit.press('Enter');

  const error = page.getByRole('alert').filter({ hasText: 'ส่งคำร้องไม่สำเร็จ' });
  await expect(error).toBeFocused();
  await expect(page.getByLabel('หัวข้อ', { exact: true })).toHaveValue(subject);
  await expect(page.getByLabel('รายละเอียด', { exact: true })).toHaveValue(details);
  await page.keyboard.press('Tab');
  await expect(submit).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'ส่งคำร้องแล้ว' })).toBeVisible();
  expect(writes).toEqual([{ subject, body: details }, { subject, body: details }]);
});

test('keyboard submission focuses the conversation link and describes the successful receipt', async ({ page }, testInfo) => {
  const { submit, writes } = await fillTicket(page, testInfo, [201]);
  await submit.press('Enter');

  await expect(page.getByRole('status').filter({ hasText: 'ส่งคำร้องแล้ว' })).toBeVisible();
  const conversation = page.getByRole('link', { name: 'เปิดบทสนทนา', exact: true });
  await expect(conversation).toBeFocused();
  await expect(conversation).toHaveAccessibleDescription('ส่งคำร้องแล้ว');
  await expect(conversation).toHaveAttribute('href', '/support/' + ticketId);
  expect(writes).toEqual([{ subject, body: details }]);
});

test('ticket session expiry preserves the draft and stops submission until sign-in', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => localStorage.setItem('nuxt-color-mode', 'dark'));
  const { submit, writes } = await fillTicket(page, testInfo, [401]);
  await submit.press('Enter');
  const notice = page.getByRole('alert');
  const signIn = notice.getByRole('link', { name: 'เข้าสู่ระบบ' });
  await expect(signIn).toBeFocused();
  await expect(notice).toHaveCSS('color', 'rgb(255, 176, 163)');
  const target = new URL((await signIn.getAttribute('href'))!, page.url());
  expect(target.origin).toBe(new URL(page.url()).origin);
  expect(target.pathname).toBe('/auth/login');
  expect(target.searchParams.get('returnTo')).toBe('/support/new');
  const subjectField = page.getByLabel('หัวข้อ', { exact: true });
  await expect(subjectField).toHaveValue(subject);
  await expect(page.getByLabel('รายละเอียด', { exact: true })).toHaveValue(details);
  await expect(submit).toBeDisabled();
  await subjectField.press('Enter');
  expect(writes).toEqual([{ subject, body: details }]);
});

test('a delayed ticket receipt leaves focus where the user moved it', async ({ page }, testInfo) => {
  let finishResponse = () => {};
  const responseGate = new Promise<void>(resolve => { finishResponse = resolve; });
  const { submit, writes } = await fillTicket(page, testInfo, [201], responseGate);
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'SocialOne', exact: true });
  try {
    await submit.press('Enter');
    await expect.poll(() => writes.length).toBe(1);
    await breadcrumb.focus();
  } finally {
    finishResponse();
  }
  await expect(page.getByRole('status').filter({ hasText: 'ส่งคำร้องแล้ว' })).toBeVisible();
  await expect(breadcrumb).toBeFocused();
  expect(writes).toEqual([{ subject, body: details }]);
});
