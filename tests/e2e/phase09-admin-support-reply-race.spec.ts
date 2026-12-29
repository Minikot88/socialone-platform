import { expect, test } from './phase09-browser-audit';

test('Admin support ignores a late reply after A to B to A navigation', async ({ page, context, baseURL }) => {
  const a = '00000000-0000-4000-8000-000000000091';
  const b = '00000000-0000-4000-8000-000000000092';
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-csrf', url: new URL(baseURL!).origin }]);
  let release!: () => void;
  let started!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const received = new Promise<void>(resolve => { started = resolve; });
  await page.route('**/v1/support/admin/tickets/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const id = path.includes(b) ? b : a;
    if (request.method() === 'GET') return route.fulfill({ json: {
      id, subject: id === a ? 'Fixture A' : 'Fixture B', status: 'open', priority: 'normal',
      canManage: true, nextStatuses: [], relatedAssigneeId: null, fromSupportTicketMessagesTicketId: [],
    } });
    expect(request.method()).toBe('POST');
    started();
    await held;
    return route.fulfill({ status: 503, json: {} });
  });
  await page.goto('/admin/support/' + a);
  const body = page.getByLabel('ข้อความตอบกลับ');
  await body.fill('Old draft');
  await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
  await received;
  await page.waitForFunction(() => Boolean((document.querySelector('#__nuxt') as Element & { __vue_app__?: unknown })?.__vue_app__));
  async function navigate(id: string) {
    await page.evaluate(async target => {
      const root = document.querySelector('#__nuxt') as Element & {
        __vue_app__: { config: { globalProperties: { $router: { push(path: string): Promise<unknown> } } } };
      };
      await root.__vue_app__.config.globalProperties.$router.push('/admin/support/' + target);
    }, id);
  }
  await navigate(b);
  await expect(page.getByRole('heading', { name: 'Fixture B' })).toBeVisible();
  await navigate(a);
  await expect(page.getByRole('heading', { name: 'Fixture A' })).toBeVisible();
  await body.fill('New draft');
  const response = page.waitForResponse(response => response.request().method() === 'POST' && response.url().includes(a));
  release();
  await response;
  await expect(body).toHaveValue('New draft');
  await expect(page.getByRole('button', { name: 'ส่งข้อความ' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'ตรวจสอบบทสนทนาล่าสุด' })).toHaveCount(0);
});
