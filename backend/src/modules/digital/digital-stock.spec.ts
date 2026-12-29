import { ConflictException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { CommerceService } from '../commerce/commerce.service.js';
import { DigitalService } from './digital.service.js';

const productId = '00000000-0000-4000-8000-000000000030';
const variantId = '00000000-0000-4000-8000-000000000031';
const inventoryId = '00000000-0000-4000-8000-000000000032';

it.each(['prepaid', 'membership'] as const)('counts only unexpired, unallocated encrypted stock for %s', async (type) => {
  const product = {
    id: productId,
    fromCatalogProductVariantsProductId: [{
      id: variantId, fromDigitalMembershipDetailsVariantId: type === 'membership' ? { delivery_method: 'code' } : null,
      fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: 500n }],
    }],
  };
  const stock = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ variant_id: variantId }]);
  const service = new DigitalService({
    catalogProducts: { findFirst: vi.fn().mockResolvedValue(product) },
    catalogInventoryItems: { findMany: stock },
  } as never, {} as never, {} as never);
  await expect(service.availability(type, productId)).resolves.toMatchObject({ available: false, fulfillment_ready: false });
  await expect(service.availability(type, productId)).resolves.toMatchObject({ available: true, fulfillment_ready: true });
  expect(stock).toHaveBeenCalledWith({
    where: {
      variant_id: { in: [variantId] }, state: 'available',
      OR: [{ expires_at: null }, { expires_at: { gt: expect.any(Date) } }],
      fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } },
    },
    select: { variant_id: true }, take: 1,
  });
});

it('requires ordinary stock for account plans and rejects unknown delivery even on redirects', async () => {
  const variant = { id: variantId, fulfillment_mode: 'automatic', fromDigitalMembershipDetailsVariantId: { delivery_method: 'account' },
    fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: 500n }] };
  const stock = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ variant_id: variantId }]);
  const service = new DigitalService({
    catalogProducts: { findFirst: vi.fn().mockResolvedValue({ id: productId, fromCatalogProductVariantsProductId: [variant] }) },
    catalogInventoryItems: { findMany: stock },
  } as never, {} as never, {} as never);
  const read = () => service.availability('membership', productId);
  await expect(read()).resolves.toMatchObject({ available: false });
  await expect(read()).resolves.toMatchObject({ available: true });
  expect(stock.mock.calls[0]?.[0].where.fromDigitalDeliveryCodesInventoryItemId).toEqual({ is: null });
  variant.fulfillment_mode = 'redirect';
  await expect(read()).resolves.toMatchObject({ available: true });
  variant.fromDigitalMembershipDetailsVariantId.delivery_method = 'unknown';
  await expect(read()).resolves.toMatchObject({ available: false });
  expect(stock).toHaveBeenCalledTimes(2);
});

it('rejects a stock change if fulfillment has already reserved the item', async () => {
  const record = vi.fn();
  const movement = vi.fn();
  const updateMany = vi.fn().mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: productId }]),
    catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalPrepaidDetailsVariantId: { variant_id: variantId } }) },
    catalogProducts: { update: vi.fn() },
    catalogInventoryItems: { updateMany, findUniqueOrThrow: vi.fn().mockResolvedValue({ id: inventoryId, state: 'void' }) },
    catalogInventoryMovements: { create: movement },
  };
  const service = new DigitalService({
    catalogInventoryItems: { findFirst: vi.fn().mockResolvedValue({ id: inventoryId, variant_id: variantId, state: 'available' }) },
    catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalPrepaidDetailsVariantId: { variant_id: variantId } }) },
    $transaction: (fn: (transaction: typeof tx) => object) => fn(tx),
  } as never, {} as never, { record } as never);
  const change = { state: 'void', reason: 'Fixture stock decision' };
  await expect(service.updateStockState(inventoryId, change, 'stock-admin')).rejects.toBeInstanceOf(ConflictException);
  expect(movement).not.toHaveBeenCalled();
  expect(record).not.toHaveBeenCalled();
  await expect(service.updateStockState(inventoryId, change, 'stock-admin')).resolves.toMatchObject({ id: inventoryId, state: 'void' });
  expect(updateMany).toHaveBeenLastCalledWith({
    where: { id: inventoryId, state: 'available', fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } } },
    data: { state: 'void' },
  });
  expect(movement).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ inventory_item_id: inventoryId, from_state: 'available', to_state: 'void', actor_user_id: 'stock-admin' }) });
  expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'digital.prepaid.stock.update', actorUserId: 'stock-admin' }), tx);
  expect(tx.catalogProducts.update).toHaveBeenCalledExactlyOnceWith({ where: { id: productId }, data: { row_version: { increment: 1 } } });
});

it('imports one encrypted inventory item with a valid initial movement and omits its code from the result and audit', async () => {
  vi.stubEnv('DIGITAL_DELIVERY_IMPORT_ENABLED', 'true');
  vi.stubEnv('DIGITAL_DELIVERY_ENCRYPTION_KEY', Buffer.alloc(32, 8).toString('base64url'));
  const code = 'isolated-stock-code';
  const createInventory = vi.fn().mockResolvedValue({ id: inventoryId });
  const createCode = vi.fn();
  const createMovement = vi.fn();
  const record = vi.fn();
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id: productId }]), catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalPrepaidDetailsVariantId: { variant_id: variantId } }) }, catalogProducts: { update: vi.fn() }, catalogInventoryItems: { findMany: vi.fn().mockResolvedValue([]), create: createInventory },
    digitalDeliveryCodes: { create: createCode }, catalogInventoryMovements: { create: createMovement } };
  try {
    const service = new DigitalService({
      catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalPrepaidDetailsVariantId: { variant_id: variantId } }) },
      $transaction: (fn: (transaction: typeof tx) => object) => fn(tx),
    } as never, {} as never, { record } as never);
    const result = await service.importStock(variantId, { codes: [code, code] }, 'stock-admin');
    expect(result).toEqual({ imported: 1, duplicate_count: 1 });
    expect(createInventory).toHaveBeenCalledOnce();
    expect(createCode).toHaveBeenCalledOnce();
    expect(Buffer.from(createCode.mock.calls[0]?.[0].data.ciphertext).includes(Buffer.from(code))).toBe(false);
    expect(createMovement).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({
      inventory_item_id: inventoryId, movement_type: 'release', to_state: 'available', actor_user_id: 'stock-admin',
    }) });
    expect(JSON.stringify(record.mock.calls)).not.toContain(code);
    expect(tx.catalogProducts.update).toHaveBeenCalledExactlyOnceWith({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'digital.prepaid.stock.import' }), tx);
  } finally {
    vi.unstubAllEnvs();
  }
});

it('shows prepaid inventory as unavailable in checkout preview until an unclaimed code exists', async () => {
  const count = vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(1);
  const commerce = new CommerceService({
    commerceCarts: { findFirst: vi.fn().mockResolvedValue({
      id: 'fixture-cart', currency_code: 'USD', market_id: 'fixture-market',
      fromCommerceCartItemsCartId: [{ id: 'fixture-item', variant_id: variantId, quantity: '1', input_data_redacted: {} }],
    }) },
    catalogProductVariants: {
      findUnique: vi.fn().mockResolvedValue({
        id: variantId, status: 'active', relatedProductId: { market_id: 'fixture-market', product_type: 'prepaid', status: 'published', name: 'Fixture prepaid' },
        fromCatalogPricesVariantId: [{ retail_minor: 500n }], fromCatalogInputSchemasVariantId: [],
      }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({ name: 'Fixture variant' }),
    },
    catalogInventoryItems: { count },
  } as never, {} as never, {} as never, {} as never);
  await expect(commerce.checkoutPreview('fixture-customer', 'fixture-cart')).resolves.toMatchObject({
    total_minor: '500', items: [{ available: false }],
  });
  await expect(commerce.checkoutPreview('fixture-customer', 'fixture-cart')).resolves.toMatchObject({ items: [{ available: true }] });
  expect(count).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
    variant_id: variantId, state: 'available', fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } },
  }) }));
});

it('rejects changing membership delivery method when inventory exists', async () => {
  const update = vi.fn();
  const audit = { record: vi.fn() };
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: productId, status: 'draft' }]),
    digitalMembershipDetails: { findUnique: vi.fn().mockResolvedValue({ delivery_method: 'code' }), update },
    catalogInventoryItems: { count: vi.fn().mockResolvedValue(1) },
  };
  const service = new DigitalService({
    catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id: variantId, product_id: productId }) },
    $transaction: (fn: (transaction: typeof tx) => object) => fn(tx),
  } as never, {} as never, audit as never);
  await expect(service.updateVariant('membership', variantId, { delivery_method: 'account' }, 'stock-admin'))
    .rejects.toBeInstanceOf(ConflictException);
  expect(update).not.toHaveBeenCalled();
  expect(audit.record).not.toHaveBeenCalled();
});

it('rechecks code eligibility under the stock lock before importing', async () => {
  vi.stubEnv('DIGITAL_DELIVERY_IMPORT_ENABLED', 'true');
  vi.stubEnv('DIGITAL_DELIVERY_ENCRYPTION_KEY', Buffer.alloc(32, 8).toString('base64url'));
  const create = vi.fn();
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: productId }]),
    catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalMembershipDetailsVariantId: { delivery_method: 'account' } }) },
    catalogInventoryItems: { create },
  };
  try {
    const service = new DigitalService({
      catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({ fromDigitalMembershipDetailsVariantId: { delivery_method: 'code' } }) },
      $transaction: (fn: (transaction: typeof tx) => object) => fn(tx),
    } as never, {} as never, {} as never);
    await expect(service.importStock(variantId, { codes: ['fixture-code'] }, 'stock-admin')).rejects.toThrow('Code-based digital variant not found');
    expect(create).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});

it('keeps membership variant-only and input-only updates separate from details', async () => {
  const catalog = { setVariantStatus: vi.fn(), configureInput: vi.fn() };
  const audit = { record: vi.fn() };
  const service = new DigitalService({
    catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id: variantId, product_id: productId }) },
  } as never, catalog as never, audit as never);
  await expect(service.updateVariant('membership', variantId, { name: 'Updated plan' }, 'stock-admin')).resolves.toMatchObject({ updated: true });
  expect(catalog.setVariantStatus).toHaveBeenCalledWith(variantId, { name: 'Updated plan' }, 'stock-admin', undefined, undefined);
  await expect(service.updateVariant('membership', variantId, { input_fields: [{ field_key: 'account', label: 'Account', value_type: 'text' }] }, 'stock-admin'))
    .resolves.toMatchObject({ updated: true });
  expect(catalog.configureInput).toHaveBeenCalledOnce();
  await expect(service.updateVariant('membership', variantId, {}, 'stock-admin')).rejects.toThrow('At least one field is required');
});
