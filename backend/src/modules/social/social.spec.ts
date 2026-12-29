import { BadRequestException, NotFoundException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SocialService, calculateSocialPrice, isSafeSocialTargetUrl, quantityError } from './social.service.js';
import { providerMappingMayActivate } from './social-provider-contract.js';

describe('public social platforms', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('skips the platform query when distribution is disabled and preserves rights filtering when enabled', async () => {
    const row = { id: 'platform', code: 'video', name: 'Video', logo_asset_id: null };
    const findMany = vi.fn().mockResolvedValue([row]);
    const service = new SocialService({ masterBrands: { findMany } } as never, {} as never, {} as never);

    vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'false');
    await expect(service.platforms()).resolves.toEqual([]);
    expect(findMany).not.toHaveBeenCalled();

    vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'true');
    await expect(service.platforms()).resolves.toEqual([row]);
    expect(findMany).toHaveBeenCalledExactlyOnceWith({
      where: { fromSocialServiceDetailsPlatformBrandId: { some: {
        compliance_review: 'approved',
        relatedProductId: expect.objectContaining({
          status: 'published',
          relatedMarketId: { active: true },
          AND: expect.arrayContaining([expect.objectContaining({
            fromCatalogDistributionApprovalProductId: { is: { status: 'approved', OR: expect.any(Array) } },
          })]),
        }),
      } } },
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true, logo_asset_id: true },
    });
  });
});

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

describe('SocialService public quote and validation acceptance', () => {
  const id = '00000000-0000-4000-8000-000000000007';

  it('requires a published approved variant and quotes an eligible configured price in minor units', async () => {
    const variant = vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ id });
    const quoteDetails = { min_quantity: 100, max_quantity: 5000, quantity_step: 50, input_constraints: { price_basis_quantity: 1000 } };
    const details = vi.fn().mockResolvedValueOnce(quoteDetails).mockResolvedValueOnce(quoteDetails).mockResolvedValueOnce({ ...quoteDetails, input_constraints: null });
    const price = vi.fn().mockResolvedValue({ currency_code: 'THB', retail_minor: 1250n });
    const service = new SocialService({
      catalogProductVariants: { findFirst: variant }, socialVariantDetails: { findUnique: details }, catalogPrices: { findFirst: price },
    } as never, {} as never, {} as never);
    const input = { quantity: '2000', currency_code: 'THB' };
    await expect(service.pricePreview(id, input)).rejects.toBeInstanceOf(NotFoundException);
    expect(price).not.toHaveBeenCalled();
    expect(variant).toHaveBeenCalledWith(expect.objectContaining({ where: { id, status: 'active', relatedProductId: {
      AND: expect.any(Array), product_type: 'social_service', status: 'published', published_at: { not: null }, relatedMarketId: { active: true },
      fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } },
    } } }));
    await expect(service.pricePreview(id, input)).resolves.toEqual({
      currency_code: 'THB', quantity: '2000', price_basis_quantity: 1000, retail_minor: '2500',
    });
    await expect(service.pricePreview(id, { ...input, quantity: '101' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.pricePreview(id, input)).rejects.toThrow('Service price basis is not configured');
    expect(price).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ variant_id: id, currency_code: 'THB' }) }));
  });

  it('validates dynamic fields, quantity and every configured target link', async () => {
    const validateInput = vi.fn().mockResolvedValue({ errors: {} });
    const service = new SocialService({
      catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id }) },
      socialVariantDetails: { findUnique: vi.fn().mockResolvedValue({ min_quantity: 100, max_quantity: 5000, quantity_step: 50 }) },
    } as never, { validateInput } as never, {} as never);
    const values = { target_url: 'https://social.example.test/item', link: 'http://social.example.test/item' };
    await expect(service.validateInput(id, { quantity: '101', values })).resolves.toEqual({
      valid: false, errors: { quantity: 'Quantity must use step 50', link: 'Target URL must be an absolute HTTPS URL without embedded credentials' },
    });
    expect(validateInput).toHaveBeenCalledWith(id, values);
    await expect(service.validateInput(id, { quantity: '150', values: { target_url: values.target_url } })).resolves.toEqual({ valid: true, errors: {} });
  });
});

describe('SocialService admin detail', () => {
  it('serializes the exact stored minor units without changing the read fixture', async () => {
    const id = '00000000-0000-4000-8000-000000000082';
    const price = { retail_minor: 9007199254740993n, currency_code: 'THB' };
    const row = {
      id, status: 'draft', fromSocialServiceDetailsProductId: { compliance_review: 'pending' },
      fromCatalogProductVariantsProductId: [
        { id, fromCatalogPricesVariantId: [price] },
        { id: 'unpriced-variant', fromCatalogPricesVariantId: [] },
      ],
    };
    const findFirst = vi.fn().mockResolvedValue(row);
    const service = new SocialService({ catalogProducts: { findFirst } } as never, {} as never, {} as never);
    const detail = await service.adminDetail(id);
    expect(JSON.parse(JSON.stringify(detail))).toEqual({
      ...row, fromCatalogProductVariantsProductId: [
        { id, fromCatalogPricesVariantId: [{ ...price, retail_minor: '9007199254740993' }] },
        row.fromCatalogProductVariantsProductId[1],
      ],
    });
    expect(price.retail_minor).toBe(9007199254740993n);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id, product_type: 'social_service' } }));
  });
});
