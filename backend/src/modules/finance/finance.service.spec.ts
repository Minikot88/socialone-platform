import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { FinanceService } from './finance.service.js';

describe('FinanceService object scoping and serialization', () => {
  it('scopes payment detail to the authenticated user and serializes BIGINT as text', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'payment-id', status: 'settled', amount_minor: 9007199254740993n, currency_code: 'THB', verified_at: new Date(), created_at: new Date(), relatedPaymentIntentId: { id: 'intent-id', purpose: 'order', order_id: null, expires_at: new Date() }, relatedPaymentMethodId: { code: 'qr', name: 'QR' } });
    const service = new FinanceService({ financePaymentTransactions: { findFirst } } as unknown as PrismaService);
    const result = await service.paymentForUser('user-id', 'payment-id');
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'payment-id', relatedPaymentIntentId: { user_id: 'user-id' } } }));
    expect(result?.amount_minor).toBe('9007199254740993');
  });

  it('returns not-found for a wallet that is not owned by the requesting account', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new FinanceService({ financeWallets: { findFirst } } as unknown as PrismaService);
    await expect(service.walletHistory('owner-id', 'other-wallet-id', { page: 1, pageSize: 25 })).resolves.toBeNull();
    expect(findFirst).toHaveBeenCalledWith({ where: { id: 'other-wallet-id', user_id: 'owner-id' }, select: { ledger_account_id: true } });
  });
});

describe('FinanceService payment reconciliation transaction outcome', () => {
  type RunData = { scope?: string; status: string; finished_at?: Date; summary?: Record<string, unknown> };
  type Run = RunData & { id: string; started_at: Date };

  function fixture(options: { readFailure?: Error; markerFailure?: Error; commitAcknowledgementFailure?: Error } = {}) {
    let persistedRun: Run | undefined;
    let persistedItems: Array<Record<string, unknown>> = [];
    let persistedAudit: Array<Record<string, unknown>> = [];
    const makeRun = (data: RunData): Run => ({ ...data, id: 'run-id', started_at: new Date() });
    const create = vi.fn(async ({ data }: { data: RunData }) => (persistedRun = makeRun(data)));
    const updateMany = vi.fn(async ({ where, data }: { where: { id: string; status: string }; data: RunData }) => {
      if (options.markerFailure) throw options.markerFailure;
      if (persistedRun?.id !== where.id || persistedRun.status !== where.status) return { count: 0 };
      persistedRun = { ...persistedRun, ...data };
      return { count: 1 };
    });
    const payment = {
      id: 'unposted-payment', status: 'settled', verified_at: new Date(), amount_minor: 500n, currency_code: 'THB',
      ledger_transaction_id: null, relatedPaymentIntentId: { purpose: 'wallet_funding' }, relatedLedgerTransactionId: null,
    };
    const $transaction = vi.fn(async (execute: (tx: unknown) => Promise<unknown>) => {
      let pendingRun = persistedRun;
      let aborted = false;
      const items = [...persistedItems];
      const audit = [...persistedAudit];
      const tx = {
        financeReconciliationRuns: {
          async create({ data }: { data: RunData }) { return (pendingRun = makeRun(data)); },
          async update({ data }: { data: RunData }) {
            if (aborted) throw new Error('Transaction already aborted');
            if (!pendingRun) throw new Error('Missing reconciliation run');
            pendingRun = { ...pendingRun, ...data };
            return pendingRun;
          },
        },
        financePaymentTransactions: {
          async findMany() {
            if (options.readFailure) { aborted = true; throw options.readFailure; }
            return [payment, { ...payment, id: 'authorized-payment', status: 'authorized' }];
          },
        },
        financeRefunds: { async findMany() { return []; } },
        financeReconciliationItems: { async createMany({ data }: { data: Array<Record<string, unknown>> }) { items.push(...data); } },
        auditEvents: { async create({ data }: { data: Record<string, unknown> }) { audit.push(data); } },
      };
      const result = await execute(tx);
      persistedRun = pendingRun;
      persistedItems = items;
      persistedAudit = audit;
      if (options.commitAcknowledgementFailure) throw options.commitAcknowledgementFailure;
      return result;
    });
    const service = new FinanceService({ financeReconciliationRuns: { create, updateMany }, $transaction } as unknown as PrismaService);
    return { service, updateMany, outcome: () => ({ run: persistedRun, items: persistedItems, audit: persistedAudit }) };
  }

  it('keeps the original database error and stores a failed receipt after rollback', async () => {
    const readFailure = new Error('Fixture failed payment read');
    const { service, outcome } = fixture({ readFailure });

    await expect(service.runInternalReconciliation('operator', 'payment')).rejects.toBe(readFailure);
    expect(outcome()).toEqual({
      run: expect.objectContaining({ id: 'run-id', scope: 'payment', status: 'failed', finished_at: expect.any(Date), summary: { mode: 'internal_read_only_comparison', error: 'reconciliation_failed' } }),
      items: [], audit: [],
    });
  });

  it('keeps the original error even when the failure receipt cannot be updated', async () => {
    const readFailure = new Error('Fixture failed payment read');
    const { service, updateMany, outcome } = fixture({ readFailure, markerFailure: new Error('Fixture unavailable receipt store') });

    await expect(service.runInternalReconciliation('operator', 'payment')).rejects.toBe(readFailure);
    expect(updateMany).toHaveBeenCalledOnce();
    expect(outcome()).toMatchObject({ run: { status: 'running' }, items: [], audit: [] });
  });

  it('preserves committed reconciliation and audit when only the commit acknowledgement fails', async () => {
    const commitAcknowledgementFailure = new Error('Fixture commit acknowledgement unavailable');
    const { service, outcome } = fixture({ commitAcknowledgementFailure });

    await expect(service.runInternalReconciliation('operator', 'payment')).rejects.toBe(commitAcknowledgementFailure);
    expect(outcome()).toMatchObject({
      run: { status: 'completed', summary: { payments_checked: 2, discrepancies: 1, auto_adjusted: false } },
      items: [{ entity_id: 'unposted-payment', entity_type: 'payment_transaction', difference_minor: 500n, status: 'open' }],
      audit: [{ action: 'finance.reconciliation.run', entity_id: 'run-id', outcome: 'success' }],
    });
  });
});
