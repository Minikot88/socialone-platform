import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000001';
const variantId = '00000000-0000-4000-8000-000000000002';
const catalogRow = {
  id, name: 'Draft name', status: 'draft', product_type: 'game', description: 'Stored description',
  relatedMarketId: { name: 'Games', code: 'GAME_TOPUP', active: false, currency_code: 'THB' },
  fromCatalogProductCategoriesProductId: [],
  fromCatalogProductImagesProductId: [{
    relatedAssetId: { id, mime_type: 'image/webp', storage_key: 'private/unapproved.webp', sha256: Buffer.alloc(32) },
    alt_text: null, is_primary: true,
  }],
  _count: { fromCatalogProductVariantsProductId: 1 },
  fromGameGameDetailsProductId: { region_policy: 'unspecified', fromGameGameServersGameId: [] },
  fromCatalogProductVariantsProductId: [{
    id: variantId, name: 'Draft option', status: 'inactive', quantity: 1, fulfillment_mode: 'manual',
    relatedUnitId: { name: 'package' }, fromDigitalMembershipDetailsVariantId: null,
    fromCatalogInputSchemasVariantId: [], fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 5000n }],
    _count: { fromCatalogInventoryItemsVariantId: 0 },
  }],
};

function fixture(approved = false) {
  const product = { findFirst: vi.fn().mockResolvedValue(catalogRow), findMany: vi.fn().mockResolvedValue([catalogRow]), count: vi.fn().mockResolvedValue(1) };
  const stock = vi.fn().mockResolvedValue([]);
  const prisma = {
    catalogProducts: product, catalogInventoryItems: { groupBy: stock },
    $transaction: vi.fn(async operation => typeof operation === 'function' ? operation(prisma) : Promise.all(operation)),
  };
  const service = new CatalogService(prisma as never, {} as never, { get: () => approved } as never);
  vi.spyOn(service, 'publicationReadiness').mockResolvedValue({ product_id: id, eligible: false, blockers: ['MARKET_DISABLED'] });
  const policy = vi.spyOn(service, 'assertPricePolicy').mockResolvedValue(undefined);
  return { service, product, stock, policy };
}

describe('private development preview projection', () => {
  it('shows stored game identity, package currency, mapping references and input rules without exposing raw provider payloads', async () => {
    const { service, product } = fixture();
    product.findFirst.mockResolvedValueOnce({
      ...catalogRow,
      fromGameGameDetailsProductId: { game_code: 'game-42', relatedPublisherBrandId: { name: 'Publisher' }, region_policy: 'region_locked', fromGameGameServersGameId: [] },
      fromCatalogProductVariantsProductId: [{ ...catalogRow.fromCatalogProductVariantsProductId[0], sku: 'pkg-42',
        fromGameVariantDetailsVariantId: { game_currency: 'UC', quantity: { toString: () => '325.5' }, region_code: 'EU' },
        fromCatalogInputSchemasVariantId: [{ status: 'published', version: 2, fromCatalogInputSchemaFieldsInputSchemaId: [
          { field_key: 'uid', label: 'UID', value_type: 'text', required: true, sensitive: false, validation: { min: 6, max: 12, private_note: 'not-for-preview' } },
        ] }],
        fromIntegrationProviderMappingsInternalVariantId: [{ verification_state: 'pending', active: false, region_match: 'unknown', input_match: 'unknown',
          relatedProviderVariantId: { external_variant_id: 'source-pkg', availability: 'unknown', relatedProviderProductId: {
            external_product_id: 'source-game', relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } },
          }, fromIntegrationProviderPricesProviderVariantId: [{ cost_numeric: { toString: () => '12.50' }, currency_code: 'THB', pricing_basis: 'provider_package_total', observed_at: new Date('2026-01-01'), fresh_until: null }] } }],
      }],
    });
    const result = await service.developmentPreviewDetail(id, {});
    expect(result).toMatchObject({
      product: { game_code: 'game-42', publisher: 'Publisher' },
      packages: { data: [{ sku: 'pkg-42', game_currency: 'UC', game_quantity: '325.5', region_code: 'EU',
        input: { fields: [{ field_key: 'uid', validation: { min: 6, max: 12 } }] },
        sources: [{ provider: 'rexzy', product_id: 'source-game', variant_id: 'source-pkg', verification_state: 'pending', active: false,
          cost: { cost_numeric: '12.50', currency_code: 'THB', pricing_basis: 'provider_package_total' } }],
      }] },
    });
    expect(JSON.stringify(result)).not.toContain('not-for-preview');
  });

  it('lists draft and published cards in stable pages, dropping unresolved artwork', async () => {
    const { service, product } = fixture();
    const result = await service.developmentPreview({ page: '2', productType: 'game', q: '10%_off' });
    expect(result).toMatchObject({ page: 2, pageSize: 12, total: 1, data: [{ id, status: 'draft', images: [] }] });
    expect(product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      skip: 12, take: 12, where: { status: { in: ['draft', 'published'] }, product_type: 'game', name: { contains: '10\\%\\_off', mode: 'insensitive' } },
    }));
    expect(JSON.stringify(result)).not.toContain('private/');
    await expect(service.developmentPreview({ page: '1000001' })).rejects.toThrow();
  });

  it('returns known draft fields and unknown stock while suppressing stored prices without approved policy', async () => {
    const { service, policy } = fixture();
    await expect(service.developmentPreviewDetail(id, { page: '1' })).resolves.toMatchObject({
      product: { id, description: 'Stored description', region_policy: 'unspecified', images: [], status: 'draft' },
      packages: { data: [{ id: variantId, price: null, stock_available: null, input: null }] },
      publication: { eligible: false, blockers: ['MARKET_DISABLED'] },
    });
    expect(policy).not.toHaveBeenCalled();
  });

  it('validates a stored price against policy and withholds a conflicting price', async () => {
    const { service, policy } = fixture(true);
    await expect(service.developmentPreviewDetail(id, {})).resolves.toMatchObject({
      packages: { data: [{ price: { currency_code: 'THB', retail_minor: '5000' } }] },
    });
    expect(policy).toHaveBeenCalledWith(expect.anything(), variantId, 'THB', 5000n, expect.any(Date));
    policy.mockRejectedValueOnce(new ConflictException('Price changed'));
    await expect(service.developmentPreviewDetail(id, {})).resolves.toMatchObject({ packages: { data: [{ price: null }] } });
  });

  it.each(['game', 'membership'])('counts code stock only when a %s product requires a delivery code', async productType => {
    const { service, product, stock } = fixture();
    product.findFirst.mockResolvedValueOnce({
      ...catalogRow, product_type: productType, fromCatalogProductVariantsProductId: [{
        ...catalogRow.fromCatalogProductVariantsProductId[0],
        fromDigitalMembershipDetailsVariantId: { delivery_method: 'code' },
        _count: { fromCatalogInventoryItemsVariantId: 1 },
      }],
    });
    if (productType === 'membership') stock.mockResolvedValueOnce([{ variant_id: variantId, _count: { _all: 1 } }]);
    await expect(service.developmentPreviewDetail(id, {})).resolves.toMatchObject({
      packages: { data: [{ stock_available: productType === 'membership' ? 1 : 0 }] },
    });
    expect(stock).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ AND: expect.arrayContaining([{ OR: [
        { variant_id: { in: productType === 'game' ? [variantId] : [] }, fromDigitalDeliveryCodesInventoryItemId: { is: null } },
        { variant_id: { in: productType === 'membership' ? [variantId] : [] }, fromDigitalDeliveryCodesInventoryItemId: {
          is: { allocated_order_item_id: null, redeemed_at: null },
        } },
      ] }]) }),
    }));
  });

  it('does not project packages for unlisted or archived records', async () => {
    const { service, product, stock } = fixture();
    product.findFirst.mockResolvedValueOnce(null);
    await expect(service.developmentPreviewDetail(id, {})).rejects.toThrow('Product not found');
    expect(product.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id, status: { in: ['draft', 'published'] } } }));
    expect(stock).not.toHaveBeenCalled();
  });
});
