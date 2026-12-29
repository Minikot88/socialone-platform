import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000001';
const actor = '00000000-0000-4000-8000-000000000002';
const market = '00000000-0000-4000-8000-000000000003';

function fixture() {
  type Product = { id: string; status: string; name: string; row_version: number; published_at: Date | null; market_id: string };
  let stored: Product = { id, status: 'published', name: 'Game', row_version: 1, published_at: new Date(), market_id: market };
  let auditFails = false;
  const auditError = new Error('audit failed');
  const audit = { record: vi.fn(async () => { if (auditFails) throw auditError; }) };
  const db = {
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      const pending = { ...stored };
      const tx = {
        $queryRaw: async () => [{ id, row_version: pending.row_version }],
        catalogProducts: {
          updateMany: async ({ data }: { data: Record<string, unknown> }) => {
            const nextVersion = pending.row_version + 1;
            Object.assign(pending, data);
            pending.row_version = nextVersion;
            return { count: 1 };
          },
          findUniqueOrThrow: async () => ({ ...pending }),
          findUnique: async () => ({
            product_type: 'game', relatedMarketId: { active: pending.market_id === market, currency_code: 'THB' },
            fromSocialServiceDetailsProductId: null, fromCatalogProductCategoriesProductId: [{ category_id: id }],
            fromCatalogProductVariantsProductId: [{ id, fulfillment_mode: 'redirect',
              fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 2500n }], fromCatalogInventoryItemsVariantId: [],
              fromIntegrationProviderMappingsInternalVariantId: [] }],
          }),
        },
      };
      const result = await run(tx);
      stored = pending;
      return result;
    },
  };
  const catalog = new CatalogService(db as never, audit as never, { get: (key: string) => key === 'CATALOG_PRICE_POLICY_APPROVED' } as never);
  vi.spyOn(catalog, 'hasDistributionApproval').mockResolvedValue(true);
  vi.spyOn(catalog, 'assertPricePolicy').mockResolvedValue(undefined);
  return { catalog, audit, auditError,
    state: () => stored, failAudit: () => { auditFails = true; } };
}

describe('catalog product update transaction', () => {
  it('rejects edits that invalidate a published product and rolls back', async () => {
    const f = fixture();
    await expect(f.catalog.updateProduct(id, { market_id: '00000000-0000-4000-8000-000000000004' }, actor))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(f.state()).toMatchObject({ market_id: market, status: 'published', row_version: 1 });
    expect(f.audit.record).not.toHaveBeenCalled();
  });

  it('rechecks valid published edits and rolls back if audit fails', async () => {
    const f = fixture();
    f.failAudit();
    await expect(f.catalog.updateProduct(id, { name: 'Updated' }, actor)).rejects.toBe(f.auditError);
    expect(f.state()).toMatchObject({ name: 'Game', row_version: 1 });
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.product.update' }), expect.any(Object));
  });

  it('allows an explicit return to draft and clears publication time', async () => {
    const f = fixture();
    await expect(f.catalog.updateProduct(id, { status: 'draft' }, actor))
      .resolves.toMatchObject({ status: 'draft', published_at: null, row_version: 2 });
  });
});
