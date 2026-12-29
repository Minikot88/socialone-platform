import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { requestDigest } from './finance-domain.js';
import { FinanceService } from './finance.service.js';

const userId = 'fixture-refund-owner';
const request = { paymentTransactionId: 'fixture-payment', amountMinor: '150', reason: 'Fixture refund reason', idempotencyKey: 'fixture-refund-request-001' };
const createdAt = new Date('2026-12-15T07:00:00Z');
const originalRefund = { id: 'fixture-refund', amount_minor: 150n, currency_code: 'THB', status: 'requested', created_at: createdAt };
const originalKey = {
  id: 'fixture-refund-key', result_id: originalRefund.id,
  request_digest: requestDigest({ paymentTransactionId: request.paymentTransactionId, amountMinor: request.amountMinor, reason: request.reason }),
};
const principalKey = { principal_type_principal_id_operation_key: {
  principal_type: 'user', principal_id: userId, operation: 'finance.refund.request', key: request.idempotencyKey,
} };
const binding = { requested_by: userId, payment_transaction_id: request.paymentTransactionId, idempotency_key_id: originalKey.id };

function rawDatabaseError(kind: string) {
  return new Prisma.PrismaClientKnownRequestError('Fixture raw query failed', {
    code: 'P2010', clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind } } },
  });
}

function replayFixture(link = binding, conflict?: 'P2002' | 'P2034' | 'P2010') {
  const refund = { ...originalRefund, ...link };
  const project = ({ where, select }: { where: Record<string, unknown>; select: Record<string, boolean> }) => {
    const row = refund as Record<string, unknown>;
    return Object.entries(where).every(([key, value]) => row[key] === value)
      ? Object.fromEntries(Object.keys(select).map(key => [key, row[key]]))
      : null;
  };
  const create = vi.fn();
  const lookup = vi.fn(async () => originalKey);
  const tx = { systemIdempotencyKeys: { findUnique: lookup, create }, financeRefunds: { findUnique: vi.fn(project), findFirst: vi.fn(project), create } };
  const prisma = { ...tx, async $transaction(run: (arg: typeof tx) => unknown) {
    if (conflict === 'P2010') throw rawDatabaseError('TransactionWriteConflict');
    if (conflict) throw Object.assign(new Error('Fixture concurrent request'), { code: conflict });
    return run(tx);
  } };
  return { service: new FinanceService(prisma as unknown as PrismaService), create, lookup };
}

describe('payment refund idempotency', () => {
  it.each([undefined, 'P2002', 'P2034', 'P2010'] as const)('replays the bound refund after %s without writing', async (conflict) => {
    const { service, create, lookup } = replayFixture(binding, conflict);

    await expect(service.requestRefund(userId, request)).resolves.toEqual({ ...originalRefund, amount_minor: '150', replayed: true });
    expect(lookup).toHaveBeenCalledExactlyOnceWith({ where: principalKey });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    { ...binding, requested_by: 'fixture-different-owner' },
    { ...binding, payment_transaction_id: 'fixture-different-payment' },
    { ...binding, idempotency_key_id: 'fixture-different-key' },
  ])('rejects a result pointer with mismatched refund association', async (link) => {
    for (const conflict of [undefined, 'P2002', 'P2034', 'P2010'] as const) {
      const { service, create } = replayFixture(link, conflict);

      await expect(service.requestRefund(userId, request)).rejects.toBeInstanceOf(ConflictException);
      expect(create).not.toHaveBeenCalled();
    }
  });

  it('rejects a different request under a used idempotency key', async () => {
    const { service, create } = replayFixture();

    await expect(service.requestRefund(userId, { ...request, amountMinor: '151' })).rejects.toThrow('different request');
    expect(create).not.toHaveBeenCalled();
  });
});

describe('payment refund request and decision boundaries', () => {
  it('returns a retryable conflict for a raw request lock conflict without a committed replay', async () => {
    const lookup = vi.fn().mockResolvedValue(null);
    const service = new FinanceService({
      $transaction: vi.fn().mockRejectedValue(rawDatabaseError('TransactionWriteConflict')),
      systemIdempotencyKeys: { findUnique: lookup },
    } as unknown as PrismaService);

    await expect(service.requestRefund(userId, request)).rejects.toThrow('retry with the same idempotency key');
    expect(lookup).toHaveBeenCalledExactlyOnceWith({ where: principalKey });
  });

  it('maps a raw refund decision lock conflict to an HTTP conflict', async () => {
    const service = new FinanceService({
      $transaction: vi.fn().mockRejectedValue(rawDatabaseError('TransactionWriteConflict')),
    } as unknown as PrismaService);

    await expect(service.decideRefund('operator', originalRefund.id, 'approved', 'Fixture approval')).rejects.toBeInstanceOf(ConflictException);
  });

  it('preserves unrelated raw query errors in both refund paths', async () => {
    const unrelated = rawDatabaseError('ForeignKeyConstraintViolation');
    const lookup = vi.fn();
    const service = new FinanceService({
      $transaction: vi.fn().mockRejectedValue(unrelated),
      systemIdempotencyKeys: { findUnique: lookup },
    } as unknown as PrismaService);

    await expect(service.requestRefund(userId, request)).rejects.toBe(unrelated);
    await expect(service.decideRefund('operator', originalRefund.id, 'approved', 'Fixture approval')).rejects.toBe(unrelated);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('rejects an unowned payment before locks or refund persistence', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const $queryRaw = vi.fn();
    const create = vi.fn();
    const tx = { $queryRaw, financePaymentTransactions: { findFirst }, systemIdempotencyKeys: { findUnique: vi.fn().mockResolvedValue(null), create }, financeRefunds: { create } };
    const service = new FinanceService({ $transaction: (callback: (arg: typeof tx) => unknown) => callback(tx) } as unknown as PrismaService);

    await expect(service.requestRefund(userId, request)).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ where: { id: request.paymentTransactionId, relatedPaymentIntentId: { user_id: userId } } }));
    expect($queryRaw).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('reserves capacity for pending and unknown refunds before accepting another request', async () => {
    const prior = [{ status: 'requested', amount_minor: 200n }, { status: 'unknown', amount_minor: 550n }, { status: 'succeeded', amount_minor: 150n }];
    const aggregate = vi.fn().mockResolvedValue({ _sum: { amount_minor: 900n } });
    const findMany = vi.fn().mockResolvedValue(prior);
    const create = vi.fn();
    const tx = {
      $queryRaw: vi.fn(),
      financePaymentTransactions: { findFirst: vi.fn().mockResolvedValue({ id: request.paymentTransactionId, status: 'settled', verified_at: createdAt, amount_minor: 1000n }) },
      systemIdempotencyKeys: { findUnique: vi.fn().mockResolvedValue(null), create },
      financeRefunds: { aggregate, findMany, create },
    };
    const service = new FinanceService({ $transaction: (callback: (arg: typeof tx) => unknown) => callback(tx) } as unknown as PrismaService);

    await expect(service.requestRefund(userId, request)).rejects.toBeInstanceOf(BadRequestException);
    const where = { payment_transaction_id: request.paymentTransactionId, status: { in: ['requested', 'approved', 'processing', 'unknown', 'succeeded'] } };
    expect(aggregate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ where }));
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ where }));
    expect(create).not.toHaveBeenCalled();
  });

  it('approves a requested refund once and prevents a later competing decision', async () => {
    let status = 'requested';
    const $queryRaw = vi.fn();
    const update = vi.fn(async ({ data }: { data: { status: string } }) => ({ id: originalRefund.id, status: (status = data.status) }));
    const audit = vi.fn().mockResolvedValue({ id: 'fixture-audit' });
    const changes = vi.fn();
    const tx = { $queryRaw, financeRefunds: { findUnique: vi.fn(async () => ({ status })), update }, auditEvents: { create: audit }, auditEventChanges: { create: changes } };
    const service = new FinanceService({ $transaction: (callback: (arg: typeof tx) => unknown) => callback(tx) } as unknown as PrismaService);

    await expect(service.decideRefund('operator', originalRefund.id, 'approved', 'Approved token=fixture-secret')).resolves.toMatchObject({ status: 'approved' });
    await expect(service.decideRefund('operator', originalRefund.id, 'rejected', 'Competing decision')).rejects.toBeInstanceOf(ConflictException);
    expect($queryRaw).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledOnce();
    expect(audit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'operator', actor_type: 'user', action: 'finance.refund.approved', reason: 'Approved token=[REDACTED]' }) });
    expect(changes).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ before_redacted: 'requested', after_redacted: 'approved' }) });
  });
});
