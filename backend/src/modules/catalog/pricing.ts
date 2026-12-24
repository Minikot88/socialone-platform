export type PricingRule = { type: 'percentage' | 'fixed'; rate?: string; fixedMinor?: bigint; minimumMinor?: bigint };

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
