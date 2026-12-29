import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { reviewStoredSocialMapping } from './stored-mapping-review.js';

const id = '123e4567-e89b-42d3-a456-426614174000';
const body = { expected_product_version: 3, expected_verification_state: 'pending', verification_state: 'verified', region_match: 'exact', input_match: 'compatible' };

function fixture() {
  const tx = {
    integrationProviderMappings: {
      findUnique: vi.fn().mockResolvedValue({ internal_variant_id: id, provider_variant_id: id, region_match: 'unknown', input_match: 'unknown',
        relatedInternalVariantId: { product_id: id, relatedProductId: { product_type: 'social_service' } } }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ id, status: 'draft', row_version: 3 }]),
    catalogProducts: { update: vi.fn() },
  };
  const prisma = { $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx) } as unknown as PrismaService;
  const audit = { record: vi.fn().mockResolvedValue({}) };
  return { tx, audit, run: (input: unknown = body) => reviewStoredSocialMapping(prisma, audit as unknown as AuditService, id, input, id) };
}

describe('pending social mapping review', () => {
  it('locks the draft, versions it and audits without activating the mapping', async () => {
    const { tx, audit, run } = fixture();
    await expect(run()).resolves.toEqual({ id, product_id: id, product_version: 4, verification_state: 'verified', region_match: 'exact', input_match: 'compatible', active: false });
    expect(tx.integrationProviderMappings.updateMany).toHaveBeenCalledWith({
      where: { id, internal_variant_id: id, provider_variant_id: id, verification_state: 'pending', active: false },
      data: expect.objectContaining({ verification_state: 'verified', active: false, reviewed_by: id }),
    });
    expect(tx.catalogProducts.update).toHaveBeenCalledWith({ where: { id }, data: { row_version: { increment: 1 } } });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'social.provider_mapping.review' }), tx);
  });
  it('rejects incompatible, stale and published reviews without audit', async () => {
    const { tx, audit, run } = fixture();
    await expect(run({ ...body, input_match: 'unknown' })).rejects.toThrow();
    await expect(run({ ...body, expected_product_version: undefined })).rejects.toThrow();
    tx.$queryRaw.mockResolvedValue([{ id, status: 'draft', row_version: 4 }]);
    await expect(run()).rejects.toThrow('Product changed');
    tx.$queryRaw.mockResolvedValue([{ id, status: 'published' }]);
    await expect(run()).rejects.toThrow();
    tx.$queryRaw.mockResolvedValue([{ id, status: 'draft', row_version: 3 }]);
    tx.integrationProviderMappings.updateMany.mockResolvedValue({ count: 0 });
    await expect(run()).rejects.toThrow();
    expect(audit.record).not.toHaveBeenCalled();
  });
  it('propagates audit failure for transaction rollback', async () => {
    const { audit, run } = fixture();
    audit.record.mockRejectedValue(new Error('audit failed'));
    await expect(run()).rejects.toThrow('audit failed');
  });
});
