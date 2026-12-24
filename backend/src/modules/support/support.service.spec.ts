import { describe, expect, it, vi } from 'vitest';
import { SupportService } from './support.service.js';

describe('SupportService ownership and schema boundaries', () => {
  it('scopes customer ticket reads to the owner and exposes public messages only', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'ticket-id' });
    const service = new SupportService({ supportTickets: { findFirst } } as never, {} as never);
    await service.ticketForUser('customer-id', 'ticket-id');
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'ticket-id', user_id: 'customer-id' }, include: expect.objectContaining({ fromSupportTicketMessagesTicketId: expect.objectContaining({ where: { visibility: 'public' } }) }) }));
  });
  it('does not pretend review reports can be persisted without a schema table', async () => {
    const service = new SupportService({} as never, {} as never);
    await expect(service.reportReview('user-id', 'review-id', 'reason')).rejects.toThrow('no review report table');
  });
});
