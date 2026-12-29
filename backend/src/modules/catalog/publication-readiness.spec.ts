import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000001';
const actor = '00000000-0000-4000-8000-000000000002';
const mapping = (code: string) => ({ active: true, verification_state: 'verified', region_match: 'exact', input_match: 'compatible',
  relatedProviderVariantId: { availability: 'available', relatedProviderProductId: { sync_state: 'staged', relatedProviderAccountId: { status: 'active', relatedProviderId: { code, status: 'read_only' } } } } });
const variant = (provider = 'rexzy') => ({ id, fulfillment_mode: 'redirect', fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 2500n }],
  fromCatalogInventoryItemsVariantId: [], fromIntegrationProviderMappingsInternalVariantId: [mapping(provider)] });
const product = () => ({ product_type: 'game', relatedMarketId: { active: true, currency_code: 'THB' },
  fromSocialServiceDetailsProductId: null, fromCatalogProductCategoriesProductId: [{ category_id: 'category' }],
  fromCatalogProductVariantsProductId: [variant()] });

function fixture(value = product(), approved = false) {
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id }]), catalogProducts: {
    findUnique: vi.fn().mockResolvedValue(value), update: vi.fn().mockResolvedValue({ id, status: 'published' }),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  } };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const db = { $transaction: (fn: (client: typeof tx) => unknown) => fn(tx) };
  const catalog = new CatalogService(db as never, audit as never, { get: (key: string) => key === 'CATALOG_PRICE_POLICY_APPROVED' || approved } as never);
  vi.spyOn(catalog, 'hasDistributionApproval').mockResolvedValue(true);
  const policy = vi.spyOn(catalog, 'assertPricePolicy').mockResolvedValue(undefined);
  return { tx, audit, catalog, policy };
}

describe('catalog publication readiness', () => {
  it('batches draft readiness on the selected page without exposing provider or pricing records', async () => {
    const rows = [{ id, status: 'draft' }, { id: actor, status: 'published' }];
    const findMany = vi.fn().mockResolvedValueOnce(rows).mockResolvedValueOnce([{ ...product(), id }]);
    const tx = { catalogProducts: { count: vi.fn().mockResolvedValue(32), findMany } };
    const db = { $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)) };
    const catalog = new CatalogService(db as never, {} as never, { get: () => false } as never);
    const page = await catalog.adminProducts({ readiness: 'true', category: actor, page: 2, pageSize: 25 });
    expect(page).toEqual({ total: 32, page: 2, pageSize: 25, data: [
      { ...rows[0], readiness: { product_id: id, eligible: false, blockers: [
        'DISTRIBUTION_RIGHTS_REQUIRED', 'APPROVED_PRICE_POLICY_REQUIRED', 'VERIFIED_AVAILABLE_VARIANT_REQUIRED',
      ] } }, { ...rows[1], readiness: null },
    ] });
    expect(findMany).toHaveBeenNthCalledWith(1, expect.objectContaining({ skip: 25, take: 25,
      where: { fromCatalogProductCategoriesProductId: { some: { category_id: actor } } } }));
    expect(findMany).toHaveBeenNthCalledWith(2, expect.objectContaining({ where: { id: { in: [id] }, status: 'draft' } }));
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), expect.objectContaining({ isolationLevel: 'RepeatableRead' }));
  });

  it('keeps the original list lean and bounds readiness before starting a database transaction', async () => {
    const rows = [{ id, status: 'draft' }];
    const tx = { catalogProducts: { count: vi.fn().mockResolvedValue(1), findMany: vi.fn().mockResolvedValue(rows) } };
    const db = { $transaction: vi.fn((fn: (client: typeof tx) => unknown) => fn(tx)) };
    const catalog = new CatalogService(db as never, {} as never);
    await expect(catalog.adminProducts({ readiness: 'true', pageSize: 26 })).rejects.toBeInstanceOf(BadRequestException);
    expect(db.$transaction).not.toHaveBeenCalled();
    await expect(catalog.adminProducts({ pageSize: 100 })).resolves.toMatchObject({ data: rows });
    expect(tx.catalogProducts.findMany).toHaveBeenCalledTimes(1);
  });

  it('blocks publication without owner-approved pricing policy', async () => {
    const { tx, audit } = fixture();
    const catalog = new CatalogService({} as never, audit as never, { get: () => false } as never);
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
      eligible: false, blockers: expect.arrayContaining(['APPROVED_PRICE_POLICY_REQUIRED']),
    });
  });
  it('blocks a legacy price when the active rule no longer matches', async () => {
    const { catalog, tx, policy } = fixture();
    policy.mockRejectedValueOnce(new BadRequestException('Price does not match'));
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
      eligible: false, blockers: expect.arrayContaining(['PRICE_POLICY_MATCH_REQUIRED']),
    });
    expect(policy).toHaveBeenCalledWith(tx, id, 'THB', 2500n, expect.any(Date));
  });
  it('never lets one valid variant authorize a sibling with an absent or off-policy price', async () => {
    const sibling = { ...variant(), id: actor };
    for (const missing of [true, false]) {
      const { catalog, tx, policy } = fixture({ ...product(), fromCatalogProductVariantsProductId: [
        variant(), { ...sibling, fromCatalogPricesVariantId: missing ? [] : sibling.fromCatalogPricesVariantId },
      ] });
      if (!missing) policy.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new BadRequestException('Price changed'));
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
        eligible: false, blockers: expect.arrayContaining([missing ? 'EFFECTIVE_RETAIL_PRICE_REQUIRED' : 'PRICE_POLICY_MATCH_REQUIRED']),
      });
    }
  });

  it('requires verified sources for every active variant but allows an out-of-stock verified sibling', async () => {
    const second = { ...variant(), id: actor, fulfillment_mode: 'automatic' };
    for (const active of [false, true]) {
      const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [variant(), {
        ...second, fromIntegrationProviderMappingsInternalVariantId: [{ ...mapping('rexzy'), active }],
      }] });
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
        eligible: active, blockers: active ? [] : ['VERIFIED_AVAILABLE_VARIANT_REQUIRED'],
      });
    }
  });

  it('requires a mapping for an automatic non-code sibling even when another option can fulfill', async () => {
    for (const mode of ['automatic', 'manual', 'redirect']) {
      const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [variant(), {
        ...variant(), id: actor, fulfillment_mode: mode, fromIntegrationProviderMappingsInternalVariantId: [],
      }] });
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
        eligible: mode !== 'automatic', blockers: mode === 'automatic' ? ['VERIFIED_AVAILABLE_VARIANT_REQUIRED'] : [],
      });
    }
  });

  it('blocks publication of an automatic game backed only by delivery codes', async () => {
    const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [{
      ...variant(), fulfillment_mode: 'automatic', fromCatalogInventoryItemsVariantId: [
        { id, fromDigitalDeliveryCodesInventoryItemId: { id, allocated_order_item_id: null, redeemed_at: null } },
      ],
    }] } as never);
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
      eligible: false, blockers: expect.arrayContaining(['VERIFIED_AVAILABLE_VARIANT_REQUIRED']),
    });
  });
  it('requires an unallocated, unredeemed delivery code for prepaid and code memberships', async () => {
    for (const type of ['prepaid', 'membership']) {
      for (const code of [null, { id, allocated_order_item_id: id, redeemed_at: null },
        { id, allocated_order_item_id: null, redeemed_at: new Date() }, { id, allocated_order_item_id: null, redeemed_at: null }]) {
        const value = { ...product(), product_type: type, fromCatalogProductVariantsProductId: [{
          ...variant(), fulfillment_mode: 'redirect', fromDigitalMembershipDetailsVariantId: { delivery_method: 'code' },
          fromCatalogInventoryItemsVariantId: [{ id, fromDigitalDeliveryCodesInventoryItemId: code }],
        }] };
        const { catalog, tx } = fixture(value as never);
        const result = await catalog.publicationReadiness(tx as never, id);
        expect(result.eligible).toBe(Boolean(code && !code.allocated_order_item_id && !code.redeemed_at));
      }
    }
  });
  it('rejects membership variants without a recognized delivery method even with redirect fulfillment', async () => {
    for (const details of [null, { delivery_method: 'unknown' }]) {
      const { catalog, tx } = fixture({ ...product(), product_type: 'membership', fromCatalogProductVariantsProductId: [{
        ...variant(), fulfillment_mode: 'redirect', fromDigitalMembershipDetailsVariantId: details,
      }] });
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({
        eligible: false, blockers: expect.arrayContaining(['VERIFIED_AVAILABLE_VARIANT_REQUIRED']),
      });
    }
  });

  it('publishes only after checking the locked product and records the audit in the transaction', async () => {
    const { catalog, tx, audit } = fixture();
    await expect(catalog.updateProduct(id, { status: 'published' }, actor)).resolves.toMatchObject({ id });
    expect(tx.$queryRaw).toHaveBeenCalledOnce();
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.product.update' }), tx);
  });

  it('publishes the inspected draft version and audits the transition in the same transaction', async () => {
    const { catalog, tx, audit } = fixture();
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'draft', row_version: 7 }]);
    await expect(catalog.setAdminPublication(id, { status: 'published', row_version: 7 }, actor))
      .resolves.toEqual({ product_id: id, status: 'published', row_version: 8 });
    expect(tx.catalogProducts.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id, status: 'draft', row_version: 7 },
      data: { status: 'published', published_at: expect.any(Date), row_version: { increment: 1 } },
    });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      actorUserId: actor, action: 'catalog.product.publish', entityId: id,
    }), tx);
  });

  it.each([
    { status: 'draft', row_version: 8 },
    { status: 'published', row_version: 7 },
    { status: 'archived', row_version: 7 },
  ])('rejects a concurrent change or invalid source status without a write (%o)', async current => {
    const { catalog, tx, audit } = fixture();
    tx.$queryRaw.mockResolvedValueOnce([current]);
    await expect(catalog.setAdminPublication(id, { status: 'published', row_version: 7 }, actor))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogProducts.findUnique).not.toHaveBeenCalled();
    expect(tx.catalogProducts.updateMany).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('blocks an ineligible publish but lets an operator withdraw a listing with lapsed approvals', async () => {
    const { catalog, tx, audit } = fixture();
    vi.mocked(catalog.hasDistributionApproval).mockResolvedValue(false);
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'draft', row_version: 7 }]);
    await expect(catalog.setAdminPublication(id, { status: 'published', row_version: 7 }, actor))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(tx.catalogProducts.updateMany).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'published', row_version: 8 }]);
    await expect(catalog.setAdminPublication(id, { status: 'draft', row_version: 8 }, actor))
      .resolves.toEqual({ product_id: id, status: 'draft', row_version: 9 });
    expect(tx.catalogProducts.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id, status: 'published', row_version: 8 },
      data: { status: 'draft', published_at: null, row_version: { increment: 1 } },
    });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'catalog.product.withdraw' }), tx);
  });

  it.each([
    { code: 'P2034' },
    { code: 'P2010', meta: { driverAdapterError: { cause: { originalCode: '40001', kind: 'TransactionWriteConflict' } } } },
  ])('turns a $code serialization failure into a reloadable conflict', async options => {
    const db = { $transaction: vi.fn().mockRejectedValue(new Prisma.PrismaClientKnownRequestError('Transaction conflict', { ...options, clientVersion: 'test' })) };
    const catalog = new CatalogService(db as never, {} as never);
    await expect(catalog.setAdminPublication(id, { status: 'published', row_version: 7 }, actor))
      .rejects.toBeInstanceOf(ConflictException);
    expect(db.$transaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { isolationLevel: 'Serializable' });
  });

  it('does not misreport unrelated raw query failures as concurrent edits', async () => {
    const failure = new Prisma.PrismaClientKnownRequestError('Query failed', { code: 'P2010', clientVersion: 'test' });
    const db = { $transaction: vi.fn().mockRejectedValue(failure) };
    const catalog = new CatalogService(db as never, {} as never);
    await expect(catalog.setAdminPublication(id, { status: 'published', row_version: 7 }, actor)).rejects.toBe(failure);
  });

  it('rejects draft creation as published and mixed publication changes before writes', async () => {
    const { catalog, tx } = fixture();
    await expect(catalog.createProduct({ canonical_id: 'game', market_id: id, product_type: 'game', slug: 'game', name: 'Game', status: 'published' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    await expect(catalog.updateProduct(id, { status: 'published', name: 'Changed' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
  });

  it('reports missing market, category, compliance, price and stock without publishing', async () => {
    const bad = { ...product(), product_type: 'social_service', relatedMarketId: { active: false, currency_code: 'THB' },
      fromSocialServiceDetailsProductId: null, fromCatalogProductCategoriesProductId: [],
      fromCatalogProductVariantsProductId: [{ ...variant(), fulfillment_mode: 'automatic', fromCatalogPricesVariantId: [] }] };
    const { catalog, tx } = fixture(bad);
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({ eligible: false, blockers: [
      'MARKET_DISABLED', 'ACTIVE_CATEGORY_REQUIRED', 'COMPLIANCE_APPROVAL_REQUIRED', 'EFFECTIVE_RETAIL_PRICE_REQUIRED', 'VERIFIED_AVAILABLE_VARIANT_REQUIRED',
    ] });
    await expect(catalog.updateProduct(id, { status: 'published' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
  });

  it('requires commercial approval for ADS4U and enabled configuration for BYShop', async () => {
    for (const provider of ['ads4u', 'byshop', 'unknown']) {
      const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [variant(provider)] });
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({ eligible: false });
    }
    const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [variant('ads4u')] }, true);
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({ eligible: true });
  });

  it('rejects unknown stock, unverified mappings and missing products', async () => {
    const v = variant();
    const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [{ ...v, fulfillment_mode: 'automatic',
      fromIntegrationProviderMappingsInternalVariantId: [{ ...mapping('rexzy'), active: false }] }] });
    await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({ eligible: false });
    tx.catalogProducts.findUnique.mockResolvedValueOnce(null as never);
    await expect(catalog.publicationReadiness(tx as never, id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects unavailable or removed provider variants even for redirect fulfillment', async () => {
    const m = mapping('rexzy');
    for (const provider of [
      { ...m.relatedProviderVariantId, availability: 'unknown' },
      { ...m.relatedProviderVariantId, relatedProviderProductId: { ...m.relatedProviderVariantId.relatedProviderProductId, sync_state: 'unavailable' } },
    ]) {
      const { catalog, tx } = fixture({ ...product(), fromCatalogProductVariantsProductId: [{ ...variant(),
        fromIntegrationProviderMappingsInternalVariantId: [{ ...m, relatedProviderVariantId: provider }] }] });
      await expect(catalog.publicationReadiness(tx as never, id)).resolves.toMatchObject({ eligible: false });
    }
  });
});
