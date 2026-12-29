import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { FinanceService } from './finance.service.js';
import { LedgerService } from './ledger.service.js';

function prismaError(code: string, kind?: string) {
  return new Prisma.PrismaClientKnownRequestError('Fixture transaction error', {
    code, clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind } } },
  });
}

const mutations = {
  wallet: (error: Error) => new FinanceService({ $transaction: vi.fn().mockRejectedValue(error) } as never)
    .setWalletStatus('fixture-actor', 'fixture-wallet', 'frozen', 'Fixture freeze'),
  reversal: (error: Error) => new LedgerService({ $transaction: vi.fn().mockRejectedValue(error) } as never)
    .reverse('fixture-actor', 'fixture-journal', 'fixture-reversal-key', 'Fixture reversal'),
};

describe('Finance standalone lock conflicts', () => {
  it.each(Object.entries(mutations))('treats the raw and generated contention codes as 409 for %s', async (_name, mutate) => {
    for (const error of [prismaError('P2010', 'TransactionWriteConflict'), prismaError('P2034')]) {
      await expect(mutate(error)).rejects.toBeInstanceOf(ConflictException);
    }
  });

  it.each(Object.entries(mutations))('preserves a raw non-contention error for %s', async (_name, mutate) => {
    const failure = prismaError('P2010', 'TableDoesNotExist');
    await expect(mutate(failure)).rejects.toBe(failure);
  });
});
