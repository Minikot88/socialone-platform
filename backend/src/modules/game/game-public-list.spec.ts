import { afterEach, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { GameService } from './game.service.js';

const id = '00000000-0000-4000-8000-000000000001';

afterEach(() => vi.unstubAllEnvs());

it.each([false, true])('validates paging and avoids database work when distribution is closed (featured: %s)', async (featured) => {
  vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'false');
  const count = vi.fn();
  const findMany = vi.fn();
  const transaction = vi.fn();
  const service = new GameService({ catalogProducts: { count, findMany }, $transaction: transaction } as never, {} as never, {} as never);

  await expect(service.list({ page: '3', pageSize: '12' }, featured)).resolves.toEqual({
    data: [], page: 3, pageSize: 12, total: 0,
  });
  await expect(service.list({ page: '0' }, featured)).rejects.toBeInstanceOf(ZodError);
  expect(count).not.toHaveBeenCalled();
  expect(findMany).not.toHaveBeenCalled();
  expect(transaction).not.toHaveBeenCalled();
});

it('retains published, featured, rights and paging predicates when distribution is enabled', async () => {
  vi.stubEnv('CATALOG_DISTRIBUTION_RIGHTS_ENABLED', 'true');
  const game = {
    id,
    fromCatalogProductImagesProductId: [],
    fromCatalogProductVariantsProductId: [{ id, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: 1250n }] }],
  };
  const count = vi.fn().mockResolvedValue(22);
  const findMany = vi.fn().mockResolvedValue([game]);
  const service = new GameService({
    catalogProducts: { count, findMany },
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  } as never, {} as never, {} as never);

  await expect(service.list({ page: '2', pageSize: '10', sort: 'name' }, true)).resolves.toEqual({
    data: [{ ...game, fromCatalogProductVariantsProductId: [{ id, fromCatalogPricesVariantId: [{ currency_code: 'THB', retail_minor: '1250' }] }] }],
    page: 2, pageSize: 10, total: 22,
  });
  expect(count).toHaveBeenCalledExactlyOnceWith({ where: expect.objectContaining({
    status: 'published',
    product_type: 'game',
    relatedMarketId: { active: true },
    fromGameGameDetailsProductId: { is: { metadata: { path: ['featured'], equals: true } } },
    AND: expect.arrayContaining([expect.objectContaining({
      fromCatalogDistributionApprovalProductId: { is: { status: 'approved', OR: expect.any(Array) } },
    })]),
  }) });
  expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    where: count.mock.calls[0]?.[0]?.where,
    skip: 10, take: 10, orderBy: { name: 'asc' },
  }));
});
