import { afterEach, describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';
import { publicProductWhere } from './catalog-public-policy.js';

const id = '00000000-0000-4000-8000-000000000001';
afterEach(() => vi.unstubAllGlobals());

describe('catalog pipeline read acceptance', () => {
  it.each(['homepage', 'search', 'filter', 'pagination'] as const)(
    '%s queries persisted eligible products without external transport', async (flow) => {
      const fetch = vi.fn(() => { throw new Error('Unexpected provider request'); });
      vi.stubGlobal('fetch', fetch);
      const findMany = vi.fn().mockResolvedValue([]);
      const count = vi.fn().mockResolvedValue(0);
      const service = new CatalogService({
        catalogProducts: { findMany, count },
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
      } as never, {} as never);
      const query = flow === 'search' ? { q: 'fixture' } :
        flow === 'filter' ? { productType: 'game' } :
        flow === 'pagination' ? { page: 2, pageSize: 10 } : {};
      await expect(service.list(query)).resolves.toMatchObject({ data: [], total: 0 });
      expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining(publicProductWhere),
        skip: flow === 'pagination' ? 10 : 0,
      }));
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('keeps unknown inventory distinct from verified stock', async () => {
    const service = new CatalogService({
      catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({
        status: 'active', fulfillment_mode: 'automatic', relatedProductId: { product_type: 'game' },
        _count: { fromCatalogInventoryItemsVariantId: 0 },
        fromCatalogInventoryItemsVariantId: [],
      }) },
    } as never, {} as never);
    const result = await service.availability(id);
    expect(result.stock_available).toBeNull();
    expect(result.available).toBe(false);
  });
});
