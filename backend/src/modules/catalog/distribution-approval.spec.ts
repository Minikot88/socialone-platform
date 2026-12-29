import { ConflictException, ForbiddenException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';
import { CatalogController } from './catalog.controller.js';
import { distributionPublicWhere } from './catalog-public-policy.js';

const id = '00000000-0000-4000-8000-000000000001';
const market = '00000000-0000-4000-8000-000000000002';
const actor = '00000000-0000-4000-8000-000000000003';
function fixture(enabled = true) {
  const product = { id, market_id: market, product_type: 'game', row_version: 1,
    fromGameGameDetailsProductId: { game_code: 'game' }, fromSocialServiceDetailsProductId: { platform_brand_id: 'platform' },
    fromCatalogProductVariantsProductId: [
    { id: 'variant', status: 'active', fromGameVariantDetailsVariantId: { game_id: id }, fromDigitalMembershipDetailsVariantId: { delivery_method: 'code' }, fromIntegrationProviderMappingsInternalVariantId: [{ id: 'mapping', provider_variant_id: 'provider', active: true, verification_state: 'verified', region_match: 'exact', input_match: 'exact' }] },
  ] };
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ status: 'published', row_version: 1 }]),
    catalogProducts: { findUnique: vi.fn().mockResolvedValue(product), update: vi.fn().mockResolvedValue({}) },
    catalogDistributionApprovals: { findUnique: vi.fn().mockResolvedValue(null), upsert: vi.fn().mockResolvedValue({ product_id: id, status: 'revoked' }) },
  };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const db = { ...tx, $transaction: (fn: (client: typeof tx) => unknown) => fn(tx) };
  const service = new CatalogService(db as never, audit as never, { get: () => enabled } as never);
  return { service, tx, product, audit };
}
afterEach(() => { vi.unstubAllEnvs(); });
describe('distribution approval', () => {
  it('closes public reads by default and requires active unexpired approval when enabled', () => {
    vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'false');
    expect(distributionPublicWhere()).toEqual({ AND: [{ id: { in: [] } }] });
    vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'true');
    expect(distributionPublicWhere()).toMatchObject({ fromCatalogDistributionApprovalProductId: { is: { status: 'approved', OR: expect.any(Array) } } });
  });
  it('binds approval to market and mapping changes and expiry', async () => {
    const { service, tx, product } = fixture();
    const state = await service.distributionApprovalForAdmin(id);
    if (!state.enabled) throw new Error('Expected enabled');
    tx.catalogDistributionApprovals.findUnique.mockResolvedValue({ status: 'approved', market_id: market, scope_fingerprint: state.scope_fingerprint, expires_at: null } as never);
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(true);
    product.fromCatalogProductVariantsProductId[0]!.fromIntegrationProviderMappingsInternalVariantId[0]!.active = false;
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(false);
    tx.catalogDistributionApprovals.findUnique.mockResolvedValue({ status: 'approved', market_id: market, scope_fingerprint: state.scope_fingerprint, expires_at: new Date(0) } as never);
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(false);
  });
  it('rejects stale scope and revokes publication with an audit in the transaction', async () => {
    const { service, tx, audit } = fixture();
    const state = await service.distributionApprovalForAdmin(id);
    if (!state.enabled) throw new Error('Expected enabled');
    const input = { status: 'revoked', evidence_ref: 'review-123', expected_scope_fingerprint: state.scope_fingerprint, expected_product_version: 1 };
    await expect(service.setDistributionApproval(id, { ...input, expected_scope_fingerprint: '0'.repeat(64) }, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogDistributionApprovals.upsert).not.toHaveBeenCalled();
    await service.setDistributionApproval(id, input, actor);
    expect(tx.catalogProducts.update).toHaveBeenCalledWith({ where: { id }, data: { row_version: { increment: 1 }, status: 'draft', published_at: null } });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ actorUserId: actor, action: 'catalog.distribution.revoked' }), tx);
  });
  it('invalidates approval when game, social or membership identity changes', async () => {
    const { service, tx, product } = fixture();
    const state = await service.distributionApprovalForAdmin(id);
    if (!state.enabled) throw new Error('Expected enabled');
    tx.catalogDistributionApprovals.findUnique.mockResolvedValue({ status: 'approved', market_id: market, scope_fingerprint: state.scope_fingerprint, expires_at: null } as never);
    product.fromGameGameDetailsProductId.game_code = 'other';
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(false);
    product.fromGameGameDetailsProductId.game_code = 'game';
    product.fromSocialServiceDetailsProductId.platform_brand_id = 'other';
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(false);
    product.fromSocialServiceDetailsProductId.platform_brand_id = 'platform';
    product.fromCatalogProductVariantsProductId[0]!.fromDigitalMembershipDetailsVariantId.delivery_method = 'manual';
    expect(await service.hasDistributionApproval(tx as never, id)).toBe(false);
  });
  it('does not access the new table when disabled and rejects non-owner requests', async () => {
    const { service, tx } = fixture(false);
    expect(await service.distributionApprovalForAdmin(id)).toEqual({ enabled: false });
    await expect(service.setDistributionApproval(id, {}, actor)).rejects.toThrow();
    expect(tx.catalogDistributionApprovals.findUnique).not.toHaveBeenCalled();
    const controller = new CatalogController(service, { isOwner: async () => false } as never);
    await expect(controller.distributionApprovalState({ user: { id: actor } }, id)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.distributionApproval({ user: { id: actor } }, id, {})).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('does not add a variant to a published product', async () => {
    const { service, tx } = fixture();
    tx.catalogProducts.update.mockResolvedValueOnce({ status: 'published' } as never);
    await expect(service.createVariant(id, { sku: 'test', name: 'Test', unit_id: market, quantity: '1', fulfillment_mode: 'manual' }, actor))
      .rejects.toBeInstanceOf(ConflictException);
  });
  it('rejects late domain initialization after publication and incomplete approval', async () => {
    const { service, tx, product } = fixture();
    const initialize = vi.fn();
    await expect(service.initializeDraftScope(id, 'game', null, 'game.create', actor, initialize)).rejects.toBeInstanceOf(ConflictException);
    expect(initialize).not.toHaveBeenCalled();
    product.fromGameGameDetailsProductId = null as never;
    const state = await service.distributionApprovalForAdmin(id);
    if (!state.enabled) throw new Error('Expected enabled');
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'draft', row_version: 1 }]);
    await expect(service.setDistributionApproval(id, { status: 'approved', evidence_ref: 'review-123',
      expected_scope_fingerprint: state.scope_fingerprint, expected_product_version: 1 }, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogDistributionApprovals.upsert).not.toHaveBeenCalled();
  });
});
