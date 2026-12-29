import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { IntegrationAdminService } from './integration-admin.service.js';

describe('Rexzy stored preview pagination', () => {
  it('returns only counts in compact lists and reads variants on demand', async () => {
    const findMany = vi.fn().mockResolvedValue([{
      id: 'product', external_product_id: '123', name: 'Game', sync_state: 'staged', updated_at: new Date(),
      source_payload_redacted: { system: 'game-topup' },
      _count: { fromIntegrationProviderVariantsProviderProductId: 29 },
      fromIntegrationProviderVariantsProviderProductId: [],
    }]);
    const variants = vi.fn().mockResolvedValue([{
      external_variant_id: 'pack', name: 'Package', availability: 'unknown',
      input_contract: { state: 'verified_no_extra_fields', fields: [] },
      fromIntegrationProviderMappingsProviderVariantId: [],
      fromIntegrationProviderPricesProviderVariantId: [{ cost_numeric: '12.50', currency_code: 'THB' }],
    }]);
    const prisma = {
      integrationProviderProducts: { findMany, count: vi.fn().mockResolvedValue(1), findFirst: vi.fn().mockResolvedValue({ id: 'product' }) },
      integrationProviderVariants: { findMany: variants, count: vi.fn().mockResolvedValue(29) },
    };
    const service = new IntegrationAdminService(prisma as unknown as PrismaService, new ConfigService({}));
    const list = await service.catalogPreview('rexzy', 'game-topup', { page: 1, pageSize: 10 }, undefined, undefined, true);
    expect(list.items[0]).toMatchObject({ variant_count: 29, variants: [] });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ select: expect.objectContaining({
      fromIntegrationProviderVariantsProviderProductId: expect.objectContaining({ where: { id: { in: [] } } }),
    }) }));
    expect(variants).not.toHaveBeenCalled();
    const detail = await service.rexzyPreviewVariants('product', { page: 2, pageSize: 25 });
    expect(detail).toMatchObject({ product_id: 'product', total: 29, page: 2, data: [{ external_variant_id: 'pack', prices: [{ cost_numeric: '12.50' }] }] });
    expect(variants).toHaveBeenCalledWith(expect.objectContaining({ skip: 25, take: 25, where: { provider_product_id: 'product' } }));
  });

  it('rejects unknown or non-Rexzy products and compact requests for other providers', async () => {
    const prisma = { integrationProviderProducts: { findFirst: vi.fn().mockResolvedValue(null) } };
    const service = new IntegrationAdminService(prisma as unknown as PrismaService, new ConfigService({}));
    await expect(service.rexzyPreviewVariants('other', { page: 1, pageSize: 25 })).rejects.toMatchObject({ status: 404 });
    await expect(service.catalogPreview('ads4u', 'game-topup', undefined, undefined, undefined, true)).rejects.toMatchObject({ status: 400 });
  });
});
