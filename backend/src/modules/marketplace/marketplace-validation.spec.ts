import { describe, expect, it } from 'vitest';
import { affiliateClickReferrerHost, isPlainListingText, isSafeExternalUrl, memberMayEditListing, memberOwnsListing, publicationBlocker, summarizeVerifiedCommissions } from './marketplace-validation.js';

describe('marketplace security validation', () => {
  it('accepts only external HTTPS destinations without credentials', () => {
    expect(isSafeExternalUrl('https://merchant.example.test/item')).toBe(true);
    expect(isSafeExternalUrl('http://merchant.example.test')).toBe(false);
    expect(isSafeExternalUrl('https://user:pass@merchant.example.test')).toBe(false);
    expect(isSafeExternalUrl('https://127.0.0.1')).toBe(false);
    expect(isSafeExternalUrl('https://service.local')).toBe(false);
  });

  it('rejects markup and control characters while allowing plain text', () => {
    expect(isPlainListingText('Selling a level 40 account')).toBe(true);
    expect(isPlainListingText('<script>alert(1)</script>')).toBe(false);
    expect(isPlainListingText('bad\u0000text')).toBe(false);
  });

  it('stores referrer host only and discards malformed metadata', () => {
    expect(affiliateClickReferrerHost('https://news.example.test/article?q=private')).toBe('news.example.test');
    expect(affiliateClickReferrerHost('javascript:alert(1)')).toBeUndefined();
  });

  it('enforces listing ownership and disallows reopening terminal member states', () => {
    expect(memberOwnsListing('owner-1', 'owner-1')).toBe(true);
    expect(memberOwnsListing('owner-2', 'owner-1')).toBe(false);
    expect(memberMayEditListing('published')).toBe(true);
    expect(memberMayEditListing('rejected')).toBe(true);
    expect(memberMayEditListing('archived')).toBe(false);
  });

  it('requires accepted policy, valid asking price, and a verified contact before publication', () => {
    expect(publicationBlocker({ policyAccepted: false, askingPrice: '100', currency: 'THB', hasVerifiedContact: true })).toBe('policy');
    expect(publicationBlocker({ policyAccepted: true, askingPrice: '0', currency: 'THB', hasVerifiedContact: true })).toBe('price');
    expect(publicationBlocker({ policyAccepted: true, askingPrice: '100', currency: 'THB', hasVerifiedContact: false })).toBe('contact');
    expect(publicationBlocker({ policyAccepted: true, askingPrice: '100', currency: 'THB', hasVerifiedContact: true })).toBeUndefined();
  });

  it('sums commission only from supplied verified conversion rows by currency', () => {
    expect(summarizeVerifiedCommissions([{ currency_code: 'THB', commission_minor: 120n }, { currency_code: 'THB', commission_minor: 25n }, { currency_code: 'USD', commission_minor: 9n }])).toEqual({ THB: '145', USD: '9' });
  });
});
