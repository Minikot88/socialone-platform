import { describe, expect, it, vi } from 'vitest';
import { SupportService } from './support.service.js';

describe('SupportService ownership and schema boundaries', () => {
  it('scopes customer ticket reads to the owner and exposes public messages only', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'ticket-id' });
    const service = new SupportService({ supportTickets: { findFirst } } as never, {} as never);
    await service.ticketForUser('customer-id', 'ticket-id');
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'ticket-id', user_id: 'customer-id' }, include: expect.objectContaining({ fromSupportTicketMessagesTicketId: expect.objectContaining({ where: { visibility: 'public' } }) }) }));
  });
  it('maps the unique review/reporter constraint to a duplicate-report conflict', async () => {
    const prisma = {
      supportReviews: { findFirst: vi.fn().mockResolvedValue({ id: 'review-id' }) },
      $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback({ supportReviewReports: { create: vi.fn().mockRejectedValue({ code: 'P2002' }) } })),
    };
    const service = new SupportService(prisma as never, {} as never);
    await expect(service.reportReview('user-id', 'review-id', 'spam')).rejects.toThrow('already reported');
  });
});
