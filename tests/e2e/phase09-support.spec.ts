import type { BrowserContext, Page, Request, TestInfo } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('eligible purchased-item review can be cancelled or retried without publishing it', async ({ page, context, baseURL }) => {
  const id = '10000000-0000-4000-8000-000000000005';
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-review-csrf', url: new URL(baseURL!).origin }]);
  let sends = 0;
  await page.route('**/v1/commerce/orders/me**', async route => {
    const request = route.request();
    expect(request.method()).toBe('GET');
    expect(new URL(request.url()).searchParams.get('status')).toBe('completed');
    return route.fulfill({ status: 200, json: { total: 1, data: [{ fromCommerceOrderItemsOrderId: [{ id, product_name_snapshot: 'Fixture purchased item', variant_name_snapshot: 'Standard' }] }] } });
  });
  await page.route('**/v1/support/reviews**', async route => {
    const request = route.request();
    if (request.method() === 'GET') {
      expect(new URL(request.url()).pathname).toContain(id);
      return route.fulfill({ status: 200, json: { total: 0, data: [] } });
    }
    expect(request.method()).toBe('POST');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-review-csrf');
    expect(request.postDataJSON()).toEqual({ orderItemId: id, rating: 4, body: 'Fixture review draft', imageAssetIds: [] });
    if (++sends === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ status: 201, json: { id, status: 'pending' } });
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/reviews');
  await page.getByRole('button', { name: 'Fixture purchased item · Standard' }).click();
  const open = page.getByRole('button', { name: 'เขียนรีวิว' });
  await open.click();
  await page.getByLabel('ข้อความรีวิว').fill('cancel me');
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  expect(sends).toBe(0);
  await open.click();
  const review = page.getByLabel('ข้อความรีวิว');
  await expect(review).toHaveValue('');
  await review.fill('Fixture review draft');
  await page.getByRole('combobox', { name: 'คะแนน' }).selectOption('4');
  await verifyPopulatedLayout(page);
  const submit = page.getByRole('button', { name: 'ส่งรีวิว' });
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('ส่งรีวิวไม่สำเร็จ');
  await expect(review).toHaveValue('Fixture review draft');
  await submit.click();
  await expect(page.getByRole('status').filter({ hasText: 'ส่งรีวิวแล้ว รอทีมงานตรวจสอบ' })).toBeVisible();
  await expect(open).toHaveCount(0);
  await expect(page.getByText('Fixture review draft')).toHaveCount(0);
  expect(sends).toBe(2);
});

async function fixtureSession(request: Request, context: BrowserContext, browserName: string) {
  const cookie = (await request.allHeaders()).cookie;
  if (cookie || browserName !== 'webkit') return cookie ?? '';
  // WebKit's intercepted request metadata can omit cookies from the browser's store.
  return (await context.cookies(request.url())).map(({ name, value }) => `${name}=${value}`).join('; ');
}

async function captureSupportLayout(page: Page, screen: number, testInfo: TestInfo) {
  if (!process.env.PHASE09_CAPTURE_SUPPORT || testInfo.project.name !== 'chromium') return;
  const viewport = page.viewportSize();
  const wasDark = await page.locator('html').evaluate((node) => node.classList.contains('dark'));
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['light', 'dark']) {
      await page.locator('html').evaluate((node, mode) => {
        node.classList.toggle('dark', mode === 'dark');
        node.classList.toggle('light', mode === 'light');
      }, theme);
      await page.screenshot({ path: testInfo.outputPath(`${theme}-${width}-${screen}.png`), animations: 'disabled' });
    }
  }
  await page.locator('html').evaluate((node, dark) => {
    node.classList.toggle('dark', dark);
    node.classList.toggle('light', !dark);
  }, wasDark);
  if (viewport) await page.setViewportSize(viewport);
}

test('customer creates and replies to an owned support ticket with recoverable errors', async ({ page, context, browserName }, testInfo) => {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const id = '00000000-0000-4000-8000-000000000063';
  const updated = '2026-12-26T13:00:00Z';
  const detailPath = `/v1/support/tickets/me/${id}`;
  const categoryId = '00000000-0000-4000-8000-000000000064';
  const subject = 'ปัญหาการใช้งานระบบ';
  const original = 'รายละเอียดปัญหาที่พบ';
  const reply = 'ข้อมูลเพิ่มเติมจากลูกค้า';
  const history = [{ id: 'first', body: original, author_type: 'customer', created_at: updated }];
  const counts = { create: 0, reply: 0, writesWithoutCsrf: 0 };
  let ticketCreated = false;
  let failRead = false;
  let closed = false;

  await context.addCookies([
    { name: 'session', value: 'fixture-customer', url: origin, httpOnly: true },
    { name: 'csrf_token', value: 'fixture-csrf', url: origin },
  ]);
  await page.route('**/v1/support/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type, x-csrf-token',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    const send = (status: number, json: object) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const actual = await request.allHeaders();
    if (!(await fixtureSession(request, context, browserName)).includes('session=fixture-customer')) return send(401, {});
    if (request.method() === 'GET') {
      if (path === '/v1/support/ticket-categories') return send(200, [{ id: categoryId, name: 'บัญชีผู้ใช้' }]);
      if (path === '/v1/support/tickets/me') {
        const query = new URL(request.url()).searchParams.get('q');
        const matches = ticketCreated && (!query || subject.includes(query));
        return send(200, { data: matches ? [{ id, subject, status: 'open', updated_at: updated }] : [], total: Number(matches) });
      }
      if (path === detailPath && ticketCreated) {
        if (failRead) {
          failRead = false;
          return send(503, {});
        }
        return send(200, { id, subject, status: closed ? 'closed' : 'open', fromSupportTicketMessagesTicketId: history });
      }
      return send(404, {});
    }
    if (actual['x-csrf-token'] !== 'fixture-csrf' || actual['content-type'] !== 'application/json') {
      counts.writesWithoutCsrf++;
      return send(403, {});
    }
    if (path === '/v1/support/tickets') {
      expect(request.postDataJSON()).toEqual({ subject, body: original, categoryId });
      if (++counts.create === 1) return send(409, {});
      ticketCreated = true;
      return send(201, { id });
    }
    if (path === `${detailPath}/messages`) {
      expect(request.postDataJSON()).toEqual({ body: reply, attachmentAssetIds: [] });
      if (++counts.reply === 1) return send(409, {});
      history.push({ id: '00000000-0000-4000-8000-000000000065', body: reply, author_type: 'customer', created_at: updated });
      failRead = true;
      return send(201, { id: '00000000-0000-4000-8000-000000000065' });
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/support');
  await expect(page.getByText('ยังไม่มีคำร้อง', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'สร้างคำร้อง', exact: true }).click();
  const subjectField = page.getByLabel('หัวข้อ');
  const detailsField = page.getByLabel('รายละเอียด', { exact: true });
  const categoryField = page.getByLabel('หมวดคำร้อง');
  await expect(categoryField.getByRole('option', { name: 'บัญชีผู้ใช้' })).toHaveCount(1);
  await captureSupportLayout(page, 64, testInfo);
  await categoryField.selectOption(categoryId);
  await subjectField.fill(subject);
  await detailsField.fill(original);
  await expect(subjectField).toHaveValue(subject);
  await page.getByRole('button', { name: 'ส่งคำร้อง' }).click();
  await expect(page.getByRole('alert')).toContainText('ส่งคำร้องไม่สำเร็จ');
  await expect(subjectField).toHaveValue(subject);
  await expect(detailsField).toHaveValue(original);
  await expect(categoryField).toHaveValue(categoryId);
  await page.getByRole('button', { name: 'ส่งคำร้อง' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ส่งคำร้องแล้ว' })).toBeVisible();
  await page.getByRole('link', { name: 'เปิดบทสนทนา' }).click();
  await expect(page.getByRole('heading', { name: subject })).toBeVisible();
  await expect(page.getByText(original, { exact: true })).toBeVisible();
  await verifyPopulatedLayout(page, async () => {
    await expect(page.getByText(original, { exact: true })).toBeVisible();
  });
  const replyField = page.getByLabel('ข้อความตอบกลับ');
  await replyField.fill(reply);
  await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
  await expect(page.getByRole('alert')).toContainText('ส่งข้อความไม่ได้');
  await expect(replyField).toHaveValue(reply);
  await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ส่งข้อความแล้ว' })).toBeVisible();
  await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
  await expect(page.getByText(reply, { exact: true })).toBeVisible();
  await expect(replyField).toHaveValue('');
  await captureSupportLayout(page, 65, testInfo);
  expect(counts).toEqual({ create: 2, reply: 2, writesWithoutCsrf: 0 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  closed = true;
  await page.reload();
  await expect(page.getByText('คำร้องนี้ปิดแล้ว')).toBeVisible();
  await expect(replyField).toHaveCount(0);
  await page.goto('/support');
  await expect(page.getByText(subject, { exact: true })).toBeVisible();
  await captureSupportLayout(page, 63, testInfo);
  await page.getByLabel('ค้นหาหัวข้อ').fill('ไม่มีหัวข้อนี้');
  await page.getByRole('button', { name: 'ค้นหาคำร้อง', exact: true }).click();
  await expect(page.getByText('ไม่พบคำร้องตามคำค้น', { exact: true })).toBeVisible();
  await page.getByLabel('ค้นหาหัวข้อ').fill(subject);
  await page.getByRole('button', { name: 'ค้นหาคำร้อง', exact: true }).click();
  await page.getByRole('link', { name: 'เปิดบทสนทนา' }).click();
  await context.clearCookies();
  await page.reload();
  await expect(page.getByRole('status')).toContainText('เข้าสู่ระบบเพื่อดูคำร้อง');
  await expect(page.getByText(original, { exact: true })).toHaveCount(0);
});

test('admin opens the ticket, cancels and retries a status update, and respects read-only access', async ({ page, context, browserName }, testInfo) => {
  const origin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:3000').origin;
  const id = '00000000-0000-4000-8000-000000000098';
  const path = '/v1/support/admin/tickets';
  const admin = { name: 'session', value: 'fixture-support-agent', url: origin, httpOnly: true };
  const csrf = { name: 'csrf_token', value: 'fixture-csrf', url: origin };
  const ticket = {
    id, subject: 'คำร้องตัวอย่าง', status: 'in_progress', priority: 'normal',
    relatedAssigneeId: { username_normalized: 'support-agent' },
    fromSupportTicketMessagesTicketId: [{ id: 'first', body: 'ข้อมูลจากลูกค้า', author_type: 'customer', created_at: '2026-12-26T13:00:00Z' }],
  };
  let patches = 0;
  let replies = 0;
  await context.addCookies([admin, csrf]);
  await page.route('**/v1/support/admin/tickets**', async (route) => {
    const request = route.request();
    const apiPath = new URL(request.url()).pathname;
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': 'content-type, x-csrf-token',
      'access-control-allow-methods': 'GET, POST, PATCH, OPTIONS',
    };
    const send = (status: number, json: object) => route.fulfill({ status, headers, json });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const actual = await request.allHeaders();
    const canManage = (await fixtureSession(request, context, browserName)).includes('session=fixture-support-agent');
    if (request.method() === 'GET' && apiPath === path) {
      const requestedStatus = new URL(request.url()).searchParams.get('status');
      const matches = !requestedStatus || requestedStatus === ticket.status;
      return send(200, { data: matches ? [ticket] : [], total: Number(matches) });
    }
    if (request.method() === 'GET' && apiPath === `${path}/${id}`) {
      return send(200, { ...ticket, canManage, nextStatuses: ticket.status === 'closed' ? ['open'] : ['resolved', 'closed'] });
    }
    if (!canManage || actual['x-csrf-token'] !== 'fixture-csrf') return send(403, {});
    if (request.method() === 'POST' && apiPath === `${path}/${id}/messages`) {
      expect(request.postDataJSON()).toEqual({ body: 'เจ้าหน้าที่รับเรื่องแล้ว', attachmentAssetIds: [] });
      replies++;
      ticket.fromSupportTicketMessagesTicketId.push({ id: 'reply', body: 'เจ้าหน้าที่รับเรื่องแล้ว', author_type: 'admin', created_at: '2026-12-26T13:01:00Z' });
      return send(201, { id: 'reply' });
    }
    if (request.method() === 'PATCH' && apiPath === `${path}/${id}`) {
      expect(request.postDataJSON()).toEqual({ status: 'closed', reason: 'ลูกค้ายืนยันว่าเรียบร้อยแล้ว' });
      if (++patches === 1) return send(409, {});
      ticket.status = 'closed';
      return send(200, ticket);
    }
    return send(405, {});
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/admin/support');
  await expect(page.getByRole('link', { name: ticket.subject })).toBeVisible();
  await page.getByLabel('สถานะ', { exact: true }).selectOption('closed');
  await expect(page.getByText('ยังไม่มีข้อมูล', { exact: true })).toBeVisible();
  await page.getByLabel('สถานะ', { exact: true }).selectOption('in_progress');
  await expect(page.getByRole('link', { name: ticket.subject })).toBeVisible();
  await verifyPopulatedLayout(page, async () => {
    await expect(page.getByRole('link', { name: ticket.subject })).toBeVisible();
  });
  await captureSupportLayout(page, 98, testInfo);
  await page.getByRole('link', { name: ticket.subject }).click();
  await expect(page.getByRole('heading', { name: ticket.subject })).toBeVisible();
  await expect(page.getByText('ข้อมูลจากลูกค้า', { exact: true })).toBeVisible();
  await verifyPopulatedLayout(page);
  const body = page.getByLabel('ข้อความตอบกลับ');
  await body.fill('เจ้าหน้าที่รับเรื่องแล้ว');
  await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
  await expect(page.getByText('เจ้าหน้าที่รับเรื่องแล้ว', { exact: true })).toBeVisible();
  await expect(body).toHaveValue('');

  const status = page.getByLabel('สถานะใหม่');
  const reason = page.getByLabel('เหตุผล');
  await status.selectOption('closed');
  await reason.fill('ลูกค้ายืนยันว่าเรียบร้อยแล้ว');
  await page.getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(status).toHaveValue('');
  await expect(reason).toHaveValue('');
  expect(patches).toBe(0);

  await status.selectOption('closed');
  await reason.fill('ลูกค้ายืนยันว่าเรียบร้อยแล้ว');
  await page.getByRole('button', { name: 'เปลี่ยนสถานะ' }).click();
  await expect(page.getByRole('alert')).toContainText('บันทึกไม่สำเร็จ');
  await expect(status).toHaveValue('closed');
  await expect(reason).toHaveValue('ลูกค้ายืนยันว่าเรียบร้อยแล้ว');
  await page.getByRole('button', { name: 'เปลี่ยนสถานะ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'เปลี่ยนสถานะแล้ว' })).toBeVisible();
  await expect(body).toHaveCount(0);
  expect(patches).toBe(2);
  expect(replies).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await context.addCookies([{ ...admin, value: 'fixture-support-reader' }]);
  await page.reload();
  await expect(page.getByRole('heading', { name: ticket.subject })).toBeVisible();
  await expect(page.getByRole('button', { name: 'เปลี่ยนสถานะ' })).toHaveCount(0);
  await expect(body).toHaveCount(0);
});

test('admin assignment preserves failed input and requires a fresh assignee after a conflict', async ({ page, context, baseURL }) => {
  const ticketId = '10000000-0000-4000-8000-000000000098';
  const prior = { id: '10000000-0000-4000-8000-000000000076', username_normalized: 'original_staff' };
  const competing = { id: '10000000-0000-4000-8000-000000000077', username_normalized: 'other_staff' };
  const target = { id: '10000000-0000-4000-8000-000000000078', username_normalized: 'target_staff' };
  const explanation = 'ส่งให้เจ้าหน้าที่ที่ดูแลรายการนี้';
  let current = prior;
  let canManage = true;
  const expectedIds: string[] = [];
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-assignment-csrf', url: baseURL! }]);

  await page.route('**/v1/support/admin/ticket-assignees?**', async route => {
    const request = route.request();
    const query = new URL(request.url()).searchParams;
    expect(request.method()).toBe('GET');
    expect(query.get('page')).toBe('1');
    return route.fulfill({ json: { data: query.has('q') ? [target] : [prior, target], page: 1, pageSize: 25, total: query.has('q') ? 1 : 2 } });
  });
  await page.route(`**/v1/support/admin/tickets/${ticketId}`, async route => {
    const request = route.request();
    const send = (status: number, json: object) => route.fulfill({ status, json });
    if (request.method() === 'GET') {
      return send(200, { id: ticketId, subject: 'คำร้องทดสอบการมอบหมาย', status: 'open', priority: 'normal', canManage,
        relatedAssigneeId: current, nextStatuses: ['in_progress', 'closed'], fromSupportTicketMessagesTicketId: [] });
    }
    expect(request.method()).toBe('PATCH');
    expect(await request.headerValue('x-csrf-token')).toBe('fixture-assignment-csrf');
    expect(request.postDataJSON()).toEqual({ assigneeId: target.id, expectedAssigneeId: current.id, reason: explanation });
    expectedIds.push(current.id);
    if (expectedIds.length === 1) return send(503, {});
    if (expectedIds.length === 2) {
      current = competing;
      return send(409, {});
    }
    current = target;
    return send(200, { id: ticketId });
  });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`/admin/support/${ticketId}`);
  const open = page.getByRole('button', { name: 'เปลี่ยนผู้รับผิดชอบ' });
  const form = page.getByRole('form', { name: 'มอบหมายผู้รับผิดชอบ' });
  const search = form.getByLabel('ค้นหาเจ้าหน้าที่');
  const assignee = form.getByLabel('เลือกผู้รับผิดชอบ');
  const reason = form.getByLabel('เหตุผลการมอบหมาย');
  const save = form.getByRole('button', { name: 'บันทึกผู้รับผิดชอบ' });

  await open.click();
  await expect(search).toBeFocused();
  await verifyPopulatedLayout(page);
  await form.getByRole('button', { name: 'ยกเลิกการมอบหมาย' }).click();
  await expect(open).toBeFocused();
  expect(expectedIds).toEqual([]);

  await open.click();
  await search.fill('target');
  await form.getByRole('button', { name: 'ค้นหา', exact: true }).click();
  await assignee.selectOption(target.id);
  await reason.fill(explanation);
  await save.click();
  await expect(page.getByRole('alert')).toContainText('บันทึกไม่สำเร็จ');
  await expect(assignee).toHaveValue(target.id);
  await expect(reason).toHaveValue(explanation);
  await save.click();
  await expect(page.getByRole('alert')).toContainText('คำร้องเปลี่ยนแปลงแล้ว');
  await expect(open).toBeFocused();
  await expect(page.getByText('ผู้รับผิดชอบ other_staff', { exact: false })).toBeVisible();

  await open.click();
  await expect(assignee).toHaveValue(competing.id);
  await expect(reason).toHaveValue(explanation);
  await assignee.selectOption(target.id);
  await save.click();
  await expect(page.getByRole('status').filter({ hasText: 'บันทึกผู้รับผิดชอบแล้ว' })).toBeVisible();
  await expect(page.getByText('ผู้รับผิดชอบ target_staff', { exact: false })).toBeVisible();
  await expect(open).toBeFocused();
  expect(expectedIds).toEqual([prior.id, prior.id, competing.id]);

  canManage = false;
  await page.reload();
  await expect(page.getByRole('heading', { name: 'คำร้องทดสอบการมอบหมาย' })).toBeVisible();
  await expect(open).toHaveCount(0);
});
