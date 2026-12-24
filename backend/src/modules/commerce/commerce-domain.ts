const orderTransitions: Record<string, string[]> = {
  awaiting_payment: ['processing', 'cancelled', 'failed'],
  processing: ['completed', 'failed', 'unknown'],
  unknown: ['processing', 'completed', 'failed'],
  failed: [], cancelled: [], completed: ['partially_refunded', 'refunded'],
  partially_refunded: ['refunded'], refunded: [],
};

export function canTransitionOrder(from: string, to: string) { return orderTransitions[from]?.includes(to) ?? false; }

export function calculateLineTotalMinor(unitMinor: bigint, quantity: string): bigint {
  if (unitMinor < 0n || !/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/u.test(quantity)) throw new RangeError('Invalid order line amount');
  const [whole = '0', fraction = ''] = quantity.split('.');
  const scale = 10n ** BigInt(fraction.length);
  const quantityScaled = BigInt(`${whole}${fraction}`);
  const product = unitMinor * quantityScaled;
  const quotient = product / scale;
  const remainder = product % scale;
  return quotient + (remainder * 2n >= scale ? 1n : 0n);
}

export function assertPurchasableProduct(productType: string, productStatus: string, variantStatus: string) {
  if (productType === 'affiliate' || productType === 'classified') throw new RangeError('This product type is not available in checkout');
  if (productStatus !== 'published' || variantStatus !== 'active') throw new RangeError('Product is unavailable');
}
