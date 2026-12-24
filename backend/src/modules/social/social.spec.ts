import { describe, expect, it } from 'vitest';
import { calculateSocialPrice, isSafeSocialTargetUrl, quantityError } from './social.service.js';
import { providerMappingMayActivate } from './social-provider-contract.js';

describe('social service validation and pricing', () => {
  it('checks quantity bounds and step using integer arithmetic', () => {
    expect(quantityError('100', 100, 1000, 50)).toBeUndefined();
    expect(quantityError('99', 100, 1000, 1)).toContain('between');
    expect(quantityError('110', 100, 1000, 50)).toContain('step');
    expect(quantityError('1.5', 1, 100, 1)).toContain('whole number');
  });

  it('accepts only absolute HTTPS target URLs without credentials', () => {
    expect(isSafeSocialTargetUrl('https://social.example/account')).toBe(true);
    expect(isSafeSocialTargetUrl('http://social.example/account')).toBe(false);
    expect(isSafeSocialTargetUrl('https://user:secret@social.example/account')).toBe(false);
    expect(isSafeSocialTargetUrl('//social.example/account')).toBe(false);
  });

  it('calculates quantity based prices in integer minor units', () => {
    expect(calculateSocialPrice(1250n, 2000n, 1000n)).toBe(2500n);
    expect(calculateSocialPrice(1250n, 1n, 1000n)).toBe(1n);
    expect(() => calculateSocialPrice(100n, 1n, 0n)).toThrow(RangeError);
  });

  it('requires a verified mapping and compatible region and input contracts', () => {
    expect(providerMappingMayActivate({ verification_state: 'verified', region_match: 'exact', input_match: 'compatible' })).toBe(true);
    expect(providerMappingMayActivate({ verification_state: 'verified', region_match: 'unknown', input_match: 'exact' })).toBe(false);
    expect(providerMappingMayActivate({ verification_state: 'pending', region_match: 'exact', input_match: 'exact' })).toBe(false);
  });
});
