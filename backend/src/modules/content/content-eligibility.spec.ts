import { describe, expect, it } from 'vitest';
import { promotionEligibilityFailure } from './content-eligibility.js';

const base = { subtotalMinor: 1000n, marketId: 'market-a', lines: [{ productId: 'product-a', variantId: 'variant-a' }], eligibleProducts: [], eligibleCategoryIds: new Set<string>(), conditions: [], priorCompletedOrders: 0, customerSegmentEligible: true, globalUses: 0, userUses: 0, maxRedemptions: null, perUserLimit: 1 };

describe('promotion eligibility', () => {
  it('checks market, minimum spend, category, first order and item targeting', () => {
    expect(promotionEligibilityFailure({ ...base, conditions: [{ type: 'minimum_spend', value: { minimum_minor: '1001' } }] })).toBe('minimum_spend_not_met');
    expect(promotionEligibilityFailure({ ...base, conditions: [{ type: 'market', value: { market_id: 'market-b' } }] })).toBe('market_not_eligible');
    expect(promotionEligibilityFailure({ ...base, conditions: [{ type: 'category', value: { category_id: 'category-a' } }] })).toBe('category_not_eligible');
    expect(promotionEligibilityFailure({ ...base, eligibleCategoryIds: new Set(['category-a']), conditions: [{ type: 'category', value: { category_id: 'category-a' } }] })).toBeNull();
    expect(promotionEligibilityFailure({ ...base, priorCompletedOrders: 1, conditions: [{ type: 'first_order', value: {} }] })).toBe('first_order_only');
    expect(promotionEligibilityFailure({ ...base, eligibleProducts: [{ productId: 'product-b', variantId: null }] })).toBe('product_not_eligible');
  });
  it('enforces global and per-user limits and customer segment membership', () => {
    expect(promotionEligibilityFailure({ ...base, maxRedemptions: 2, globalUses: 2 })).toBe('redemption_limit_reached');
    expect(promotionEligibilityFailure({ ...base, userUses: 1 })).toBe('user_limit_reached');
    expect(promotionEligibilityFailure({ ...base, customerSegmentEligible: false, conditions: [{ type: 'customer_segment', value: { user_ids: ['user-a'] } }] })).toBe('customer_segment_not_eligible');
    expect(promotionEligibilityFailure({ ...base, customerSegmentEligible: true, conditions: [{ type: 'customer_segment', value: { user_ids: ['user-a'] } }] })).toBeNull();
    expect(promotionEligibilityFailure(base)).toBeNull();
  });
});
