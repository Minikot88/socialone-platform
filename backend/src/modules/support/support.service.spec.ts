import { describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { SupportService } from './support.service.js';

describe('SupportService ownership and schema boundaries', () => {
  it('scopes customer ticket reads to the owner and exposes public messages only', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'ticket-id', status: 'waiting_staff', fromSupportTicketMessagesTicketId: [] });
    const service = new SupportService({ supportTickets: { findFirst } } as never, {} as never);
    await expect(service.ticketForUser('customer-id', 'ticket-id')).resolves.toMatchObject({ status: 'in_progress' });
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

describe('SupportService ticket attachment references', () => {
  const approvedId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
  const unavailableId = 'ffffffff-bbbb-4ccc-8ddd-eeeeeeeeeeee';

  function fixture() {
    const message = { id: 'message', author_type: 'customer' };
    const createAttachments = vi.fn(async ({ data }: { data: Array<{ asset_id: string }> }) => {
      if (new Set(data.map(({ asset_id }) => asset_id)).size !== data.length) throw new Error('Duplicate ticket attachment key');
    });
    const createMessage = vi.fn().mockResolvedValue(message);
    const createOutbox = vi.fn().mockResolvedValue({ id: 'event' });
    const audit = vi.fn();
    const findAssets = vi.fn().mockResolvedValue([{ id: approvedId }]);
    const findTicket = vi.fn().mockResolvedValue({ id: 'ticket', user_id: 'owner', status: 'waiting_staff' });
    const tx = {
      $queryRaw: vi.fn(),
      supportTickets: { findFirst: findTicket },
      mediaAssets: { findMany: findAssets },
      supportTicketMessages: { create: createMessage },
      supportTicketAttachments: { createMany: createAttachments },
      systemOutboxEvents: { create: createOutbox },
      auditEvents: { create: audit },
    };
    const service = new SupportService({ $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx) } as never, {} as never);
    return { service, message, createAttachments, createMessage, createOutbox, audit, findAssets, findTicket };
  }

  it.each([
    ['identical', [approvedId, approvedId]],
    ['case-variant', [approvedId.toUpperCase(), approvedId]],
  ])('links %s approved references once and records the reply', async (_scenario, requestedAssetIds) => {
    const { service, message, createAttachments, createMessage, createOutbox, audit, findAssets } = fixture();
    await expect(service.reply('owner', 'ticket', 'Fixture reply', false, requestedAssetIds)).resolves.toEqual(message);
    expect(findAssets).toHaveBeenCalledExactlyOnceWith({
      where: { id: { in: [approvedId] }, scan_status: 'clean', rights_status: 'approved', visibility: 'public' },
      select: { id: true },
    });
    expect(createAttachments).toHaveBeenCalledExactlyOnceWith({ data: [{ message_id: 'message', asset_id: approvedId }] });
    expect(createMessage).toHaveBeenCalledTimes(1);
    expect(createOutbox).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledTimes(1);
  });

  it('rejects an unavailable reference before writes and accepts a corrected reply', async () => {
    const { service, message, createAttachments, createMessage, createOutbox, audit } = fixture();
    await expect(service.reply('owner', 'ticket', 'Fixture reply', false, [approvedId, unavailableId])).rejects.toBeInstanceOf(ConflictException);
    for (const write of [createMessage, createAttachments, createOutbox, audit]) expect(write).not.toHaveBeenCalled();
    await expect(service.reply('owner', 'ticket', 'Fixture reply', false, [approvedId])).resolves.toEqual(message);
    expect(createAttachments).toHaveBeenCalledTimes(1);
  });

  it('checks ticket ownership before looking up requested media', async () => {
    const { service, findTicket, findAssets, createMessage } = fixture();
    findTicket.mockResolvedValueOnce(null);
    await expect(service.reply('other', 'ticket', 'Fixture reply', false, [approvedId])).rejects.toBeInstanceOf(NotFoundException);
    expect(findTicket).toHaveBeenCalledExactlyOnceWith({
      where: { id: 'ticket', user_id: 'other' },
      select: { id: true, user_id: true, status: true },
    });
    expect(findAssets).not.toHaveBeenCalled();
    expect(createMessage).not.toHaveBeenCalled();
  });
});

describe('SupportService review acceptance', () => {
  it('scopes reviews to the delivered owner and saves eligible images once', async () => {
    const item = { id: 'item' };
    const findFirst = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(item).mockResolvedValueOnce(item);
    const review = { id: 'review', status: 'pending' };
    const create = vi.fn().mockResolvedValueOnce(review).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Duplicate fixture', { code: 'P2002', clientVersion: 'fixture' }),
    );
    const attachments = vi.fn();
    const audit = vi.fn();
    const tx = { supportReviews: { create }, supportReviewImages: { createMany: attachments }, auditEvents: { create: audit } };
    const service = new SupportService({
      commerceOrderItems: { findFirst },
      mediaAssets: { findMany: vi.fn().mockResolvedValue([{ id: 'image' }]) },
      $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx),
    } as never, {} as never);
    const input = { orderItemId: item.id, rating: 4, imageAssetIds: ['image', 'image'] };
    await expect(service.createReview('other', input)).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith({ where: { id: 'item', relatedOrderId: { user_id: 'other', status: { in: ['completed', 'partially_refunded'] } } }, select: { id: true } });
    expect(create).not.toHaveBeenCalled();
    await expect(service.createReview('owner', input)).resolves.toEqual({ ...review, images: ['image'] });
    await expect(service.createReview('owner', input)).rejects.toBeInstanceOf(ConflictException);
    expect(attachments).toHaveBeenCalledExactlyOnceWith({ data: [{ review_id: 'review', asset_id: 'image', sort_order: 0 }] });
    expect(audit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'owner', action: 'support.review.create', entity_id: 'review' }) });
  });

  it('audits only the moderation decision that updates the waiting review', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'review', status: 'pending', user_id: 'owner' });
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const findUniqueOrThrow = vi.fn().mockResolvedValue({ id: 'review', status: 'approved' });
    const audit = vi.fn();
    const tx = { supportReviews: { findUnique, updateMany, findUniqueOrThrow }, auditEvents: { create: audit } };
    const service = new SupportService({ $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx) } as never, {} as never);
    await expect(service.moderateReview('reviewer', 'review', 'approved', 'Meets policy')).resolves.toMatchObject({ status: 'approved' });
    await expect(service.moderateReview('second-reviewer', 'review', 'rejected', 'Stale review')).rejects.toBeInstanceOf(ConflictException);
    expect(updateMany).toHaveBeenNthCalledWith(1, { where: { id: 'review', status: 'pending' }, data: { status: 'approved', moderated_by: 'reviewer', moderated_at: expect.any(Date) } });
    expect(audit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'reviewer', action: 'support.review.moderate', reason: 'Meets policy' }) });
  });

  it('projects only approved reviews and visible media', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const service = new SupportService({ supportReviews: { findMany, count } } as never, {} as never);
    await expect(service.publicReviews('item', {})).resolves.toMatchObject({ data: [], total: 0 });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { order_item_id: 'item', status: 'approved' },
      select: expect.objectContaining({ fromSupportReviewImagesReviewId: expect.objectContaining({
        where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } },
      }) }),
    }));
    expect(count).toHaveBeenCalledWith({ where: { order_item_id: 'item', status: 'approved' } });
  });
});
