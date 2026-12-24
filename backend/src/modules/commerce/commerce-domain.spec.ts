import { describe, expect, it } from 'vitest';
import { commerceCheckoutRequestSchema } from '@socialone/contracts';
import { assertPurchasableProduct, calculateLineTotalMinor, canTransitionOrder } from './commerce-domain.js';

describe('commerce domain', () => {
  it('calculates fractional quantities using integer minor units and half-up rounding', () => {
    expect(calculateLineTotalMinor(101n, '1.5')).toBe(152n);
    expect(calculateLineTotalMinor(100n, '0.25')).toBe(25n);
  });

  it('rejects malformed quantities and non-checkout product types', () => {
    expect(() => calculateLineTotalMinor(100n, '1e2')).toThrow(RangeError);
    expect(() => assertPurchasableProduct('affiliate', 'published', 'active')).toThrow(RangeError);
    expect(() => assertPurchasableProduct('game', 'draft', 'active')).toThrow(RangeError);
  });

  it('allows only explicit order status transitions', () => {
    expect(canTransitionOrder('awaiting_payment', 'cancelled')).toBe(true);
    expect(canTransitionOrder('awaiting_payment', 'completed')).toBe(false);
    expect(canTransitionOrder('unknown', 'processing')).toBe(true);
  });

  it('shares a strict checkout contract that accepts no client-authored money fields', () => {
    const request = { cartId: '00000000-0000-4000-8000-000000000001', walletId: '00000000-0000-4000-8000-000000000002', idempotencyKey: 'checkout_request_key_0001' };
    expect(commerceCheckoutRequestSchema.safeParse(request).success).toBe(true);
    expect(commerceCheckoutRequestSchema.safeParse({ ...request, totalMinor: '1' }).success).toBe(false);
  });
});
