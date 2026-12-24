export type PromotionCondition = { type: string; value: Record<string, unknown> };
export type PromotionEligibilityInput = {
  subtotalMinor: bigint;
  marketId: string;
  lines: Array<{ productId: string; variantId?: string }>;
  eligibleProducts: Array<{ productId: string | null; variantId: string | null }>;
  eligibleCategoryIds: Set<string>;
  conditions: PromotionCondition[];
  priorCompletedOrders: number;
  customerSegmentEligible: boolean;
  globalUses: number;
  userUses: number;
  maxRedemptions: number | null;
  perUserLimit: number;
};

export function promotionEligibilityFailure(input: PromotionEligibilityInput): string | null {
  if (input.eligibleProducts.length && !input.lines.some((line) => input.eligibleProducts.some((item) => item.productId === line.productId || (item.variantId && item.variantId === line.variantId)))) return 'product_not_eligible';
  for (const condition of input.conditions) {
    if (condition.type === 'minimum_spend' && typeof condition.value.minimum_minor === 'string' && input.subtotalMinor < BigInt(condition.value.minimum_minor)) return 'minimum_spend_not_met';
    if (condition.type === 'market' && condition.value.market_id !== input.marketId) return 'market_not_eligible';
    if (condition.type === 'category' && typeof condition.value.category_id === 'string' && !input.eligibleCategoryIds.has(condition.value.category_id)) return 'category_not_eligible';
    if (condition.type === 'first_order' && input.priorCompletedOrders > 0) return 'first_order_only';
    if (condition.type === 'customer_segment' && !input.customerSegmentEligible) return 'customer_segment_not_eligible';
  }
  if (input.maxRedemptions !== null && input.globalUses >= input.maxRedemptions) return 'redemption_limit_reached';
  if (input.userUses >= input.perUserLimit) return 'user_limit_reached';
  return null;
}
