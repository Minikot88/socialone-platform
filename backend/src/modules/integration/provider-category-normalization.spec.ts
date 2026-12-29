import { describe, expect, it } from 'vitest';
import { normalizeAds4uService, normalizeProviderCategory, normalizeRexzyInputRequirements, rexzyImageReferenceState } from './provider-category-normalization.js';

it('projects known Rexzy fields without raw values and preserves unverified server requirements', () => {
  expect(normalizeRexzyInputRequirements({ state: 'partial', fields: [
    { name: 'account', type: 'string', required: true, value: 'private' },
    { name: 'server', type: 'string', required: 'per_product_unverified', pattern: 'private' },
  ] })).toEqual({ state: 'partial', fields: [
    { name: 'account', requirement: 'required' }, { name: 'server', requirement: 'per_product_unverified' },
  ] });
  expect(normalizeRexzyInputRequirements({ state: 'verified', fields: [{ name: 'api_key', type: 'string', required: true }] })).toBeNull();
  expect(normalizeRexzyInputRequirements({ state: 'verified_no_extra_fields', fields: [] })).toEqual({ state: 'verified_no_extra_fields', fields: [] });
});

describe('stored provider category suggestions', () => {
  it('uses only the verified Rexzy system and matching company identity', () => {
    expect(normalizeProviderCategory('rexzy', '123', { company_id: '123', system: 'mobile-topup' })).toMatchObject({
      identity: 'rexzy:system:mobile-topup', product_type: 'mobile', review_required: true,
    });
    expect(normalizeProviderCategory('rexzy', '123', { company_id: '456', system: 'mobile-topup' })).toBeNull();
    expect(normalizeProviderCategory('rexzy', '123', { company_id: '123', system: 'unknown' })).toBeNull();
  });

  it('keeps provider categories namespaced and does not infer product type or publication', () => {
    const first = normalizeProviderCategory('ads4u', '1', { provider_service_id: '1', category: '  Social   Media  ' });
    const same = normalizeProviderCategory('ads4u', '2', { provider_service_id: '2', category: 'Social Media' });
    const other = normalizeProviderCategory('byshop', '1', { id: '1', category: 'Social Media' });
    expect(first).toEqual(same);
    expect(first).toMatchObject({ label: 'Social Media', product_type: null, review_required: true });
    expect(first?.identity).not.toBe(other?.identity);
  });

  it('rejects missing, oversized or markup category values', () => {
    for (const category of [null, {}, '', '<script>', 'x'.repeat(241)]) {
      expect(normalizeProviderCategory('ads4u', '1', { provider_service_id: '1', category })).toBeNull();
    }
  });
  it('validates ADS4U service identity, bounds and flags without inferring rate units', () => {
    const payload = { provider_service_id: '123', category: 'Social', service_type: 'Default', rate: '1.2500', minimum: '10', maximum: '500', refill: '1', cancel: false };
    expect(normalizeAds4uService('123', payload)).toMatchObject({ service_id: '123', rate: '1.2500', minimum: '10', maximum: '500', quantity_bounds_valid: true, refill: true, cancel: false, rate_currency: null, rate_unit: null, publication_requires_review: true });
    expect(normalizeAds4uService('124', payload)).toBeNull();
    expect(normalizeAds4uService('123', { ...payload, minimum: '501', rate: '1e4', cancel: 'unknown' })).toMatchObject({ quantity_bounds_valid: false, rate: null, cancel: null });
    expect(normalizeProviderCategory('byshop', '1', { id: '2', category: 'Social' })).toBeNull();
  });
});
it.each([
  [{ image_url: 'https://example.test/image.webp?token=private' }, 'unverified'],
  [{ image_url: 'http://example.test/image.webp' }, 'invalid'],
  [{ image_url: 'https://user:pass@example.test/image.webp' }, 'invalid'],
  [{}, 'missing'],
] as const)('reports stored Rexzy image references without delivering URLs', (payload, expected) => {
  expect(rexzyImageReferenceState(payload)).toBe(expected);
});
