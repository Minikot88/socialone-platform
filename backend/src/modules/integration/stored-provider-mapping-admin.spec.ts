import { describe, expect, it, vi } from 'vitest';
import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { changeStoredProviderMapping } from './stored-provider-mapping-admin.js';

const id = '123e4567-e89b-42d3-a456-426614174000';
function fixture() {
  const mapping = { internal_variant_id: id, provider_variant_id: id, verification_state: 'pending',
    region_match: 'unknown', input_match: 'unknown', active: false, relatedInternalVariantId: { product_id: id },
    relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } } } };
  const tx = {
    integrationProviderMappings: { findUnique: vi.fn().mockResolvedValue(mapping), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    $queryRaw: vi.fn().mockResolvedValue([{ id, status: 'draft', row_version: 3 }]),
    catalogProducts: { update: vi.fn() },
  };
  const prisma = { $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx) } as unknown as PrismaService;
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const run = (operation: 'review' | 'activation', body: unknown, provider: 'rexzy' | 'ads4u' = 'rexzy') =>
    changeStoredProviderMapping(prisma, audit as unknown as AuditService, provider, id, operation, body, id);
  return { mapping, tx, audit, run };
}

describe('stored provider mapping administration', () => {
  it('returns a retryable conflict for transaction contention and preserves unrelated failures', async () => {
    const body = { expected_product_version: 3, expected_active: false, active: true };
    const error = (code: string, kind?: string) => new Prisma.PrismaClientKnownRequestError('Fixture', {
      code, clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind } } },
    });
    for (const failure of [error('P2034'), error('P2010', 'TransactionWriteConflict')]) {
      const db = { $transaction: vi.fn().mockRejectedValue(failure) } as unknown as PrismaService;
      await expect(changeStoredProviderMapping(db, {} as AuditService, 'rexzy', id, 'activation', body, id))
        .rejects.toBeInstanceOf(ConflictException);
    }
    const failure = error('P2010', 'TableDoesNotExist');
    const db = { $transaction: vi.fn().mockRejectedValue(failure) } as unknown as PrismaService;
    await expect(changeStoredProviderMapping(db, {} as AuditService, 'rexzy', id, 'activation', body, id)).rejects.toBe(failure);
  });
  it('reviews a draft without activating or publishing it and audits the change', async () => {
    const { tx, audit, run } = fixture();
    await expect(run('review', { expected_product_version: 3, expected_verification_state: 'pending', verification_state: 'verified',
      region_match: 'exact', input_match: 'compatible' })).resolves.toMatchObject({ id, active: false, verification_state: 'verified' });
    expect(tx.integrationProviderMappings.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id, verification_state: 'pending', active: false }),
      data: expect.objectContaining({ active: false, reviewed_by: id }),
    }));
    expect(tx.catalogProducts.update).toHaveBeenCalledWith({ where: { id }, data: { row_version: { increment: 1 } } });
    expect(audit.record).toHaveBeenCalledOnce();
  });
  it('requires verified compatible mapping and an explicit expected state before activation', async () => {
    const { mapping, tx, run } = fixture();
    const body = { expected_product_version: 3, expected_active: false, active: true };
    await expect(run('activation', body)).rejects.toThrow();
    mapping.verification_state = 'verified'; mapping.region_match = 'exact'; mapping.input_match = 'compatible';
    await expect(run('activation', body)).resolves.toMatchObject({ active: true });
    tx.integrationProviderMappings.updateMany.mockResolvedValue({ count: 0 });
    await expect(run('activation', body)).rejects.toThrow();
  });
  it('rejects another provider, published products and failed audit', async () => {
    const { tx, audit, run } = fixture();
    const body = { expected_product_version: 3, expected_verification_state: 'pending', verification_state: 'rejected', region_match: 'unknown', input_match: 'unknown' };
    await expect(run('review', body, 'ads4u')).rejects.toThrow();
    tx.$queryRaw.mockResolvedValue([{ id, status: 'published' }]);
    await expect(run('review', body)).rejects.toThrow();
    expect(tx.integrationProviderMappings.updateMany).not.toHaveBeenCalled();
    tx.$queryRaw.mockResolvedValue([{ id, status: 'draft', row_version: 4 }]);
    await expect(run('review', body)).rejects.toThrow('Product changed');
    tx.$queryRaw.mockResolvedValue([{ id, status: 'draft', row_version: 3 }]);
    audit.record.mockRejectedValue(new Error('audit failed'));
    await expect(run('review', body)).rejects.toThrow('audit failed');
  });
});
