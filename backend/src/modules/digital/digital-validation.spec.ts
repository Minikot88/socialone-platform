import { describe, expect, it } from 'vitest';
import { isSafeAffiliateUrl, mobileNumberTypeError } from './digital-validation.js';
import { canActivateDigitalMapping } from './digital-provider-contract.js';

describe('digital product validation contracts', () => {
  it('requires mobile numbers to remain strings and preserves leading zeroes', () => {
    expect(mobileNumberTypeError('0812345678')).toBeUndefined();
    expect(mobileNumberTypeError(812345678)).toBe('Mobile number must be a string');
    expect(mobileNumberTypeError('')).toContain('length');
  });

  it('accepts only safe HTTPS affiliate destinations', () => {
    expect(isSafeAffiliateUrl('https://shop.example.test/offer')).toBe(true);
    expect(isSafeAffiliateUrl('http://shop.example.test/offer')).toBe(false);
    expect(isSafeAffiliateUrl('https://user:secret@shop.example.test/offer')).toBe(false);
  });

  it('does not activate unverified or incompatible digital provider mappings', () => {
    expect(canActivateDigitalMapping({ verification_state: 'verified', region_match: 'compatible', input_match: 'exact' })).toBe(true);
    expect(canActivateDigitalMapping({ verification_state: 'pending', region_match: 'exact', input_match: 'exact' })).toBe(false);
    expect(canActivateDigitalMapping({ verification_state: 'verified', region_match: 'mismatch', input_match: 'exact' })).toBe(false);
  });
});
