import type { BrowserContext } from '@playwright/test';
import { expect, test } from './phase09-browser-audit';

const endpoint = '/v1/finance/wallets/me';
const ownerWallet = {
  id: 'fixture-wallet', currency_code: 'USD', ledger_scope: 'test', status: 'active',
  balance_minor: '1000', available_minor: '600', reserved_minor: '400',
};
const frozenWallet = {
  id: 'fixture-frozen-wallet', currency_code: 'USD', ledger_scope: 'live', status: 'frozen',
  balance_minor: '1110', available_minor: '1100', reserved_minor: '10',
};

async function session(context: BrowserContext, baseURL: string, fixture: 'W' | 'T' | 'D') {
  await context.addCookies([{ name: 'session', value: fixture.repeat(43), url: baseURL, httpOnly: true }]);
}

test('wallet sign-in preserves the local return path after a guest 401', async ({ page, baseURL }) => {
  const variants = [
    { prefix: '', prompt: 'เข้าสู่ระบบเพื่อดูกระเป๋าเงิน', action: 'เข้าสู่ระบบ', history: 'ดูประวัติ' },
    { prefix: '/en', prompt: 'Sign in to view your wallets.', action: 'Sign in', history: 'View history' },
  ];
  for (const { prefix, prompt, action, history } of variants) {
    await page.goto(prefix + '/wallet');
    const problem = page.getByRole('alert');
    await expect(problem).toContainText(prompt);
    const signIn = problem.getByRole('link', { name: action, exact: true });
    const returnOnLogin = new URL((await signIn.getAttribute('href'))!, baseURL);
    expect(returnOnLogin.pathname).toBe(prefix + '/auth/login');
    expect(returnOnLogin.searchParams.get('returnTo')).toBe(prefix + '/wallet');
    await expect(page.getByRole('link', { name: history })).toHaveCount(0);
    await expect(problem).not.toContainText('fixture-private-error');
  }
});

test('wallet overview labels owned test and live balances in English at mobile widths', async ({ page, context, baseURL }) => {
  await session(context, baseURL!, 'W');
  const requests: string[] = [];
  await page.route('**/v1/**', route => {
    const { pathname, origin } = new URL(route.request().url());
    expect(origin).toBe(baseURL);
    expect(route.request().method()).toBe('GET');
    expect(pathname).toBe(endpoint);
    requests.push(pathname);
    return route.fulfill({ json: [ownerWallet, frozenWallet] });
  });
  const response = await page.goto('/en/wallet');
  const retry = page.getByRole('button', { name: 'Try again' });
  if (await retry.isVisible()) await retry.click();
  await expect(page.getByRole('heading', { name: 'Wallet', exact: true })).toBeVisible();
  await expect(page.locator('[data-v49-screen-id="45"]')).toHaveAttribute('lang', 'en');
  const testWallet = page.getByRole('article', { name: 'Test Wallet', exact: true });
  const liveWallet = page.getByRole('article', { name: 'USD Live wallet' });
  await expect(testWallet.getByText('Simulated credit · Not real money', { exact: true })).toBeVisible();
  await expect(liveWallet.locator('.wallet-status')).toHaveText('Frozen');
  await testWallet.getByText('Wallet details', { exact: true }).click();
  await liveWallet.getByText('Wallet details', { exact: true }).click();
  await expect(testWallet.getByText('Active', { exact: true })).toBeVisible();
  await expect(testWallet.getByText('$6.00', { exact: true })).toBeVisible();
  await expect(testWallet.getByText('$10.00', { exact: true })).toBeVisible();
  await expect(testWallet.getByText('$4.00', { exact: true })).toBeVisible();
  await expect(testWallet.getByRole('link', { name: 'View history' })).toHaveAttribute('href', '/en/wallet/fixture-wallet/history');
  await expect(liveWallet.getByRole('link', { name: 'View history' })).toHaveAttribute('href', '/en/wallet/fixture-frozen-wallet/history');
  if (requests.length === 0) expect((await response?.headerValue('cache-control')) ?? '').toContain('private');

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const layout = await page.locator('[data-v49-screen-id="45"]').evaluate(node => ({
      docWidth: document.documentElement.scrollWidth,
      clipped: [...node.querySelectorAll<HTMLElement>('h1,h2,dt,dd,a')].filter(element =>
        element.getClientRects().length && element.scrollWidth > element.clientWidth + 1 &&
        getComputedStyle(element).display !== 'inline').length,
    }));
    expect(layout.docWidth).toBeLessThanOrEqual(width + 1);
    expect(layout.clipped).toBe(0);
  }
});

test('wallet retry uses only an owned wallet GET and restores keyboard focus after recovery', async ({ page, context, baseURL }) => {
  await session(context, baseURL!, 'T');
  let requests = 0;
  await page.route('**/v1/**', route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).pathname).toBe(endpoint);
    requests++;
    if (requests === 1) return route.fulfill({ status: 503, json: { message: 'fixture-private-error' } });
    return route.fulfill({ json: [ownerWallet] });
  });
  await page.goto('/wallet');
  const problem = page.getByRole('alert');
  await expect(problem).toBeVisible();
  const retry = problem.getByRole('button', { name: 'ลองอีกครั้ง' });
  await expect(retry).toBeEnabled();
  await retry.press('Enter');
  await expect.poll(() => requests).toBe(1);
  await expect(problem).toBeFocused();
  await expect(problem).not.toContainText('fixture-private-error');
  await retry.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'กระเป๋าเงิน', exact: true })).toBeFocused();
  await expect(page.getByRole('article', { name: 'Test Wallet', exact: true })).toBeVisible();
  expect(requests).toBe(2);
});

test('wallet access denial hides balances and does not offer a retry for a forbidden read', async ({ page, context, baseURL }) => {
  await session(context, baseURL!, 'D');
  await page.route('**/v1/**', route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).pathname).toBe(endpoint);
    return route.fulfill({ status: 403, json: { message: 'fixture-private-error' } });
  });
  await page.goto('/wallet');
  const problem = page.getByRole('alert');
  await expect(problem).toBeVisible();
  const retry = problem.getByRole('button', { name: 'ลองอีกครั้ง' });
  if (await retry.isVisible()) {
    await expect(retry).toBeEnabled();
    await retry.press('Enter');
  }
  await expect(problem).toContainText('ไม่สามารถเข้าถึงกระเป๋าเงินของบัญชีนี้');
  await expect(problem).not.toContainText('fixture-private-error');
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(problem.getByRole('button', { name: 'ลองอีกครั้ง' })).toHaveCount(0);
});
