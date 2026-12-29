import { NotFoundException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { DigitalService } from './digital.service.js';

const productId = '00000000-0000-4000-8000-000000000026';
const details = { duration_days: 30, delivery_method: 'manual' };
const variants = [
  { id: 'membership-plan', name: 'Approved fixture plan', status: 'active', fromDigitalMembershipDetailsVariantId: details },
  { id: 'incomplete-plan', name: 'Incomplete fixture variant', status: 'active', fromDigitalMembershipDetailsVariantId: null },
  { id: 'inactive-plan', name: 'Inactive fixture plan', status: 'inactive', fromDigitalMembershipDetailsVariantId: details },
];
type SelectQuery = {
  select: { fromCatalogProductVariantsProductId: { where: {
    status: string;
    fromDigitalMembershipDetailsVariantId?: { isNot: null };
  } } };
};

function projectedProduct({ select }: SelectQuery) {
  const filter = select.fromCatalogProductVariantsProductId.where;
  const matching = variants.filter(variant => variant.status === filter.status &&
    (!filter.fromDigitalMembershipDetailsVariantId || variant.fromDigitalMembershipDetailsVariantId !== null));
  return {
    id: productId,
    fromCatalogProductVariantsProductId: matching.map(({ status, ...variant }) => {
      expect(status).toBe('active');
      return { ...variant, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 500n }] };
    }),
  };
}

it('lists and compares only active variants with canonical membership details', async () => {
  const findFirst = vi.fn(async (query: SelectQuery) => projectedProduct(query));
  const findMany = vi.fn(async (query: SelectQuery) => [projectedProduct(query)]);
  const service = new DigitalService({
    catalogProducts: { findFirst, findMany, count: vi.fn().mockResolvedValue(1) },
    $transaction: (results: Promise<unknown>[]) => Promise.all(results),
  } as never, {} as never, {} as never);
  const expected = { id: productId, fromCatalogProductVariantsProductId: [
    { id: 'membership-plan', fromDigitalMembershipDetailsVariantId: details, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '500' }] },
  ] };

  await expect(service.detail('membership', productId)).resolves.toMatchObject(expected);
  await expect(service.memberships({})).resolves.toMatchObject({ data: [expected], total: 1 });
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ id: productId, status: 'published', published_at: { not: null }, relatedMarketId: { active: true } }),
  }));
});

it('returns unavailable for a product outside the published active-market projection', async () => {
  const findFirst = vi.fn().mockResolvedValue(null);
  const service = new DigitalService({ catalogProducts: { findFirst } } as never, {} as never, {} as never);

  await expect(service.detail('membership', productId)).rejects.toBeInstanceOf(NotFoundException);
  expect(findFirst).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    where: expect.objectContaining({ product_type: 'membership', status: 'published', relatedMarketId: { active: true } }),
  }));
});
