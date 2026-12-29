import { expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { CommerceService } from '../commerce/commerce.service.js';
import { DigitalController } from './digital.controller.js';
import { DigitalService } from './digital.service.js';

const productId = '00000000-0000-4000-8000-000000000010';
const variantId = '00000000-0000-4000-8000-000000000011';
const numberField = {
  field_key: 'mobile_number', label: 'Phone', value_type: 'text', required: true, sensitive: false,
  validation: { pattern: '^070[0-9]{7}$' },
};

it('uses the published mobile network schema through review and leaves fulfillment disabled', async () => {
  const lookup = vi.fn().mockResolvedValue({ id: variantId });
  const priceLookup = vi.fn().mockResolvedValue({ currency_code: 'USD', retail_minor: 1250n });
  const details = {
    denomination_minor: 1000n, currency_code: 'USD', relatedOperatorBrandId: { name: 'Fixture network' },
  };
  const productLookup = vi.fn().mockResolvedValue({
    id: productId,
    fromCatalogProductVariantsProductId: [{
      id: variantId, fromDigitalMobileDetailsVariantId: details,
      fromCatalogPricesVariantId: [{ currency_code: 'USD', retail_minor: 1250n }],
    }],
  });
  const prisma = {
    catalogProductVariants: {
      findFirst: lookup,
      findUnique: vi.fn().mockResolvedValue({ fromDigitalMobileDetailsVariantId: { variant_id: variantId } }),
    },
    catalogProducts: { findFirst: productLookup },
    catalogPrices: { findFirst: priceLookup },
    catalogInputSchemas: {
      findFirst: vi.fn().mockResolvedValue({ fromCatalogInputSchemaFieldsInputSchemaId: [numberField] }),
    },
  } as unknown as PrismaService;
  const audit = {} as AuditService;
  const catalog = new CatalogService(prisma, audit);
  const controller = new DigitalController(new DigitalService(prisma, catalog, audit), catalog);

  expect(await controller.inputRequirements(variantId)).toMatchObject({ fields: [numberField] });
  expect(await controller.validateInput(variantId, { mobile_number: 701234567 })).toMatchObject({
    valid: false, errors: { mobile_number: 'Mobile number must be a string' },
  });
  expect(await controller.validateInput(variantId, { mobile_number: '0801234567' })).toMatchObject({
    valid: false, errors: { mobile_number: 'Value has an invalid format' },
  });
  expect(await controller.validateInput(variantId, { mobile_number: '0701234567' })).toEqual({ valid: true, errors: {} });
  expect(await controller.pricePreview(variantId, { currency_code: 'USD' })).toEqual({ currency_code: 'USD', retail_minor: '1250' });
  expect(lookup).toHaveBeenCalledWith(expect.objectContaining({ where: {
    id: variantId, status: 'active', fromDigitalMobileDetailsVariantId: { isNot: null },
    relatedProductId: expect.objectContaining({ product_type: 'mobile', status: 'published', published_at: { not: null }, relatedMarketId: { active: true }, AND: expect.any(Array) }),
  } }));
  expect(await controller.mobileProduct(productId)).toMatchObject({
    fromCatalogProductVariantsProductId: [{
      fromDigitalMobileDetailsVariantId: { ...details, denomination_minor: '1000' },
    }],
  });
  expect(await controller.mobileAvailability(productId)).toEqual({
    available: false, catalog_available: true, variant_count: 1, fulfillment_ready: false,
  });
  lookup.mockResolvedValue(null);
  await expect(controller.pricePreview(variantId, { currency_code: 'USD' })).rejects.toThrow('Digital product variant not found');
  expect(priceLookup).toHaveBeenCalledTimes(1);
});

it('enforces the mobile operator pattern and string type in read-only checkout preview', async () => {
  const item = {
    id: 'fixture-item', variant_id: variantId, quantity: '1', sensitive_input_ciphertext: null,
    input_data_redacted: { mobile_number: '0701234567' as string | number },
  };
  const cartQuery = vi.fn().mockResolvedValue({
    id: 'fixture-cart', currency_code: 'USD', market_id: 'fixture-market', fromCommerceCartItemsCartId: [item],
  });
  const prisma = {
    commerceCarts: { findFirst: cartQuery },
    catalogProductVariants: {
      findUnique: vi.fn().mockResolvedValue({
        id: variantId, status: 'active', fulfillment_mode: 'manual',
        _count: { fromCatalogInventoryItemsVariantId: 1 },
        relatedProductId: { market_id: 'fixture-market', name: 'Fixture mobile', product_type: 'mobile', status: 'published' },
        fromCatalogPricesVariantId: [{ retail_minor: 1250n }],
        fromCatalogInputSchemasVariantId: [{ version: 1, fromCatalogInputSchemaFieldsInputSchemaId: [numberField] }],
      }),
      findUniqueOrThrow: vi.fn().mockResolvedValue({ name: 'Fixture network' }),
    },
  } as unknown as PrismaService;
  const commerce = new CommerceService(prisma, {} as never, {} as never, {} as never);
  expect(await commerce.checkoutPreview('fixture-customer', 'fixture-cart')).toMatchObject({
    currency_code: 'USD', total_minor: '1250', items: [{ input_data: { mobile_number: '0701234567' } }],
  });
  expect(cartQuery).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      id: 'fixture-cart', user_id: 'fixture-customer', status: 'open',
      OR: [{ expires_at: null }, { expires_at: { gt: expect.any(Date) } }],
    },
  }));
  item.input_data_redacted.mobile_number = '0801234567';
  await expect(commerce.checkoutPreview('fixture-customer', 'fixture-cart')).rejects.toThrow('Product inputs are invalid');
  item.input_data_redacted.mobile_number = 701234567;
  await expect(commerce.checkoutPreview('fixture-customer', 'fixture-cart')).rejects.toThrow('Product inputs are invalid');
});

it.each(['membership', 'mobile', 'prepaid'] as const)('retains creation time in the scoped %s admin catalog', async (type) => {
  const created = new Date('2026-12-27T05:00:00Z');
  const rows = [{ id: productId, name: 'Fixture product', created_at: created }];
  const findMany = vi.fn().mockResolvedValue(rows);
  const count = vi.fn().mockResolvedValue(1);
  const prisma = {
    catalogProducts: { findMany, count },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  } as unknown as PrismaService;
  const digital = new DigitalService(prisma, {} as never, {} as never);
  const result = await digital.listAdmin(type, { q: 'Fixture', page: 1, pageSize: 25 });
  const where = expect.objectContaining({
    product_type: type,
    OR: expect.arrayContaining([{ name: { contains: 'Fixture', mode: 'insensitive' } }]),
  });
  expect(result).toEqual({ data: rows, total: 1, page: 1, pageSize: 25 });
  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, select: expect.objectContaining({ created_at: true }) }));
  expect(count).toHaveBeenCalledWith({ where });
});
