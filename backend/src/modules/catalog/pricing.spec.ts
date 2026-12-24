import { describe, expect, it } from 'vitest';
import { calculateSellingMinor, isVariantAvailable } from './pricing.js';

describe('catalog pricing', () => {
  it('applies decimal percentage markup with integer minor units', () => {
    expect(calculateSellingMinor(10_000n, { type: 'percentage', rate: '12.34' })).toBe(11_234n);
  });
  it('applies fixed markup and minimum using integers', () => {
    expect(calculateSellingMinor(100n, { type: 'fixed', fixedMinor: 25n, minimumMinor: 200n })).toBe(200n);
  });
  it('rejects floating point style or malformed rates', () => {
    expect(() => calculateSellingMinor(100n, { type: 'percentage', rate: '1e3' })).toThrow();
  });
  it('requires active publication and stock for stock variants', () => {
    const base = { variantActive: true, productActive: true, published: true, marketActive: true, fulfillmentMode: 'manual', stockCount: 0, inventoryManaged: true };
    expect(isVariantAvailable(base)).toBe(false);
    expect(isVariantAvailable({ ...base, stockCount: 1 })).toBe(true);
  });
});
