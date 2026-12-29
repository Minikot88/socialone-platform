import { describe, expect, it } from 'vitest';
import { applyPricingRule, calculateSellingMinor, isVariantAvailable, resolvePricingRule } from './pricing.js';

describe('catalog pricing', () => {
  it('resolves matching scopes by specificity then priority and rejects ties', () => {
    const context = { marketId: 'm', productId: 'p', variantId: 'v', categoryIds: ['c'], providerId: 's' };
    const base = { market_id: null, product_id: null, variant_id: null, priority: 100 };
    const rules = [
      { ...base, id: 'global', global_scope: true }, { ...base, id: 'market', market_id: 'm' },
      { ...base, id: 'provider', provider_id: 's' }, { ...base, id: 'category', category_id: 'c' },
      { ...base, id: 'product', product_id: 'p' }, { ...base, id: 'variant', variant_id: 'v' },
    ];
    for (let count = 1; count <= rules.length; count++) expect(resolvePricingRule(rules.slice(0, count), context)?.id).toBe(rules[count - 1]?.id);
    expect(resolvePricingRule([{ ...base, id: 'other', variant_id: 'other' }], context)).toBeNull();
    expect(resolvePricingRule([{ ...rules[5]!, priority: 2 }, { ...rules[5]!, id: 'lower', priority: 1 }], context)?.id).toBe('lower');
    expect(() => resolvePricingRule([rules[5]!, { ...rules[5]!, id: 'duplicate' }], context)).toThrow('Ambiguous');
  });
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
    expect(isVariantAvailable({ ...base, inventoryManaged: false })).toBe(false);
    expect(isVariantAvailable({ ...base, fulfillmentMode: 'automatic', inventoryManaged: false })).toBe(false);
    expect(isVariantAvailable({ ...base, fulfillmentMode: 'redirect', inventoryManaged: false })).toBe(true);
  });
  it('applies persisted percentage, fixed markup and fixed price rules', () => {
    expect(applyPricingRule(10_000n, { rule_type: 'markup_rate', rate: '12.34', fixed_minor: null, minimum_minor: 0n })).toBe(11_234n);
    expect(applyPricingRule(10_000n, { rule_type: 'markup_fixed', rate: null, fixed_minor: 250n, minimum_minor: 0n })).toBe(10_250n);
    expect(applyPricingRule(10_000n, { rule_type: 'fixed_price', rate: null, fixed_minor: 8_000n, minimum_minor: 0n })).toBe(8_000n);
  });
});
