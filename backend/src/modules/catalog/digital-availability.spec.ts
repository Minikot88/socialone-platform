import { expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000501';

it('excludes code-linked stock from game cards and variant availability', async () => {
  const variant = { status: 'active', fulfillment_mode: 'automatic', relatedProductId: { product_type: 'game' },
    _count: { fromCatalogInventoryItemsVariantId: 1 }, fromCatalogPricesVariantId: [],
    fromCatalogInventoryItemsVariantId: [{ fromDigitalDeliveryCodesInventoryItemId: { allocated_order_item_id: null, redeemed_at: null } }] };
  const product = { product_type: 'game', fromCatalogProductImagesProductId: [], fromCatalogProductVariantsProductId: [variant] };
  const catalog = new CatalogService({
    catalogProducts: { count: vi.fn().mockResolvedValue(1), findMany: vi.fn().mockResolvedValue([product]) },
    catalogProductVariants: { findFirst: vi.fn().mockResolvedValue(variant) },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  } as never, {} as never);
  expect((await catalog.list({})).data[0]?.fromCatalogProductVariantsProductId[0]?.stock_available).toBe(0);
  await expect(catalog.availability(id)).resolves.toEqual({ available: false, stock_available: 0 });
});

it('counts only unallocated delivery codes for public prepaid availability', async () => {
  const findFirst = vi.fn().mockResolvedValue({
    status: 'active', fulfillment_mode: 'redirect', relatedProductId: { product_type: 'prepaid' },
    fromDigitalMembershipDetailsVariantId: null, _count: { fromCatalogInventoryItemsVariantId: 4 },
    fromCatalogInventoryItemsVariantId: [
      { fromDigitalDeliveryCodesInventoryItemId: null },
      { fromDigitalDeliveryCodesInventoryItemId: { allocated_order_item_id: id, redeemed_at: null } },
      { fromDigitalDeliveryCodesInventoryItemId: { allocated_order_item_id: null, redeemed_at: new Date() } },
      { fromDigitalDeliveryCodesInventoryItemId: { allocated_order_item_id: null, redeemed_at: null } },
    ],
  });
  const catalog = new CatalogService({ catalogProductVariants: { findFirst } } as never, {} as never);
  await expect(catalog.availability(id)).resolves.toEqual({ available: true, stock_available: 1 });
  const select = findFirst.mock.calls[0]?.[0].select;
  expect(select.fromCatalogInventoryItemsVariantId.select.fromDigitalDeliveryCodesInventoryItemId.select)
    .toEqual({ id: true, allocated_order_item_id: true, redeemed_at: true });
});

it('fails closed for membership without recognized delivery details', async () => {
  for (const details of [null, { delivery_method: 'unknown' }]) {
    const catalog = new CatalogService({ catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({
      status: 'active', fulfillment_mode: 'redirect', relatedProductId: { product_type: 'membership' },
      fromDigitalMembershipDetailsVariantId: details, _count: { fromCatalogInventoryItemsVariantId: 0 },
      fromCatalogInventoryItemsVariantId: [],
    }) } } as never, {} as never);
    await expect(catalog.availability(id)).resolves.toEqual({ available: false, stock_available: 0 });
  }
});

it('does not expose stock for an unclassified membership in public listings', async () => {
  const product = { product_type: 'membership', fromCatalogProductImagesProductId: [],
    fromCatalogProductVariantsProductId: [{ fromDigitalMembershipDetailsVariantId: null,
      _count: { fromCatalogInventoryItemsVariantId: 1 }, fromCatalogInventoryItemsVariantId: [{ id }],
      fromCatalogPricesVariantId: [] }] };
  const catalog = new CatalogService({ catalogProducts: {
    count: vi.fn().mockResolvedValue(1), findMany: vi.fn().mockResolvedValue([product]),
  }, $transaction: (queries: Promise<unknown>[]) => Promise.all(queries) } as never, {} as never);
  const result = await catalog.list({});
  expect(result.data[0]?.fromCatalogProductVariantsProductId[0]?.stock_available).toBe(0);
});
