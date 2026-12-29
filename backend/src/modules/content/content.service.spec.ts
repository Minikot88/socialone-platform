import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ContentService } from './content.service.js';

const marketId = '00000000-0000-4000-8000-000000000001';
const activityId = '00000000-0000-4000-8000-000000000002';

describe('ContentService activity publication', () => {
  it('uses the active placement window for both matching and selecting public items', async () => {
    const activities = [{ id: activityId, slug: 'fixture-event' }];
    const findMany = vi.fn().mockResolvedValue(activities);
    const count = vi.fn().mockResolvedValue(1);
    const service = new ContentService({
      contentActivities: { findMany, count },
      $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
    } as never, {} as never);

    await expect(service.activities({ placement: 'home_hero', market_id: marketId, featured: 'false' }))
      .resolves.toMatchObject({ data: activities, total: 1 });
    const window = [
      { OR: [{ starts_at: null }, { starts_at: { lte: expect.any(Date) } }] },
      { OR: [{ ends_at: null }, { ends_at: { gt: expect.any(Date) } }] },
    ];
    const placement = { market_id: marketId, placement: 'home_hero', relatedMarketId: { active: true }, AND: window };
    const where = { status: { in: ['published', 'scheduled'] }, AND: window, fromContentActivityPlacementsActivityId: { some: placement } };
    expect(count).not.toHaveBeenCalled();
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where,
      select: expect.objectContaining({ fromContentActivityPlacementsActivityId: expect.objectContaining({ where: placement }) }),
    }));
  });

  it('counts full pages and empty out-of-range pages without changing the listing shape', async () => {
    const findMany = vi.fn()
      .mockResolvedValueOnce([{ id: activityId }])
      .mockResolvedValueOnce([{ id: activityId }])
      .mockResolvedValueOnce([]);
    const count = vi.fn().mockResolvedValue(4);
    const service = new ContentService({ contentActivities: { findMany, count } } as never, {} as never);
    await expect(service.activities({ page: 1, pageSize: 1 })).resolves.toMatchObject({ total: 4, page: 1 });
    await expect(service.activities({ page: 2, pageSize: 3 })).resolves.toMatchObject({ total: 4, page: 2 });
    await expect(service.activities({ page: 3, pageSize: 3 })).resolves.toMatchObject({ total: 4, page: 3, data: [] });
    expect(count).toHaveBeenCalledTimes(2);
  });

  it('preserves display order while selecting eligible placements and hiding unpublished detail', async () => {
    const sorted = [{ id: 'first' }, { id: 'second' }];
    const queryRaw = vi.fn().mockResolvedValue(sorted);
    const findMany = vi.fn().mockResolvedValue([sorted[1], sorted[0]]);
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new ContentService({
      contentActivities: { findMany, findFirst, count: vi.fn().mockResolvedValue(2) },
      $queryRaw: queryRaw,
    } as never, {} as never);
    await expect(service.activities({ placement: 'home_hero', sort: 'display_order' })).resolves.toMatchObject({ data: sorted, total: 2 });
    expect(queryRaw).toHaveBeenCalledWith(expect.objectContaining({
      sql: expect.stringContaining('catalog.markets m WHERE m.id = p.market_id AND m.active'),
    }));
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({ fromContentActivityPlacementsActivityId: expect.objectContaining({
        where: expect.objectContaining({ relatedMarketId: { active: true } }),
      }) }),
    }));
    await expect(service.activity('unpublished')).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ status: { in: ['published', 'scheduled'] } }) }));
  });

  it('rejects a partial schedule edit when it makes the stored end precede the new start', async () => {
    const transaction = vi.fn();
    const service = new ContentService({
      contentActivities: { findUnique: vi.fn().mockResolvedValue({ starts_at: new Date('2026-01-01Z'), ends_at: new Date('2026-01-02Z') }) },
      $transaction: transaction,
    } as never, {} as never);
    await expect(service.updateActivity(activityId, { starts_at: '2026-01-03T00:00:00.000Z' }, 'actor')).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
  });
});

describe('ContentService promotion acceptance', () => {
  it('quotes only eligible lines, keeps the lowest cap and never reserves a redemption', async () => {
    const promo = {
      id: 'promotion', code: 'FIXTURE', name: 'Local promotion fixture', currency_code: 'THB',
      discount_type: 'percent', discount_value: '20', max_redemptions: 3, per_user_limit: 1,
      fromContentPromotionConditionsPromotionId: [
        { condition_type: 'minimum_spend', condition_value: { minimum_minor: '1000', maximum_discount_minor: '180' } },
        { condition_type: 'minimum_spend', condition_value: { minimum_minor: '1000', maximum_discount_minor: '200' } },
        { condition_type: 'market', condition_value: { market_id: marketId } },
      ],
      fromContentPromotionProductsPromotionId: [{ product_id: activityId, variant_id: null }],
    };
    const count = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0).mockResolvedValueOnce(1).mockResolvedValueOnce(1).mockResolvedValueOnce(3).mockResolvedValueOnce(0);
    const create = vi.fn();
    const service = new ContentService({
      contentPromotions: { findFirst: vi.fn().mockResolvedValue(promo) },
      contentPromotionRedemptions: { count, create },
    } as never, {} as never);
    const input = {
      code: 'fixture', market_id: marketId, currency_code: 'THB', subtotal_minor: '2000',
      items: [
        { product_id: activityId, line_subtotal_minor: '1200' },
        { product_id: '00000000-0000-4000-8000-000000000003', line_subtotal_minor: '800' },
      ],
    };
    await expect(service.evaluatePromotion(input, 'customer')).resolves.toMatchObject({
      eligible: true, discount_minor: '180', payable_minor: '1820', stacking: false, redemption_reserved: false,
    });
    await expect(service.evaluatePromotion(input, 'customer')).resolves.toEqual({ eligible: false, reason: 'user_limit_reached' });
    await expect(service.evaluatePromotion(input, 'customer')).resolves.toEqual({ eligible: false, reason: 'redemption_limit_reached' });
    promo.fromContentPromotionConditionsPromotionId[0]!.condition_value.maximum_discount_minor = '-50';
    await expect(service.evaluatePromotion(input, 'customer')).resolves.toEqual({ eligible: false, reason: 'promotion_unavailable' });
    expect(count).toHaveBeenCalledWith({ where: { promotion_id: 'promotion', user_id: 'customer' } });
    expect(create).not.toHaveBeenCalled();
  });

  it('validates partial discount, currency and schedule changes against the saved promotion', async () => {
    const transaction = vi.fn();
    const findUnique = vi.fn().mockResolvedValue({
      discount_type: 'percent', discount_value: '25', currency_code: null,
      starts_at: new Date('2026-01-01T00:00:00Z'), ends_at: new Date('2026-01-02T00:00:00Z'),
    });
    const service = new ContentService({ contentPromotions: { findUnique }, $transaction: transaction } as never, {} as never);
    await expect(service.updatePromotion(activityId, { discount_value: '200' }, 'staff')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.updatePromotion(activityId, { discount_type: 'fixed' }, 'staff')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.updatePromotion(activityId, { starts_at: '2026-01-03T00:00:00.000Z' }, 'staff')).rejects.toBeInstanceOf(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
  });
});
