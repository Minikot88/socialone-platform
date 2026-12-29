import { describe, it, expect, vi } from 'vitest';
import { ContentService } from './content.service.js';

const promotion = (id: string, conditions: unknown[], extra = {}) => ({
  id, code: id.toUpperCase(), name: id, discount_type: 'percent', discount_value: '10',
  currency_code: null, ends_at: new Date('2030-01-01'), max_redemptions: null, per_user_limit: 1,
  fromContentPromotionConditionsPromotionId: conditions.map(condition_value => ({ condition_value })), ...extra,
});
function fixture(promotions: unknown[], roles = false, counts = [0, 0]) {
  const findMany = vi.fn().mockResolvedValue(promotions);
  const findRoles = vi.fn().mockResolvedValue(roles ? [{ relatedRoleId: { code: 'member' } }] : []);
  const count = vi.fn().mockImplementation(({ where }) => Promise.resolve(where.user_id ? counts[1] : counts[0]));
  const service = new ContentService({
    contentPromotions: { findMany }, accessUserRoles: { findMany: findRoles },
    contentPromotionRedemptions: { count },
  } as never, {} as never);
  return { service, findMany, findRoles, count };
}
describe('account coupon visibility', () => {
  it('never returns segmented promotions through public listing or detail', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const findFirst = vi.fn().mockResolvedValue(null);
    const service = new ContentService({ contentPromotions: { findMany, findFirst } } as never, {} as never);
    await service.promotions();
    await expect(service.promotion('PRIVATE')).rejects.toThrow();
    const restriction = { fromContentPromotionConditionsPromotionId: { none: { condition_type: 'customer_segment' } } };
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining(restriction) }));
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining(restriction) }));
  });
  it('returns only matching accounts and never includes segment configuration', async () => {
    const { service, count } = fixture([
      promotion('mine', [{ user_ids: ['user-a'] }]),
      promotion('other', [{ user_ids: ['user-b'] }]),
      promotion('both', [{ user_ids: ['user-a'] }, { user_ids: ['user-b'] }]),
      promotion('empty', [{}]),
    ]);
    const result = await service.myCoupons('user-a');
    expect(result.map(item => item.id)).toEqual(['mine']);
    expect(result[0]).not.toHaveProperty('fromContentPromotionConditionsPromotionId');
    expect(count).toHaveBeenCalledTimes(2);
  });
  it('uses only current non-revoked role assignments for configured roles', async () => {
    const { service, findMany, findRoles } = fixture([promotion('role', [{ role_codes: ['member'] }])], true);
    expect((await service.myCoupons('user-a')).map(item => item.id)).toEqual(['role']);
    expect(findRoles).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ user_id: 'user-a', revoked_at: null }) }));
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ fromContentPromotionConditionsPromotionId: { some: { condition_type: 'customer_segment', OR: [ { condition_value: { path: ['user_ids'], array_contains: ['user-a'] } }, { condition_value: { path: ['role_codes'], array_contains: ['member'] } } ] } } }) }));
  });
  it('omits expired usage and global limits without creating a redemption', async () => {
    const limited = promotion('limited', [{ user_ids: ['user-a'] }], { max_redemptions: 2 });
    expect(await fixture([limited], false, [2, 0]).service.myCoupons('user-a')).toEqual([]);
    expect(await fixture([limited], false, [1, 1]).service.myCoupons('user-a')).toEqual([]);
  });
  it('fails closed for malformed segment configuration', async () => {
    expect(await fixture([promotion('bad', [null, 'bad', { user_ids: [123], role_codes: [false] }])]).service.myCoupons('user-a')).toEqual([]);
  });
});

it('returns the same unavailable response for unknown and inaccessible codes before currency checks', async () => {
  const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
    currency_code: 'USD',
    fromContentPromotionConditionsPromotionId: [{ condition_type: 'customer_segment', condition_value: { user_ids: ['other'] } }],
  });
  const service = new ContentService({ contentPromotions: { findFirst } } as never, {} as never);
  const input = { code: 'PRIVATE', market_id: '00000000-0000-4000-8000-000000000001', currency_code: 'THB', subtotal_minor: '100', items: [{ product_id: '00000000-0000-4000-8000-000000000002', line_subtotal_minor: '100' }] };
  const unknown = await service.evaluatePromotion(input, 'user-a');
  expect(await service.evaluatePromotion(input, 'user-a')).toEqual(unknown);
  expect(unknown).toEqual({ eligible: false, reason: 'promotion_unavailable' });
});
