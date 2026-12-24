import { describe, expect, it } from 'vitest';
import { applyPricingRule, calculateSellingMinor, isVariantAvailable } from './pricing.js';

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
  it('applies persisted percentage, fixed markup and fixed price rules', () => {
    expect(applyPricingRule(10_000n, { rule_type: 'markup_rate', rate: '12.34', fixed_minor: null, minimum_minor: 0n })).toBe(11_234n);
    expect(applyPricingRule(10_000n, { rule_type: 'markup_fixed', rate: null, fixed_minor: 250n, minimum_minor: 0n })).toBe(10_250n);
    expect(applyPricingRule(10_000n, { rule_type: 'fixed_price', rate: null, fixed_minor: 8_000n, minimum_minor: 0n })).toBe(8_000n);
  });
});
