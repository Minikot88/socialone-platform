import type { Page } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

const hiddenData = 'fixture-sensitive-diagnostics';
const liveButtonLabel = 'ตรวจยอด Provider ตอนนี้';
const providers = ['rexzy', 'ads4u', 'byshop'] as const;
type Provider = typeof providers[number];
type Resource = 'balances' | 'live-balance';
type FixtureResponse = { status?: number; json: unknown };

function history(provider: Provider) {
  return { total: 1, page: 1, pageSize: 25, data: [{
    id: `${provider}-historic-snapshot`, balance_numeric: '21.30', currency_code: 'THB',
    observed_at: '2026-12-26T10:00:00.000Z',
  }] };
}

const byshopAmount = '410326789012345678901234567890123456789012345678901234567890123456789012345678901234567890.005';
const readings: Record<Provider, unknown> = {
  rexzy: { balance: 751.25, currency: 'THB' },
  ads4u: { balance: '744.005', currency: 'USD' },
  byshop: { money: byshopAmount },
};
function live(provider: Provider) {
  return { provider, data_written: false, data: { ...readings[provider] as object, hiddenData } };
}

async function providerFixture(
  page: Page,
  baseURL: string,
  responder: (provider: Provider, resource: Resource) => FixtureResponse | Promise<FixtureResponse>,
) {
  const calls: string[] = [];
  const unexpected: string[] = [];
  await page.addInitScript(() => {
    const browserFetch = window.fetch;
    window.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : input, location.href);
      if (url.pathname.startsWith('/v1/admin/providers/') && init?.credentials !== 'include') {
        throw new Error('Provider API reads must include the browser session');
      }
      if (url.pathname.endsWith('/live-balance') && (init?.cache !== 'no-store' || !init.signal)) {
        throw new Error('Live provider balance requires an abortable, uncached request');
      }
      return browserFetch(input, init);
    };
  });
  await page.route('**/v1/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const match = url.pathname.match(/^\/v1\/admin\/providers\/(rexzy|ads4u|byshop)\/(balances|live-balance)$/u);
    if (request.method() !== 'GET' || url.origin !== baseURL || !match) {
      unexpected.push(`${request.method()} ${url.pathname}`);
      return route.fulfill({ status: 405, json: {} });
    }
    if (match[2] === 'live-balance') expect(url.search).toBe('');
    else expect(url.searchParams.get('page')).toBe('1');
    calls.push(`${match[1]}:${match[2]}`);
    const response = await responder(match[1] as Provider, match[2] as Resource);
    await route.fulfill(response).catch(error => {
      if (match[2] !== 'live-balance' || !/already handled|request.*cancell?ed|target.*closed|Invalid InterceptionId|Fetch\.fulfillRequest/i.test(String(error))) throw error;
    });
  });
  return { calls, unexpected, liveCalls: () => calls.filter(call => call.endsWith(':live-balance')) };
}

test('manual read shows provider-specific values separately from history and handles retry', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  let mode: 'unavailable' | 'wrong-provider' | 'valid' = 'unavailable';
  const fixture = await providerFixture(page, baseURL!, (provider, resource) => {
    if (resource === 'balances') return { json: history(provider) };
    if (mode === 'unavailable') return { status: 503, json: { message: hiddenData } };
    if (mode === 'wrong-provider') return { json: live('ads4u') };
    return { json: live(provider) };
  });

  await page.goto('/admin/provider-balances');
  const button = page.getByRole('button', { name: liveButtonLabel });
  const panel = page.getByRole('region', { name: /^ตรวจยอด (Rexzy|ADS4U|BYShop) ล่าสุด$/u });
  const snapshot = page.getByRole('table').getByRole('cell', { name: '21.30', exact: true });
  await expect(snapshot).toBeVisible();
  expect(fixture.calls).toEqual(['rexzy:balances']);
  await expect(button).toBeVisible();

  await button.focus();
  await page.keyboard.press('Enter');
  const retryError = panel.getByRole('alert');
  await expect(retryError).toContainText('ตรวจยอด Provider ไม่สำเร็จ');
  await expect(retryError).toBeFocused();
  await expect(snapshot).toBeVisible();

  mode = 'wrong-provider';
  await button.click();
  await expect.poll(fixture.liveCalls).toHaveLength(2);
  await expect(retryError).toBeVisible();
  await expect(panel).not.toContainText('744.005');

  mode = 'valid';
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(panel.getByRole('status')).toContainText(/751\.25\s+THB/u);
  await expect(panel.getByRole('status')).toBeFocused();
  await expect(snapshot).toBeVisible();
  await expect(page.getByRole('table')).not.toContainText('751.25');

  const select = page.getByLabel('Provider', { exact: true });
  for (const provider of ['ads4u', 'byshop'] as const) {
    const previousCalls = fixture.liveCalls().length;
    await select.selectOption(provider);
    await expect(page).toHaveURL(new RegExp(`provider=${provider}$`));
    await expect(page.getByRole('heading', { name: provider === 'ads4u' ? 'ตรวจยอด ADS4U ล่าสุด' : 'ตรวจยอด BYShop ล่าสุด' })).toBeVisible();
    await expect(panel.getByRole('status')).toHaveCount(0);
    expect(fixture.liveCalls()).toHaveLength(previousCalls);
    await button.click();
    const result = panel.getByRole('status');
    if (provider === 'ads4u') {
      await expect(result).toContainText(/744\.005\s+USD/u);
    } else {
      await expect(result).toContainText(byshopAmount);
      await expect(result).toContainText('ไม่ระบุสกุลเงิน');
      await expect(result).not.toContainText(/THB|USD/u);
    }
    await expect(snapshot).toBeVisible();
  }

  await verifyPopulatedLayout(page, async (label) => {
    await expect(panel.getByRole('status'), label).toContainText(byshopAmount);
    const size = await panel.getByRole('status').evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth }));
    expect(size.scroll, label).toBeLessThanOrEqual(size.width + 1);
  });
  await expect(page.locator('main')).not.toContainText(hiddenData);
  expect(fixture.liveCalls()).toEqual(['rexzy:live-balance', 'rexzy:live-balance', 'rexzy:live-balance', 'ads4u:live-balance', 'byshop:live-balance']);
  expect(fixture.unexpected).toEqual([]);
});

test('explicitly disabled provider keeps guarded history without a live balance action', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  const fixture = await providerFixture(page, baseURL!, (provider, resource) => {
    if (resource !== 'balances') throw new Error('Disabled provider must not trigger a live request');
    const response = history(provider);
    response.data[0]!.balance_numeric = provider === 'byshop' ? '55.20' : '21.30';
    return { json: { ...response, live_read_enabled: provider !== 'byshop' } };
  });

  await page.goto('/admin/provider-balances?provider=byshop');
  const disabled = page.getByRole('status', { name: 'การอ่านยอดล่าสุดปิดอยู่' });
  const button = page.getByRole('button', { name: liveButtonLabel });
  const historyTable = page.getByRole('table');
  await expect(disabled).toBeVisible();
  await expect(historyTable).toContainText('55.20');
  await expect(button).toHaveCount(0);

  const select = page.getByLabel('Provider', { exact: true });
  await select.selectOption('ads4u');
  await expect(button).toBeVisible();
  await expect(disabled).toHaveCount(0);
  await expect(historyTable).toContainText('21.30');
  await select.selectOption('byshop');
  await expect(disabled).toBeVisible();
  await expect(historyTable).toContainText('55.20');
  await expect(button).toHaveCount(0);

  expect(fixture.calls).toEqual(['byshop:balances', 'ads4u:balances', 'byshop:balances']);
  expect(fixture.liveCalls()).toEqual([]);
  expect(fixture.unexpected).toEqual([]);
});

test('history denies guest/member before enabling any live read', async ({ page, context, baseURL }) => {
  let deniedStatus: 401 | 403 = 401;
  const fixture = await providerFixture(page, baseURL!, (_, resource) => {
    if (resource !== 'balances') throw new Error('Live request on denied history');
    return { status: deniedStatus, json: { message: hiddenData } };
  });
  await page.goto('/admin/provider-balances');
  const alert = page.getByRole('alert');
  const button = page.getByRole('button', { name: liveButtonLabel });
  await expect(alert).toContainText('เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล');
  await expect(button).toHaveCount(0);

  await context.addCookies([{ name: 'session', value: 'fixture-member', url: baseURL!, httpOnly: true }]);
  deniedStatus = 403;
  await page.reload();
  await expect(alert).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(button).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(hiddenData);
  expect(fixture.liveCalls()).toEqual([]);
  expect(fixture.unexpected).toEqual([]);
});

for (const deniedStatus of [401, 403] as const) {
  test(`live ${deniedStatus} purges guarded history and regain-grant retry loads fresh data`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
    let permission: 'granted' | 'denied' | 'restored' = 'granted';
    const fixture = await providerFixture(page, baseURL!, (provider, resource) => {
      if (permission === 'denied') return { status: deniedStatus, json: { message: hiddenData } };
      if (permission === 'restored' && resource === 'balances') {
        const response = history(provider);
        response.data[0]!.balance_numeric = '42.75';
        return { json: response };
      }
      return { json: resource === 'balances' ? history(provider) : live(provider) };
    });
    const hasHistoryPayload = () => page.evaluate(() => {
      const node = document.querySelector<HTMLElement & {
        __vue_app__?: { $nuxt?: { payload: { data: Record<string, unknown> } } };
      }>('#__nuxt');
      const cache = node?.__vue_app__?.$nuxt?.payload.data;
      if (!cache) throw new Error('Fixture could not inspect the Nuxt payload');
      return Object.hasOwn(cache, 'admin:provider-balances:v1/admin/providers/rexzy/balances?page=1&pageSize=25');
    });
    await page.goto('/admin/provider-balances');
    const button = page.getByRole('button', { name: liveButtonLabel });
    await button.click();
    await expect(page.getByRole('region', { name: 'ตรวจยอด Rexzy ล่าสุด' })).toContainText('751.25');
    await expect(page.getByRole('table')).toContainText('21.30');
    expect(await hasHistoryPayload()).toBe(true);
    permission = 'denied';
    await button.focus();
    await page.keyboard.press('Enter');
    const deniedMessage = deniedStatus === 401 ? 'เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล' : 'บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้';
    const alert = page.getByRole('alert', { name: '' }).filter({ hasText: deniedMessage });
    await expect(alert).toBeFocused();
    await expect(button).toHaveCount(0);
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('751.25');
    await expect(page.getByText('กำลังโหลดข้อมูล…', { exact: true })).toHaveCount(0);
    expect(await hasHistoryPayload()).toBe(false);
    expect(fixture.liveCalls()).toEqual(['rexzy:live-balance', 'rexzy:live-balance']);

    permission = 'restored';
    await page.getByRole('button', { name: 'ลองอีกครั้ง' }).click();
    await expect(alert).toHaveCount(0);
    await expect(page.getByRole('table')).toContainText('42.75');
    await expect(page.getByRole('table')).not.toContainText('21.30');
    await expect(button).toBeVisible();
    await expect(page.locator('main')).not.toContainText('751.25');
    expect(await hasHistoryPayload()).toBe(true);
    expect(fixture.liveCalls()).toEqual(['rexzy:live-balance', 'rexzy:live-balance']);
    expect(fixture.calls.filter(call => call === 'rexzy:balances')).toHaveLength(2);

    await button.click();
    await expect(page.getByRole('region', { name: 'ตรวจยอด Rexzy ล่าสุด' })).toContainText('751.25');
    await expect(page.locator('main')).not.toContainText(hiddenData);
    expect(fixture.liveCalls()).toEqual(['rexzy:live-balance', 'rexzy:live-balance', 'rexzy:live-balance']);
    expect(fixture.unexpected).toEqual([]);
  });
}

test('late provider reply cannot replace the new selection and repeated activation stays single-flight', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-admin', url: baseURL!, httpOnly: true }]);
  let releaseRexzy!: () => void;
  const pending = new Promise<void>(resolve => { releaseRexzy = resolve; });
  const fixture = await providerFixture(page, baseURL!, async (provider, resource) => {
    if (resource === 'balances') return { json: history(provider) };
    if (provider === 'rexzy') await pending;
    return { json: live(provider) };
  });
  try {
    await page.goto('/admin/provider-balances');
    const button = page.getByRole('button', { name: liveButtonLabel });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect.poll(fixture.liveCalls).toEqual(['rexzy:live-balance']);
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');
    const select = page.getByLabel('Provider', { exact: true });
    await select.selectOption('ads4u');
    const panel = page.getByRole('region', { name: 'ตรวจยอด ADS4U ล่าสุด' });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('status')).toHaveCount(0);
    await button.click();
    await expect(panel.getByRole('status')).toContainText('744.005');
    releaseRexzy();
    await expect.poll(fixture.liveCalls).toEqual(['rexzy:live-balance', 'ads4u:live-balance']);
    await expect(panel).not.toContainText('751.25');

    await select.selectOption('rexzy');
    await expect(page.getByRole('region', { name: 'ตรวจยอด Rexzy ล่าสุด' }).getByRole('status')).toHaveCount(0);
    expect(fixture.liveCalls()).toEqual(['rexzy:live-balance', 'ads4u:live-balance']);
    expect(fixture.unexpected).toEqual([]);
  } finally {
    releaseRexzy();
  }
});
