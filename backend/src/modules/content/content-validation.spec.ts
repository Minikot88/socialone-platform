import { describe, expect, it } from 'vitest';
import { calculatePromotionDiscount, isPercentageWithinLimit, isSafeContentLink, isWithinWindow } from './content-validation.js';

describe('content validation', () => {
  it('calculates percentages and fixed discounts with integer minor units', () => {
    expect(calculatePromotionDiscount(10_001n, 'percent', '12.34')).toBe(1_234n);
    expect(calculatePromotionDiscount(10_000n, 'fixed', '250')).toBe(250n);
    expect(calculatePromotionDiscount(100n, 'percent', '50', 20n)).toBe(20n);
    expect(() => calculatePromotionDiscount(1n, 'percent', '12.345678901')).toThrow();
  });
  it('uses an inclusive start and exclusive end', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    expect(isWithinWindow(now, now, new Date('2026-01-02T00:00:00Z'))).toBe(true);
    expect(isWithinWindow(now, null, now)).toBe(false);
  });
  it('bounds percentage discounts without floating-point comparison', () => {
    expect(isPercentageWithinLimit('12.34')).toBe(true);
    expect(isPercentageWithinLimit('100.00000000')).toBe(true);
    expect(isPercentageWithinLimit('100.00000001')).toBe(false);
    expect(isPercentageWithinLimit('101')).toBe(false);
  });
  it('only allows internal paths and credential-free https links', () => {
    expect(isSafeContentLink('/activities/summer')).toBe(true);
    expect(isSafeContentLink('//example.test')).toBe(false);
    expect(isSafeContentLink('https://example.test/page')).toBe(true);
    expect(isSafeContentLink('https://user:pass@example.test/')).toBe(false);
  });
});
