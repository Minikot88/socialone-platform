import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const created = '2026-12-25T12:00:00.000Z';
type Notice = { id: string; title: string; body: string; read_at: string | null; created_at: string };
const notice = (id: string, read: boolean): Notice => ({
  id, title: 'Fixture ' + id, body: 'Synthetic notice', read_at: read ? created : null, created_at: created,
});

async function mockInbox(page: Page, origin: string, initial: Notice[], options: { countFails?: boolean; ambiguousAll?: boolean } = {}) {
  const items = initial.map(item => ({ ...item }));
  const writes: string[] = [];
  const reads: string[] = [];
  await page.route('**/v1/notifications**', async route => {
    const request = route.request(), url = new URL(request.url());
    const headers = {
      'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type,x-csrf-token',
    };
    const send = (status: number, json: unknown) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (request.method() === 'GET') {
      reads.push(url.pathname);
      if (url.pathname === '/v1/notifications/unread-count') {
        return options.countFails ? send(503, {}) : send(200, { count: items.filter(item => !item.read_at).length });
      }
      if (url.pathname === '/v1/notifications') {
        const pageNumber = Number(url.searchParams.get('page') ?? 1);
        const size = Number(url.searchParams.get('pageSize') ?? 50);
        return send(200, { data: items.slice((pageNumber - 1) * size, pageNumber * size), total: items.length });
      }
    }
    if (request.method() === 'POST') {
      writes.push(url.pathname);
      if (url.pathname === '/v1/notifications/read-all') {
        const updated = items.filter(item => !item.read_at).length;
        items.forEach(item => { item.read_at = created; });
        return options.ambiguousAll ? send(503, {}) : send(201, { updated });
      }
      const id = url.pathname.match(/^\/v1\/notifications\/([^/]+)\/read$/)?.[1];
      const item = items.find(entry => entry.id === id);
      if (item) { item.read_at = created; return send(201, { id, read: true }); }
    }
    return send(404, {});
  });
  return { writes, reads };
}

test('mark read and mark all reconcile the unread count and hide completed actions', async ({ page, baseURL }) => {
  const { writes, reads } = await mockInbox(page, new URL(baseURL!).origin, [notice('first', false), notice('second', false)]);
  await page.goto('/notifications');
  const first = page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้ว: Fixture first' });
  const all = page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด' });
  await expect(first).toBeVisible();
  await first.press('Enter');
  await expect(first).toHaveCount(0);
  await expect(all).toBeVisible();
  await expect(all).toBeEnabled();
  await all.press('Enter');
  await expect(all).toHaveCount(0);
  await expect(page.getByRole('button', { name: /ทำเครื่องหมายว่าอ่านแล้ว:/ })).toHaveCount(0);
  expect(writes).toEqual(['/v1/notifications/first/read', '/v1/notifications/read-all']);
  expect(reads.filter(path => path === '/v1/notifications/unread-count')).toHaveLength(3);
});

test('mark all remains available for unread items on another page and reconciles an ambiguous response', async ({ page, baseURL }) => {
  const initial = [...Array.from({ length: 50 }, (_, i) => notice('read-' + i, true)), notice('later', false)];
  const { writes, reads } = await mockInbox(page, new URL(baseURL!).origin, initial, { ambiguousAll: true });
  await page.goto('/notifications');
  await expect(page.getByText('Fixture read-0', { exact: true })).toBeVisible();
  const all = page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด' });
  await expect(all).toBeVisible();
  await all.press('Enter');
  await expect(page.getByRole('alert')).toContainText('อัปเดตสถานะการอ่านไม่สำเร็จ');
  await expect(all).toHaveCount(0);
  await page.getByRole('button', { name: 'ถัดไป' }).click();
  await expect(page.getByText('Fixture later', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้ว: Fixture later' })).toHaveCount(0);
  expect(writes).toEqual(['/v1/notifications/read-all']);
  expect(reads.filter(path => path === '/v1/notifications/unread-count').length).toBeGreaterThanOrEqual(3);
});

test('a failed count uses only visible unread evidence for mark all', async ({ page, baseURL }) => {
  const { writes } = await mockInbox(page, new URL(baseURL!).origin, [notice('first', true)], { countFails: true });
  await page.goto('/notifications');
  await expect(page.getByText('Fixture first', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ทำเครื่องหมายว่าอ่านแล้วทั้งหมด' })).toHaveCount(0);
  expect(writes).toEqual([]);
});
