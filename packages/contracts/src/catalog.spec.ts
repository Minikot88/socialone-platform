import { describe, expect, it } from 'vitest';
import { catalogAvailabilitySchema, catalogPriceSchema, catalogProductQuerySchema, gameAvailabilitySchema, gameProviderMappingInputSchema, gameQuerySchema, gameServerSchema, paginationQuerySchema } from './index.js';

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
});
