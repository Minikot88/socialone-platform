import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { CommerceService } from './commerce.service.js';

const methods = {
  checkout: (service: CommerceService) => service.checkout('fixture-user', 'fixture-cart', 'fixture-idempotency-key', 'fixture-wallet'),
  cancellation: (service: CommerceService) => service.cancelOrder('fixture-user', 'fixture-order', 'Fixture customer cancellation'),
  status: (service: CommerceService) => service.adminOrderStatus('fixture-order', 'cancelled', 'fixture-admin', 'Fixture operator cancellation'),
};

function prismaFailure(code: string, kind?: string) {
  return new Prisma.PrismaClientKnownRequestError('Fixture transaction failure', {
    code, clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind } } },
  });
}

function serviceRejecting(error: Error) {
  return new CommerceService({ $transaction: vi.fn().mockRejectedValue(error) } as never, {} as never, {} as never, {} as never);
}

describe('Commerce mutation transaction conflicts', () => {
  it.each(Object.entries(methods))('returns a conflict for raw and generated transaction errors in %s', async (_name, mutate) => {
    for (const error of [prismaFailure('P2034'), prismaFailure('P2010', 'TransactionWriteConflict')]) {
      await expect(mutate(serviceRejecting(error))).rejects.toBeInstanceOf(ConflictException);
    }
  });

  it.each(Object.entries(methods))('passes unrelated raw query failures through in %s', async (_name, mutate) => {
    const error = prismaFailure('P2010', 'TableDoesNotExist');
    await expect(mutate(serviceRejecting(error))).rejects.toBe(error);
  });

  it('keeps checkout duplicate messaging tied to the same idempotency key', async () => {
    await expect(methods.checkout(serviceRejecting(prismaFailure('P2002')))).rejects.toThrow('retry with the same idempotency key');
  });
});
