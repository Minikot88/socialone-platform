import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SocialService } from './social.service.js';
import { CatalogService } from '../catalog/catalog.service.js';

const id = '11111111-1111-4111-8111-111111111111';
const actor = '22222222-2222-4222-8222-222222222222';

function fixture(status = 'draft', review = 'pending') {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id, status, row_version: 7 }]),
    socialServiceDetails: {
      findUnique: vi.fn().mockResolvedValue({ min_quantity: 10, max_quantity: 100, compliance_review: review }),
      update: vi.fn().mockResolvedValue({}),
    },
    catalogProducts: {
      update: vi.fn().mockResolvedValue({ id, status }),
      findUnique: vi.fn().mockResolvedValue({ product_type: 'social_service', relatedMarketId: { active: true, currency_code: 'THB' },
        fromSocialServiceDetailsProductId: { compliance_review: review }, fromCatalogProductCategoriesProductId: [{ category_id: 'category' }],
        fromCatalogProductVariantsProductId: [{ id, fulfillment_mode: 'redirect', fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 2500n }], fromCatalogInventoryItemsVariantId: [],
          fromIntegrationProviderMappingsInternalVariantId: [{ active: true, verification_state: 'verified', region_match: 'exact', input_match: 'compatible',
            relatedProviderVariantId: { availability: 'available', relatedProviderProductId: { sync_state: 'staged', relatedProviderAccountId: { status: 'active', relatedProviderId: { code: 'rexzy', status: 'read_only' } } } } }],
        }],
      }),
      findFirst: vi.fn().mockResolvedValue({ id, status: 'published', row_version: 8, fromCatalogProductVariantsProductId: [] }),
    },
  };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const catalog = new CatalogService({} as never, audit as never, { get: (key: string) => key === 'CATALOG_PRICE_POLICY_APPROVED' } as never);
  vi.spyOn(catalog, 'hasDistributionApproval').mockResolvedValue(true);
  vi.spyOn(catalog, 'assertPricePolicy').mockResolvedValue(undefined);
  const service = new SocialService({
    $transaction: (callback: (client: typeof tx) => unknown) => callback(tx),
  } as never, catalog, audit as never);
  const detail = vi.spyOn(service, 'adminDetail').mockResolvedValue({ id } as never);
  return { service, tx, audit, detail, catalog };
}

describe('social service review and publication', () => {
  it('revalidates a published service after a market change', async () => {
    const { service, catalog, tx, audit } = fixture('published', 'approved');
    const check = vi.spyOn(catalog, 'assertPublicationEligible').mockRejectedValueOnce(new BadRequestException('Price mismatch'));
    await expect(service.update(id, { market_id: '33333333-3333-4333-8333-333333333333' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(check).toHaveBeenCalledWith(tx, id);
    expect(audit.record).not.toHaveBeenCalled();
  });
  it('requires a version for review and publication and rejects stale decisions before writes', async () => {
    const { service, tx, audit } = fixture();
    await expect(service.update(id, { compliance_review: 'approved' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(id, { status: 'published' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update(id, { compliance_review: 'approved', expected_version: 6 }, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('keeps approval separate from publication and returns changed published reviews to draft', async () => {
    const { service, tx, audit } = fixture('published', 'pending');
    await expect(service.update(id, { compliance_review: 'approved', status: 'published', expected_version: 7 }, actor)).rejects.toBeInstanceOf(BadRequestException);
    await service.update(id, { compliance_review: 'approved', expected_version: 7 }, actor);
    expect(tx.catalogProducts.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'draft', published_at: null, row_version: { increment: 1 } }),
    }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'social.service.update' }), tx);
  });

  it('publishes only an already approved version and audits in the transaction', async () => {
    const { service, tx, audit } = fixture('draft', 'approved');
    await service.update(id, { status: 'published', expected_version: 7 }, actor);
    expect(tx.catalogProducts.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'published', published_at: expect.any(Date) }),
    }));
    expect(audit.record).toHaveBeenCalledWith(expect.any(Object), tx);
  });

  it('returns the updated version from the same transaction', async () => {
    const { service, tx, detail } = fixture('draft', 'approved');
    detail.mockRestore();
    const result = await service.update(id, { status: 'published', expected_version: 7 }, actor);
    expect(result).toMatchObject({ id, status: 'published', row_version: 8 });
    expect(tx.catalogProducts.findFirst).toHaveBeenCalledOnce();
  });

  it('checks the locked current state before resume and propagates audit failure', async () => {
    const pending = fixture('draft', 'pending');
    await expect(pending.service.setServiceAvailability(id, true, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(pending.tx.catalogProducts.update).not.toHaveBeenCalled();
    const approved = fixture('draft', 'approved');
    approved.audit.record.mockRejectedValueOnce(new Error('audit unavailable'));
    await expect(approved.service.setServiceAvailability(id, true, actor)).rejects.toThrow('audit unavailable');
    expect(approved.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'social.service.resume' }), approved.tx);
  });

  it('rejects missing products and invalid combined quantity bounds', async () => {
    const { service, tx } = fixture();
    await expect(service.update(id, { min_quantity: 101 }, actor)).rejects.toBeInstanceOf(BadRequestException);
    tx.$queryRaw.mockResolvedValueOnce([]);
    await expect(service.update(id, { name: 'Example' }, actor)).rejects.toBeInstanceOf(NotFoundException);
    tx.socialServiceDetails.findUnique.mockResolvedValueOnce(null);
    await expect(service.setServiceAvailability(id, true, actor)).rejects.toBeInstanceOf(ConflictException);
  });
});
