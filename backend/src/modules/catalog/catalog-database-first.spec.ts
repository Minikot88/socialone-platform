import { afterEach, describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000001';
afterEach(() => vi.unstubAllGlobals());

describe('public catalog database-first reads', () => {
  it('serves browse, filters, detail and stock from persistence without provider transport', async () => {
    const transport = vi.fn(() => { throw new Error('Unexpected external request'); });
    vi.stubGlobal('fetch', transport);
    const findMany = vi.fn().mockResolvedValue([]);
    const findFirst = vi.fn().mockResolvedValue({ id, fromCatalogProductVariantsProductId: [] });
    const stock = vi.fn().mockResolvedValue({
      status: 'active', fulfillment_mode: 'automatic', relatedProductId: { product_type: 'game' },
      _count: { fromCatalogInventoryItemsVariantId: 2 },
      fromCatalogInventoryItemsVariantId: [{ id: 'stock' }],
    });
    const prisma = {
      catalogProducts: { count: vi.fn().mockResolvedValue(0), findMany, findFirst },
      catalogProductVariants: { findFirst: stock },
      $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
    };
    const catalog = new CatalogService(prisma as never, {} as never);
    await expect(catalog.list({})).resolves.toMatchObject({ data: [], total: 0 });
    await expect(catalog.list({ q: 'game', page: 2, pageSize: 10 })).resolves.toMatchObject({ data: [], page: 2 });
    await expect(catalog.detail(id)).resolves.toMatchObject({ id });
    await expect(catalog.availability(id)).resolves.toMatchObject({ stock_available: 1 });
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(stock).toHaveBeenCalledTimes(1);
    expect(transport).not.toHaveBeenCalled();
  });
});
