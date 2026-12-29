import { expect, test } from './phase09-browser-audit';
import { verifyPopulatedLayout } from './v49-viewports';

test('ledger shows the full transaction number for a finance fixture', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-finance-ledger', url: baseURL!, httpOnly: true }]);
  const transactionNumber = `LEDGER-FIXTURE-090-${'1234567890'.repeat(10)}`;
  const transaction = {
    id: 'fixture-ledger-entry',
    transaction_number: transactionNumber,
    transaction_type: 'order_revenue_recognition',
    currency_code: 'THB',
    ledger_scope: 'test',
    status: 'posted',
    reference_type: 'order',
    reference_id: 'fixture-order',
    description: 'Fixture ledger entry',
    reversal_of_id: null,
    posted_at: '2026-12-25T12:00:00.000Z',
    created_at: '2026-12-25T12:00:00.000Z',
    fromFinanceLedgerEntriesTransactionId: [],
  };
  let reads = 0;
  await page.route('**/v1/finance/admin/ledger**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    expect(request.method()).toBe('GET');
    expect(url.pathname).toBe('/v1/finance/admin/ledger');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('25');
    reads++;
    await route.fulfill({ status: 200, json: { data: [transaction], page: 1, pageSize: 25, total: 1 } });
  });

  await page.goto('/admin/ledger');
  await expect(page.getByRole('heading', { name: 'Ledger', level: 1 })).toBeVisible();
  const table = page.getByRole('table');
  await expect(table.getByRole('cell')).toContainText([
    'fixture-ledger-entry', 'posted', transactionNumber, '2026-12-25T12:00:00.000Z',
  ]);
  await expect(table.getByRole('columnheader', { name: 'เลขที่รายการบัญชี' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Idempotency' })).toHaveCount(0);
  const reference = table.getByRole('cell', { name: transactionNumber, exact: true });
  const clipped = () => reference.evaluate(element => element.scrollWidth - element.clientWidth);
  expect(await clipped()).toBeLessThanOrEqual(1);
  await verifyPopulatedLayout(page, async label => {
    expect(await clipped(), label).toBeLessThanOrEqual(1);
  });
  expect(reads).toBe(1);
});

const refundsEndpoint = '/v1/finance/admin/refunds';
const refundId = '10000000-0000-4000-8000-000000000091';
const customerId = '10000000-0000-4000-8000-000000000191';
const exactAmount = '9007199254740993';
const privateReason = 'Fixture private refund reason';

test('refund queue preserves finance read criteria and keyboard focus after a failed retry', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'session', value: 'fixture-finance-refunds', url: baseURL!, httpOnly: true }]);
  const queries: Array<{ page: string | null; q: string | null }> = [];
  const row = { id: refundId, requested_by: customerId, status: 'requested', amount_minor: exactAmount,
    created_at: '2026-12-26T12:00:00.000Z', reason: privateReason };
  await page.route(`**${refundsEndpoint}**`, async route => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    expect(request.method()).toBe('GET');
    expect(pathname).toBe(refundsEndpoint);
    expect(searchParams.get('pageSize')).toBe('25');
    const query = { page: searchParams.get('page'), q: searchParams.get('q') };
    queries.push(query);
    if (query.q && queries.filter(entry => entry.q === query.q).length < 3) {
      return route.fulfill({ status: 503, json: {} });
    }
    const data = query.page === '2' ? [{ ...row, id: 'fixture-refund-page-two' }] : [
      row,
      { ...row, id: 'fixture-refund-no-requester', requested_by: null },
      ...Array.from({ length: query.q ? 0 : 23 }, (_, index) => ({
        ...row, id: `fixture-refund-page-one-${index}`, requested_by: null,
      })),
    ];
    return route.fulfill({ json: { data, page: Number(query.page), pageSize: 25, total: query.q ? 2 : 26 } });
  });

  await page.goto('/admin/refunds');
  const table = page.getByRole('table');
  await expect(table.getByRole('columnheader', { name: 'รหัสลูกค้า' })).toBeVisible();
  const requestRow = table.getByRole('row').filter({ has: page.getByRole('cell', { name: refundId, exact: true }) });
  const customer = requestRow.getByRole('cell', { name: customerId, exact: true });
  await expect(customer).toBeVisible();
  await expect(requestRow.getByRole('cell', { name: exactAmount, exact: true })).toBeVisible();
  await expect(requestRow.getByRole('cell', { name: 'requested', exact: true })).toBeVisible();
  await expect(table).not.toContainText(privateReason);
  const noRequester = table.getByRole('row').filter({ has: page.getByRole('cell', { name: 'fixture-refund-no-requester', exact: true }) });
  await expect(noRequester.getByRole('cell').nth(1)).toBeVisible();
  await verifyPopulatedLayout(page, async label => {
    expect(await customer.evaluate(cell => cell.scrollWidth - cell.clientWidth), label).toBeLessThanOrEqual(1);
  });

  const nextPage = page.getByRole('button', { name: 'ถัดไป' });
  await expect(nextPage).toBeEnabled();
  await nextPage.press('Enter');
  await expect(table).toContainText('fixture-refund-page-two');
  const search = page.getByRole('searchbox', { name: 'ค้นหา', exact: true });
  await search.fill('requested');
  const retry = page.getByRole('button', { name: 'ลองอีกครั้ง' });
  await expect(retry).toBeVisible();
  await retry.press('Enter');
  await expect.poll(() => queries.filter(query => query.q === 'requested').length).toBe(2);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'คำขอคืนเงิน', level: 1 })).toBeFocused();
  await expect(table).toContainText(refundId);
  await expect(search).toHaveValue('requested');
  expect(queries).toEqual([
    { page: '1', q: null }, { page: '2', q: null },
    { page: '1', q: 'requested' }, { page: '1', q: 'requested' }, { page: '1', q: 'requested' },
  ]);
});

test('refund queue leaves no finance data visible to a guest or support fixture', async ({ page, context, baseURL }) => {
  let support = false;
  const statuses: number[] = [];
  await page.route(`**${refundsEndpoint}**`, async route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).pathname).toBe(refundsEndpoint);
    const status = support ? 403 : 401;
    statuses.push(status);
    return route.fulfill({ status, json: {} });
  });
  await page.goto('/admin/refunds');
  await expect(page.getByRole('alert')).toContainText('เข้าสู่ระบบเพื่อดูข้อมูลผู้ดูแล');
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1);
  support = true;
  await context.addCookies([{ name: 'session', value: 'fixture-support-refunds', url: baseURL!, httpOnly: true }]);
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('บัญชีนี้ไม่มีสิทธิ์ดูหน้านี้');
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(1);
  await expect(page.getByText(customerId)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /อนุมัติ|ดำเนินการคืน/u })).toHaveCount(0);
  expect(statuses).toEqual([401, 403]);
});
