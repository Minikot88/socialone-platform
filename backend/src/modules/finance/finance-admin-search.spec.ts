import { describe, expect, it, vi } from 'vitest';
import { FinanceService } from './finance.service.js';

const first = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000001';
const second = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000002';
const third = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000003';
const order = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000004';
const payment = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000005';
const customer = 'aaaaaaaa-bbbb-4ccc-8ddd-000000000006';
const amount = 9007199254740993n;

type SearchPredicate = Record<string, string | { contains: string; mode: 'insensitive' }>;
type SearchWhere = { OR?: SearchPredicate[] };

function model(rows: Record<string, unknown>[]) {
  function matching(where?: SearchWhere) {
    return rows.filter(row => !where?.OR || where.OR.some(predicate =>
      Object.entries(predicate).every(([field, value]) => {
        const candidate = row[field];
        if (typeof value === 'string') return value === candidate;
        const literal = value.contains.replace(/\\([\\%_])/gu, '$1');
        return typeof candidate === 'string' && candidate.toLowerCase().includes(literal.toLowerCase());
      }),
    ));
  }
  return {
    findMany: vi.fn(async ({ where, skip, take }: { where?: SearchWhere; skip: number; take: number }) =>
      matching(where).slice(skip, skip + take)),
    count: vi.fn(async ({ where }: { where?: SearchWhere } = {}) => matching(where).length),
  };
}

function fixture() {
  const line = { account_id: first, entry_side: 'credit', amount_minor: amount, line_number: 1 };
  const ledger = model([
    { id: first, transaction_number: 'LED-SEARCH-A', transaction_type: 'wallet_reserve', status: 'posted', reference_id: order, currency_code: 'THB', fromFinanceLedgerEntriesTransactionId: [line] },
    { id: second, transaction_number: 'LED-SEARCH-B', transaction_type: 'walletxreserve', status: 'posted', reference_id: second, currency_code: 'USD', fromFinanceLedgerEntriesTransactionId: [line] },
    { id: third, transaction_number: 'LED-OTHER', transaction_type: 'wallet_release', status: 'draft', reference_id: third, currency_code: 'THB', fromFinanceLedgerEntriesTransactionId: [line] },
  ]);
  const refunds = model([
    { id: first, order_id: order, payment_transaction_id: null, amount_minor: amount, status: 'requested', currency_code: 'THB', requested_by: customer, reason: 'Fixture reason excluded from search' },
    { id: second, order_id: null, payment_transaction_id: payment, amount_minor: amount, status: 'requested', currency_code: 'USD', requested_by: second },
    { id: third, order_id: null, payment_transaction_id: null, amount_minor: amount, status: 'approved', currency_code: 'THB', requested_by: third },
  ]);
  const service = new FinanceService({ financeLedgerTransactions: ledger, financeRefunds: refunds } as never);
  return { service, ledger, refunds };
}

describe('FinanceService admin ledger and refund search', () => {
  it('uses the same case-insensitive ledger filter in results and count before pagination', async () => {
    const { service, ledger } = fixture();
    const result = await service.adminLedger({ page: 2, pageSize: 1, q: 'lEd-SeArCh' });
    expect(result).toMatchObject({ data: [{ id: second, fromFinanceLedgerEntriesTransactionId: [{ amount_minor: amount.toString() }] }], total: 2, page: 2, pageSize: 1 });
    const findArgs = ledger.findMany.mock.calls[0]?.[0];
    expect(findArgs).toMatchObject({ skip: 1, take: 1, orderBy: [{ created_at: 'desc' }, { id: 'asc' }] });
    expect(ledger.count).toHaveBeenCalledExactlyOnceWith({ where: findArgs?.where });
  });

  it('keeps literal wildcards in text and resolves exact ledger and reference UUIDs', async () => {
    const { service, ledger } = fixture();
    await expect(service.adminLedger({ q: 'wallet_reserve' })).resolves.toMatchObject({ total: 1, data: [{ id: first }] });
    expect(ledger.findMany.mock.calls[0]?.[0].where?.OR).toContainEqual({ transaction_type: { contains: 'wallet\\_reserve', mode: 'insensitive' } });
    await expect(service.adminLedger({ q: '%' })).resolves.toMatchObject({ total: 0, data: [] });
    await expect(service.adminLedger({ q: order.toUpperCase() })).resolves.toMatchObject({ total: 1, data: [{ id: first }] });
    await expect(service.adminLedger({ q: third })).resolves.toMatchObject({ total: 1, data: [{ id: third }] });
  });

  it('filters both refund rows and count with a case-insensitive status while serializing integer amounts', async () => {
    const { service, refunds } = fixture();
    await expect(service.adminRefunds({ page: 2, pageSize: 1, q: 'ReQuEsT' })).resolves.toMatchObject({
      data: [{ id: second, amount_minor: amount.toString() }], total: 2, page: 2, pageSize: 1,
    });
    const findArgs = refunds.findMany.mock.calls[0]?.[0];
    expect(findArgs).toMatchObject({ skip: 1, take: 1, orderBy: [{ created_at: 'desc' }, { id: 'asc' }] });
    expect(refunds.count).toHaveBeenCalledExactlyOnceWith({ where: findArgs?.where });
  });

  it('supports exact authorized refund identifiers and currency without matching free-text reasons', async () => {
    const { service } = fixture();
    for (const q of [first, order, customer]) {
      await expect(service.adminRefunds({ q })).resolves.toMatchObject({ total: 1, data: [{ id: first }] });
    }
    await expect(service.adminRefunds({ q: payment })).resolves.toMatchObject({ total: 1, data: [{ id: second }] });
    await expect(service.adminRefunds({ q: 'usd' })).resolves.toMatchObject({ total: 1, data: [{ id: second }] });
    await expect(service.adminRefunds({ q: 'fixture reason' })).resolves.toMatchObject({ total: 0, data: [] });
  });

  it('preserves the unfiltered default for absent or blank q', async () => {
    const { service } = fixture();
    await expect(service.adminLedger({})).resolves.toMatchObject({ total: 3, page: 1, pageSize: 25 });
    await expect(service.adminRefunds({ q: '   ' })).resolves.toMatchObject({ total: 3, page: 1, pageSize: 25 });
  });
});
