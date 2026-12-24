import { describe, expect, it } from 'vitest';
import { catalogAvailabilitySchema, catalogPriceSchema, catalogProductQuerySchema, gameAvailabilitySchema, gameProviderMappingInputSchema, gameQuerySchema, gameServerSchema, paginationQuerySchema, socialPricePreviewRequestSchema, socialPricePreviewSchema, socialServiceAvailabilitySchema, socialServiceQuerySchema } from './index.js';

describe('catalog shared API contracts', () => {
  it('keeps price in integer minor-unit string form', () => {
    expect(catalogPriceSchema.safeParse({ currency_code: 'THB', retail_minor: '12500' }).success).toBe(true);
    expect(catalogPriceSchema.safeParse({ currency_code: 'THB', retail_minor: 12500 }).success).toBe(false);
  });
  it('validates availability and caps pagination', () => {
    expect(catalogAvailabilitySchema.parse({ available: true, stock_available: 2 }).available).toBe(true);
    expect(paginationQuerySchema.safeParse({ page: '1', pageSize: '101' }).success).toBe(false);
  });
  it('validates catalog search filters and sorting', () => {
    expect(catalogProductQuerySchema.parse({ q: 'Top Up', productType: 'game', sort: 'name', pageSize: 10 }).q).toBe('Top Up');
    expect(catalogProductQuerySchema.safeParse({ productType: 'unknown' }).success).toBe(false);
  });
  it('validates Game Top-up contracts and preserves server codes as strings', () => {
    expect(gameQuerySchema.parse({ q: 'mobile', pageSize: 20 }).pageSize).toBe(20);
    expect(gameServerSchema.parse({ id: 'c1aa2c90-31f5-4c05-80a6-1f1a184637b5', region_code: '01', server_code: '00123', label: 'Server 00123' }).server_code).toBe('00123');
    expect(gameAvailabilitySchema.parse({ available: true, package_count: 1 }).available).toBe(true);
    expect(gameProviderMappingInputSchema.parse({ provider_variant_id: 'c1aa2c90-31f5-4c05-80a6-1f1a184637b5' }).verification_state).toBe('pending');
  });
  it('validates social service search and integer price preview contracts', () => {
    expect(socialServiceQuerySchema.parse({ platform: 'c1aa2c90-31f5-4c05-80a6-1f1a184637b5', sort: 'name' }).sort).toBe('name');
    expect(socialServiceQuerySchema.safeParse({ sort: 'provider_cost' }).success).toBe(false);
    expect(socialServiceAvailabilitySchema.parse({ available: false, variant_count: 0 }).available).toBe(false);
    expect(socialPricePreviewRequestSchema.parse({ quantity: '2000', currency_code: 'THB' }).currency_code).toBe('THB');
    expect(socialPricePreviewRequestSchema.safeParse({ quantity: '2', currency_code: 'thb' }).success).toBe(false);
    expect(socialPricePreviewSchema.parse({ currency_code: 'THB', quantity: '2000', price_basis_quantity: 1000, retail_minor: '2500' }).retail_minor).toBe('2500');
    expect(socialPricePreviewSchema.safeParse({ currency_code: 'THB', quantity: '1', price_basis_quantity: 1000, retail_minor: 1 }).success).toBe(false);
  });
});
