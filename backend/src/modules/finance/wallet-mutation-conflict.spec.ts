import { ConflictException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { requestDigest } from './finance-domain.js';
import { WalletOperationsService } from './wallet-operations.service.js';

const ownerId = 'fixture-user';
const refundId = 'fixture-refund';
const keyId = 'fixture-key';
const refundInput = {
  orderId: 'fixture-order', amountMinor: '10', reason: 'Fixture refund', idempotencyKey: 'fixture-wallet-refund-key',
};
const replayBinding = {
  id: refundId, requested_by: ownerId, order_id: refundInput.orderId, idempotency_key_id: keyId, payment_transaction_id: null as string | null,
};

function transactionFailure(code: string, kind?: string) {
  return new Prisma.PrismaClientKnownRequestError('Fixture transaction failed', {
    code, clientVersion: 'fixture', meta: kind ? { driverAdapterError: { cause: { kind } } } : undefined,
  });
}

function fixture(error: Error) {
  const db = {
    $transaction: vi.fn().mockRejectedValue(error),
    systemIdempotencyKeys: { findUnique: vi.fn().mockResolvedValue(null) },
    financeRefunds: { findFirst: vi.fn(), findUnique: vi.fn() },
  };
  return { service: new WalletOperationsService(db as never, {} as never, {} as never), db };
}

const mutations = [
  { name: 'requesting a wallet refund', mutate: (service: WalletOperationsService) => service.requestWalletOrderRefund(ownerId, refundInput) },
  { name: 'processing an approved wallet refund', mutate: (service: WalletOperationsService) => service.processApprovedWalletRefund(refundId, 'fixture-admin') },
  { name: 'recognizing delivered wallet revenue', mutate: (service: WalletOperationsService) => service.recognizeDeliveredOrder(refundInput.orderId, 'fixture-admin') },
];

it.each(mutations)('maps both transaction conflict forms to 409 when $name', async ({ mutate }) => {
  for (const error of [transactionFailure('P2010', 'TransactionWriteConflict'), transactionFailure('P2034')]) {
    const { service, db } = fixture(error);
    const result = mutate(service);
    await expect(result).rejects.toBeInstanceOf(ConflictException);
    await expect(result).rejects.toMatchObject({ status: 409 });
    expect(db.$transaction).toHaveBeenCalledOnce();
  }
});

it.each(mutations)('preserves the original unrelated raw failure when $name', async ({ mutate }) => {
  const error = transactionFailure('P2010', 'TableDoesNotExist');
  const { service, db } = fixture(error);
  await expect(mutate(service)).rejects.toBe(error);
  expect(db.systemIdempotencyKeys.findUnique).not.toHaveBeenCalled();
});

function replayFixture(mode: 'normal' | 'P2010' | 'P2034' | 'P2002', invalidBinding: Partial<typeof replayBinding> = {}) {
  const { service, db } = fixture(transactionFailure(mode, 'TransactionWriteConflict'));
  if (mode === 'normal') db.$transaction.mockImplementation((execute: (tx: typeof db) => unknown) => execute(db));
  const { orderId, amountMinor, reason } = refundInput;
  const createdAt = new Date('2026-01-01T00:00:00Z');
  db.systemIdempotencyKeys.findUnique.mockResolvedValue({
    id: keyId, request_digest: Buffer.from(requestDigest({ orderId, amountMinor, reason })), result_id: refundId,
  });
  const record = { ...replayBinding, ...invalidBinding };
  const refund = { id: refundId, amount_minor: 10n, currency_code: 'THB', status: 'requested', created_at: createdAt };
  db.financeRefunds.findUnique.mockResolvedValue(refund);
  db.financeRefunds.findFirst.mockImplementation(async ({ where }: { where: Partial<typeof replayBinding> }) =>
    Object.entries(where).every(([key, value]) => record[key as keyof typeof replayBinding] === value) ? refund : null);
  return { service, db, createdAt };
}

it.each(['normal', 'P2010', 'P2034', 'P2002'] as const)('returns the same bound committed receipt for %s replay', async (mode) => {
  const { service, db, createdAt } = replayFixture(mode);
  await expect(service.requestWalletOrderRefund(ownerId, refundInput)).resolves.toEqual({
    id: refundId, amount_minor: '10', currency_code: 'THB', status: 'requested', created_at: createdAt, replayed: true,
  });
  expect(db.systemIdempotencyKeys.findUnique).toHaveBeenCalledExactlyOnceWith({
    where: { principal_type_principal_id_operation_key: {
      principal_type: 'user', principal_id: ownerId, operation: 'finance.wallet_order_refund.request', key: refundInput.idempotencyKey,
    } },
  });
  expect(db.financeRefunds.findFirst).toHaveBeenCalledExactlyOnceWith({
    where: replayBinding,
    select: { id: true, amount_minor: true, currency_code: true, status: true, created_at: true },
  });
  expect(db.financeRefunds.findUnique).not.toHaveBeenCalled();
  expect(db.$transaction).toHaveBeenCalledOnce();
});

it.each(['normal', 'P2010'] as const)('rejects unrelated committed refund pointers for %s replay', async (mode) => {
  for (const invalidBinding of [
    { requested_by: 'other-user' }, { order_id: 'other-order' },
    { idempotency_key_id: 'other-key' }, { payment_transaction_id: 'payment' },
  ]) {
    const { service, db } = replayFixture(mode, invalidBinding);
    await expect(service.requestWalletOrderRefund(ownerId, refundInput)).rejects.toBeInstanceOf(ConflictException);
    expect(db.financeRefunds.findUnique).not.toHaveBeenCalled();
    expect(db.$transaction).toHaveBeenCalledOnce();
  }
});

it('wallet refund request rejects a committed key with a different digest after a raw transaction conflict', async () => {
  const { service, db } = fixture(transactionFailure('P2010', 'TransactionWriteConflict'));
  db.systemIdempotencyKeys.findUnique.mockResolvedValue({ request_digest: Buffer.alloc(32), result_id: refundId });
  await expect(service.requestWalletOrderRefund(ownerId, refundInput)).rejects.toThrow('Idempotency key was used with a different request');
  expect(db.financeRefunds.findUnique).not.toHaveBeenCalled();
  expect(db.financeRefunds.findFirst).not.toHaveBeenCalled();
  expect(db.$transaction).toHaveBeenCalledOnce();
});
