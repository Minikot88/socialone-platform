import { describe, expect, it, vi } from 'vitest';
import { SocialService } from './social.service.js';

describe('social admin catalog list', () => {
  it('returns creation timestamps and applies the same filters to count and rows', async () => {
    const created = new Date('2026-12-28T00:00:00Z');
    const count = vi.fn().mockResolvedValue(1);
    const findMany = vi.fn().mockResolvedValue([{ id: 'fixture', created_at: created }]);
    const service = new SocialService({
      catalogProducts: { count, findMany },
      $transaction: (operations: unknown[]) => Promise.all(operations),
    } as never, {} as never, {} as never);
    const platform = '11111111-1111-4111-8111-111111111111';
    const category = '22222222-2222-4222-8222-222222222222';
    const result = await service.adminList({ platform, category, kind: 'followers', q: 'test', page: 2, pageSize: 10 });
    expect(result).toEqual({ data: [{ id: 'fixture', created_at: created }], total: 1, page: 2, pageSize: 10 });
    const where = {
      product_type: 'social_service',
      fromSocialServiceDetailsProductId: { is: { platform_brand_id: platform, service_kind: 'followers' } },
      fromCatalogProductCategoriesProductId: { some: { category_id: category } },
      OR: [{ name: { contains: 'test', mode: 'insensitive' } }, { slug: { contains: 'test', mode: 'insensitive' } }],
    };
    expect(count).toHaveBeenCalledWith({ where });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where, skip: 10, take: 10, orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
      select: expect.objectContaining({ created_at: true }),
    }));
  });

  it('uses a stable name sort for pagination', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new SocialService({
      catalogProducts: { count: () => Promise.resolve(0), findMany },
      $transaction: (operations: unknown[]) => Promise.all(operations),
    } as never, {} as never, {} as never);
    await service.adminList({ sort: 'name' });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: [{ name: 'asc' }, { id: 'asc' }] }));
  });
});
