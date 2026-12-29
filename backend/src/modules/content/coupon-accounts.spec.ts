import { describe, it, expect, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ContentService } from './content.service.js';
const id = '00000000-0000-4000-8000-000000000001';
const user = '00000000-0000-4000-8000-000000000002';
function fixture(status = 'draft', conditions: unknown[] = []) {
  const update = vi.fn(), create = vi.fn(), audit = { record: vi.fn() };
  const query = vi.fn().mockResolvedValue(status === 'missing' ? [] : [{ status }]);
  const tx = { $queryRawUnsafe: query, contentPromotionConditions: { findMany: vi.fn().mockResolvedValue(conditions), update, create } };
  const service = new ContentService({ $transaction: (fn: (tx: typeof tx) => unknown) => fn(tx) } as never, audit as never);
  return { service, update, create, audit, query };
}
describe('draft coupon account configuration', () => {
  it('preserves role configuration and other conditions, deduplicating account IDs', async () => {
    const f = fixture('draft', [{ id: 'segment', condition_type: 'customer_segment', condition_value: { role_codes: ['member'] }, sort_order: 1 }]);
    await expect(f.service.updateDraftCouponAccounts(id, { user_ids: [user, user] }, user)).resolves.toEqual({ promotion_id: id, account_count: 1 });
    expect(f.update).toHaveBeenCalledWith({ where: { id: 'segment' }, data: { condition_value: { role_codes: ['member'], user_ids: [user] } } });
    expect(f.query).toHaveBeenCalledWith(expect.stringContaining('FOR UPDATE'), id);
    expect(f.audit.record).toHaveBeenCalledOnce();
  });
  it('selects an unused condition position', async () => {
    const f = fixture('draft', [{ condition_type: 'market', sort_order: 0 }]);
    await f.service.updateDraftCouponAccounts(id, { user_ids: [user] }, user);
    expect(f.create).toHaveBeenCalledWith({ data: { promotion_id: id, condition_type: 'customer_segment', condition_value: { user_ids: [user] }, sort_order: 1 } });
  });
  it('rejects active, missing, ambiguous and invalid requests before any mutation', async () => {
    const active = fixture('active');
    await expect(active.service.updateDraftCouponAccounts(id, { user_ids: [user] }, user)).rejects.toBeInstanceOf(ConflictException);
    expect(active.update).not.toHaveBeenCalled(); expect(active.create).not.toHaveBeenCalled();
    await expect(fixture('missing').service.updateDraftCouponAccounts(id, { user_ids: [] }, user)).rejects.toBeInstanceOf(NotFoundException);
    await expect(fixture('draft', [{ condition_type: 'customer_segment' }, { condition_type: 'customer_segment' }]).service.updateDraftCouponAccounts(id, { user_ids: [] }, user)).rejects.toBeInstanceOf(ConflictException);
    await expect(fixture().service.updateDraftCouponAccounts(id, { user_ids: ['invalid'] }, user)).rejects.toThrow();
  });
});
