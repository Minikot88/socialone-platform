import { test, expect } from './phase09-browser-audit';

const a = '00000000-0000-4000-8000-000000000091';
const b = '00000000-0000-4000-8000-000000000092';
test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'csrf_token', value: 'fixture-csrf', url: new URL(baseURL!).origin }]);
  await page.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin === new URL(baseURL!).origin && !u.pathname.startsWith('/v1/')) return route.continue();
    return route.abort();
  });
});
function ticket(id: string) {
  return { id, subject: id === a ? 'Fixture A' : 'Fixture B', status: 'open', fromSupportTicketMessagesTicketId: [] };
}
for (const status of [401, 403]) {
  test('reply denial '+status+' removes protected conversation', async ({ page }) => {
    let posts = 0;
    await page.route('**/v1/support/tickets/me/**', async route => {
      if (route.request().method() === 'GET') return route.fulfill({ json: ticket(a) });
      posts++; return route.fulfill({ status, json: {} });
    });
    await page.goto('/support/'+a);
    await expect(page.getByRole('heading', { name: 'Fixture A' })).toBeVisible();
    await page.getByLabel('ข้อความตอบกลับ').fill('Fixture reply');
    await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Fixture A' })).toHaveCount(0);
    await expect(page.getByLabel('ข้อความตอบกลับ')).toHaveCount(0);
    expect(posts).toBe(1);
  });
}
test('late reply cannot clear a newer draft after A B A', async ({ page }) => {
  let release!: () => void, started!: () => void;
  const held = new Promise<void>(r => release = r);
  const received = new Promise<void>(r => started = r);
  await page.route('**/v1/support/tickets/me/**', async route => {
    const url = route.request().url();
    if (route.request().method() === 'GET') return route.fulfill({ json: ticket(url.includes(b) ? b : a) });
    started(); await held; return route.fulfill({ json: { id: b } });
  });
  await page.goto('/support/'+a);
  await expect(page.getByRole('heading', { name: 'Fixture A' })).toBeVisible();
  await page.getByLabel('ข้อความตอบกลับ').fill('Old draft');
  await page.getByRole('button', { name: 'ส่งข้อความ' }).click();
  await received;
  async function go(id: string) {
    await page.evaluate(async target => {
      const root = document.querySelector('#__nuxt') as any;
      await root.__vue_app__.config.globalProperties.$router.push('/support/'+target);
    }, id);
  }
  await go(b);
  await expect(page.getByRole('heading', { name: 'Fixture B' })).toBeVisible();
  await go(a);
  await expect(page.getByRole('heading', { name: 'Fixture A' })).toBeVisible();
  await page.getByLabel('ข้อความตอบกลับ').fill('New draft');
  const response = page.waitForResponse(r => r.request().method() === 'POST');
  release(); await response;
  await expect(page.getByLabel('ข้อความตอบกลับ')).toHaveValue('New draft');
  await expect(page.getByRole('button', { name: 'ส่งข้อความ' })).toBeEnabled();
});
