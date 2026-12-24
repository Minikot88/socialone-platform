export type PricingRule = { type: 'percentage' | 'fixed'; rate?: string; fixedMinor?: bigint; minimumMinor?: bigint };

export type StoredPricingRule = { rule_type: 'markup_rate' | 'markup_fixed' | 'fixed_price'; rate: string | null; fixed_minor: bigint | null; minimum_minor: bigint };

export function calculateSellingMinor(costMinor: bigint, rule: PricingRule): bigint {
  if (costMinor < 0n) throw new RangeError('Cost cannot be negative');
  const minimum = rule.minimumMinor ?? 0n;
  if (minimum < 0n) throw new RangeError('Minimum cannot be negative');
  let result: bigint;
  if (rule.type === 'fixed') result = costMinor + (rule.fixedMinor ?? 0n);
  else {
    const rate = rule.rate ?? '0';
    if (!/^\d{1,3}(\.\d{1,8})?$/.test(rate)) throw new RangeError('Invalid percentage rate');
    const [whole, fraction = ''] = rate.split('.');
    const scale = 10n ** BigInt(fraction.length);
    const basisPoints = BigInt(whole!) * scale + BigInt(fraction || '0');
    result = (costMinor * (scale * 100n + basisPoints) + scale * 100n / 2n) / (scale * 100n);
  }
  return result < minimum ? minimum : result;
}

export function isVariantAvailable(input: { variantActive: boolean; productActive: boolean; published: boolean; marketActive: boolean; fulfillmentMode: string; stockCount: number; inventoryManaged: boolean }) {
  return input.variantActive && input.productActive && input.published && input.marketActive && (input.fulfillmentMode === 'redirect' || !input.inventoryManaged || input.stockCount > 0);
}

export function applyPricingRule(baseMinor: bigint, rule: StoredPricingRule): bigint {
  if (rule.rule_type === 'markup_rate') return calculateSellingMinor(baseMinor, { type: 'percentage', rate: rule.rate ?? '0', minimumMinor: rule.minimum_minor });
  if (rule.rule_type === 'markup_fixed') return calculateSellingMinor(baseMinor, { type: 'fixed', fixedMinor: rule.fixed_minor ?? 0n, minimumMinor: rule.minimum_minor });
  const fixed = rule.fixed_minor ?? 0n;
  return fixed > rule.minimum_minor ? fixed : rule.minimum_minor;
}
