import { describe, expect, it, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const provider = '00000000-0000-4000-8000-000000000011';
const input = { variant_id: id, base_minor: '1000' };
const rule = { id, market_id: null, product_id: null, variant_id: null, global_scope: true, priority: 100, rule_type: 'markup_fixed', rate: null, fixed_minor: 25n, minimum_minor: 0n };

function fixture(enabled: boolean, rules: unknown[] = [rule]) {
  const findMany = vi.fn(async () => rules);
  const prisma = {
    catalogProductVariants: { findUnique: vi.fn(async () => ({ id, relatedProductId: { id, market_id: id, relatedMarketId: { currency_code: 'THB' }, fromCatalogProductCategoriesProductId: [{ category_id: id }] },
      fromIntegrationProviderMappingsInternalVariantId: [{ relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { provider_id: provider } } } }],
    })) },
    catalogPricingRules: { findMany },
  } as unknown as PrismaService;
  return { service: new CatalogService(prisma, {} as AuditService, { get: () => enabled } as unknown as ConfigService), findMany };
}

describe('scoped pricing preview', () => {
  it('resolves stored rules without writing prices or calling providers', async () => {
    const { service, findMany } = fixture(true);
    await expect(service.previewScopedPrice({ ...input, provider_id: provider })).resolves.toEqual({ rule_id: id, currency_code: 'THB', retail_minor: '1025' });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ active: true, currency_code: 'THB' }) }));
  });
  it('accepts small Prisma decimal rates without exponential notation', async () => {
    const rate = new Prisma.Decimal('0.00000001');
    expect(rate.toString()).toBe('1e-8');
    const { service } = fixture(true, [{ ...rule, rule_type: 'markup_rate', rate }]);
    await expect(service.previewScopedPrice(input)).resolves.toEqual({ rule_id: id, currency_code: 'THB', retail_minor: '1000' });
  });
  it('rejects an unrelated provider, disabled extended scope, and ambiguous rules', async () => {
    await expect(fixture(true).service.previewScopedPrice({ ...input, provider_id: id })).rejects.toMatchObject({ status: 400 });
    await expect(fixture(false).service.previewScopedPrice({ ...input, provider_id: provider })).rejects.toMatchObject({ status: 503 });
    await expect(fixture(true, [rule, { ...rule }]).service.previewScopedPrice(input)).rejects.toMatchObject({ status: 409 });
    await expect(fixture(true, []).service.previewScopedPrice(input)).rejects.toMatchObject({ status: 404 });
  });
});
