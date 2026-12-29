import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { publicProductWhere } from '../catalog/catalog-public-policy.js';
import { IntegrationAdminService } from './integration-admin.service.js';
import { providerCatalogReadiness } from './provider-catalog-readiness.js';
import { RexzyReadClient } from './rexzy-read-client.js';

afterEach(() => vi.restoreAllMocks());

function fixture() {
  const count = () => vi.fn().mockResolvedValue(0);
  return {
    integrationProviderProducts: { groupBy: vi.fn().mockResolvedValue([{ sync_state: 'staged', _count: { _all: 73 } }]) },
    integrationProviderVariants: { groupBy: vi.fn().mockResolvedValue([{ availability: 'available', _count: { _all: 863 } }, { availability: 'unavailable', _count: { _all: 6 } }]) },
    integrationProviderPrices: { groupBy: vi.fn().mockResolvedValue([{ currency_code: 'THB', pricing_basis: 'provider_package_total', _count: { _all: 863 } }]) },
    integrationProviderSyncRuns: { findFirst: vi.fn().mockResolvedValue({ finished_at: new Date('2026-01-01'), items_seen: 73 }) },
    integrationProviderMappings: { count: count() },
    catalogProducts: { count: count() },
    catalogProductVariants: { count: count() },
    integrationProviderAccounts: { findMany: vi.fn().mockResolvedValue([{ id: 'account' }]) },
  };
}

describe('stored provider catalog readiness', () => {
  it('keeps provider cost and availability separate from publication and retail readiness', async () => {
    const db = fixture();
    db.integrationProviderMappings.count.mockResolvedValueOnce(863);
    db.catalogProducts.count.mockResolvedValueOnce(67);
    const now = new Date('2026-02-01T00:00:00Z');
    const result = await providerCatalogReadiness(db as unknown as PrismaService, 'account', now);
    expect(result).toMatchObject({
      source: 'stored_read_only', data_written: false, provider_products: 73, provider_variants: 869,
      provider_variant_availability: { available: 863, unavailable: 6 },
      provider_price_records: [{ currency_code: 'THB', pricing_basis: 'provider_package_total', count: 863 }],
      mappings: 863, verified_compatible_mappings: 0, active_verified_mappings: 0,
      mapped_canonical_products: 67, public_mapped_products: 0, priced_canonical_variants: 0,
    });
    expect(result.blockers).toEqual(['MAPPING_REVIEW_REQUIRED', 'PUBLICATION_OR_MARKET_APPROVAL_REQUIRED', 'NO_ACTIVE_CANONICAL_VARIANTS', 'NO_EFFECTIVE_RETAIL_PRICES']);
    expect(db.catalogProducts.count).toHaveBeenLastCalledWith({ where: expect.objectContaining(publicProductWhere) });
    expect(db.integrationProviderMappings.count).toHaveBeenLastCalledWith({ where: expect.objectContaining({
      active: true, verification_state: 'verified', region_match: { in: ['exact', 'compatible'] }, input_match: { in: ['exact', 'compatible'] },
    }) });
    expect(db.catalogProductVariants.count).toHaveBeenLastCalledWith({ where: expect.objectContaining({
      status: 'active', relatedProductId: publicProductWhere,
      fromCatalogPricesVariantId: { some: { effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] } },
    }) });
  });

  it('does not infer missing provider variants or prices from a staged catalog', async () => {
    const db = fixture();
    db.integrationProviderVariants.groupBy.mockResolvedValue([]);
    db.integrationProviderPrices.groupBy.mockResolvedValue([]);
    db.integrationProviderSyncRuns.findFirst.mockResolvedValue(null);
    const result = await providerCatalogReadiness(db as unknown as PrismaService, 'account');
    expect(result.blockers).toEqual(['NO_COMPLETE_CATALOG_SNAPSHOT', 'NO_STORED_PROVIDER_VARIANTS', 'NO_CANONICAL_MAPPINGS']);
    expect(result.provider_price_records).toEqual([]);
  });

  it('rejects missing or ambiguous accounts before reading catalog data', async () => {
    for (const accounts of [[], [{ id: 'a' }, { id: 'b' }]]) {
      const db = fixture();
      db.integrationProviderAccounts.findMany.mockResolvedValue(accounts);
      const transaction = vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn({ ...db, $executeRaw: vi.fn() }));
      const service = new IntegrationAdminService({ ...db, $transaction: transaction } as unknown as PrismaService, new ConfigService());
      await expect(service.catalogReadiness('rexzy')).rejects.toBeInstanceOf(NotFoundException);
      expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'RepeatableRead', timeout: 30_000 });
      expect(db.integrationProviderProducts.groupBy).not.toHaveBeenCalled();
      expect(db.integrationProviderAccounts.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
        environment: 'production', account_code: 'development-read-only', read_enabled: true, live_order_enabled: false,
      }) }));
    }
  });

  it('returns an empty stored preview without calling the provider', async () => {
    const products = vi.spyOn(RexzyReadClient.prototype, 'products');
    const service = new IntegrationAdminService({
      integrationProviderProducts: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
    } as unknown as PrismaService, new ConfigService());
    const result = await service.catalogPreview('rexzy');
    expect(result).toMatchObject({ source: 'stored_read_only', items: [], product_count: 0, data_written: false });
    expect(products).not.toHaveBeenCalled();
    products.mockRestore();
  });
});
