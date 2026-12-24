import { describe, expect, it } from 'vitest';
import { catalogAvailabilitySchema, catalogPriceSchema, catalogProductQuerySchema, paginationQuerySchema } from './index.js';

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
});
