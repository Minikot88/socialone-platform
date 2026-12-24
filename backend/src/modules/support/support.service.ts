import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { NotificationService } from '../notification/notification.service.js';
import { redactSensitiveText } from '../audit/audit.service.js';

type Page = { page?: number; pageSize?: number; q?: string; status?: string };
const pageValues = (query: Page) => ({ page: query.page ?? 1, pageSize: query.pageSize ?? 25 });
const ticketTransitions: Record<string, string[]> = { open: ['in_progress', 'closed'], in_progress: ['waiting_customer', 'resolved', 'closed'], waiting_customer: ['in_progress', 'resolved', 'closed'], resolved: ['open', 'closed'], closed: ['open'] };

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService, private readonly notifications: NotificationService) {}

  ticketCategories() { return this.prisma.masterCategories.findMany({ where: { active: true, relatedCategoryTypeId: { code: 'support' } }, select: { id: true, name: true, slug: true }, orderBy: { name: 'asc' } }); }

  async createTicket(userId: string, input: { subject: string; body: string; categoryId?: string; orderId?: string }) {
    if (input.orderId) {
      const owned = await this.prisma.commerceOrders.findFirst({ where: { id: input.orderId, user_id: userId }, select: { id: true } });
      if (!owned) throw new NotFoundException('Order not found');
    }
    return this.prisma.$transaction(async (tx) => {
      const ticket = await tx.supportTickets.create({ data: { user_id: userId, category_id: input.categoryId, order_id: input.orderId, subject: redactSensitiveText(input.subject).slice(0, 180), status: 'open', priority: 'normal' } });
      const message = await tx.supportTicketMessages.create({ data: { ticket_id: ticket.id, author_id: userId, author_type: 'customer', visibility: 'public', body: redactSensitiveText(input.body).slice(0, 8000) } });
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `support:ticket-created:${ticket.id}`, aggregate_type: 'support_ticket', aggregate_id: ticket.id, event_type: 'support.ticket.created', payload: { ticketId: ticket.id, userId } } });
      await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: 'user', action: 'support.ticket.create', entity_schema: 'support', entity_type: 'tickets', entity_id: ticket.id, outcome: 'success', role_snapshot: [] } });
      return { ...ticket, messages: [message], eventId: event.id };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async ticketsForUser(userId: string, query: Page) {
    const { page, pageSize } = pageValues(query); const where = { user_id: userId, ...(query.status ? { status: query.status } : {}) };
    const [data, total] = await Promise.all([this.prisma.supportTickets.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { updated_at: 'desc' }, select: { id: true, subject: true, status: true, priority: true, created_at: true, updated_at: true, closed_at: true, order_id: true } }), this.prisma.supportTickets.count({ where })]);
    return { data, total, page, pageSize };
  }

  ticketForUser(userId: string, id: string) { return this.prisma.supportTickets.findFirst({ where: { id, user_id: userId }, include: { fromSupportTicketMessagesTicketId: { where: { visibility: 'public' }, orderBy: { created_at: 'asc' }, select: { id: true, author_type: true, body: true, created_at: true } } } }); }

  async reply(userId: string, ticketId: string, body: string, admin = false, attachmentAssetIds: string[] = []) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM support.tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
      const ticket = await tx.supportTickets.findFirst({ where: { id: ticketId, ...(admin ? {} : { user_id: userId }) }, select: { id: true, user_id: true, status: true } });
      if (!ticket) throw new NotFoundException('Ticket not found');
      if (ticket.status === 'closed') throw new ConflictException('Closed ticket must be reopened before replying');
      if (attachmentAssetIds.length) {
        const assets = await tx.mediaAssets.findMany({ where: { id: { in: attachmentAssetIds }, scan_status: 'clean', rights_status: 'approved', visibility: 'public' }, select: { id: true } });
        if (assets.length !== new Set(attachmentAssetIds).size) throw new ConflictException('Attachments must reference approved public media; uploads are not enabled');
      }
      const message = await tx.supportTicketMessages.create({ data: { ticket_id: ticket.id, author_id: userId, author_type: admin ? 'admin' : 'customer', visibility: 'public', body: redactSensitiveText(body).slice(0, 8000) } });
      if (attachmentAssetIds.length) await tx.supportTicketAttachments.createMany({ data: attachmentAssetIds.map((asset_id) => ({ message_id: message.id, asset_id })) });
      const status = admin ? 'waiting_customer' : 'in_progress';
      if (ticket.status !== status) await tx.supportTickets.update({ where: { id: ticket.id }, data: { status, updated_at: new Date() } });
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `support:reply:${message.id}`, aggregate_type: 'support_ticket', aggregate_id: ticket.id, event_type: 'support.ticket.message', payload: { ticketId: ticket.id, messageId: message.id } } });
      if (admin) await this.notifications.createInApp(tx, { userId: ticket.user_id, type: 'support_ticket', title: 'Support replied', body: `There is a new reply on your support ticket.`, refType: 'support_ticket', refId: ticket.id, outboxEventId: event.id });
      await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: admin ? 'admin' : 'user', action: 'support.ticket.reply', entity_schema: 'support', entity_type: 'tickets', entity_id: ticket.id, outcome: 'success', role_snapshot: [] } });
      return message;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async adminTickets(query: Page) {
    const { page, pageSize } = pageValues(query); const where = { ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ subject: { contains: query.q, mode: 'insensitive' as const } }, { relatedUserId: { email_normalized: { contains: query.q.toLowerCase(), mode: 'insensitive' as const } } }] } : {}) };
    const [data, total] = await Promise.all([this.prisma.supportTickets.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { updated_at: 'desc' }, include: { relatedUserId: { select: { id: true, email_normalized: true } }, relatedAssigneeId: { select: { id: true, username_normalized: true } } } }), this.prisma.supportTickets.count({ where })]);
    return { data, total, page, pageSize };
  }

  async updateTicket(actorId: string, ticketId: string, input: { status?: string; priority?: string; assigneeId?: string | null; reason: string }) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM support.tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
      const ticket = await tx.supportTickets.findUnique({ where: { id: ticketId }, select: { id: true, user_id: true, status: true, priority: true, assignee_id: true } });
      if (!ticket) throw new NotFoundException('Ticket not found');
      const status = input.status ?? ticket.status;
      if (status !== ticket.status && !ticketTransitions[ticket.status]?.includes(status)) throw new ConflictException('Invalid support ticket status transition');
      if (input.assigneeId) {
        const active = await tx.identityUsers.findFirst({ where: { id: input.assigneeId, status: 'active' }, select: { id: true } });
        if (!active) throw new NotFoundException('Active assignee not found');
      }
      const updated = await tx.supportTickets.update({ where: { id: ticketId }, data: { status, priority: input.priority ?? ticket.priority, assignee_id: input.assigneeId === undefined ? ticket.assignee_id : input.assigneeId, closed_at: status === 'closed' || status === 'resolved' ? new Date() : null } });
      const event = await tx.systemOutboxEvents.create({ data: { event_key: `support:ticket-updated:${ticketId}:${updated.updated_at.getTime()}`, aggregate_type: 'support_ticket', aggregate_id: ticketId, event_type: 'support.ticket.updated', payload: { ticketId, status } } });
      await this.notifications.createInApp(tx, { userId: ticket.user_id, type: 'support_ticket', title: 'Support ticket updated', body: `Your support ticket status is ${status}.`, refType: 'support_ticket', refId: ticketId, outboxEventId: event.id });
      await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: 'support.ticket.update', entity_schema: 'support', entity_type: 'tickets', entity_id: ticketId, outcome: 'success', reason: redactSensitiveText(input.reason).slice(0, 500), role_snapshot: [] } });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  async createReview(userId: string, input: { orderItemId: string; rating: number; body?: string; imageAssetIds: string[] }) {
    const item = await this.prisma.commerceOrderItems.findFirst({ where: { id: input.orderItemId, relatedOrderId: { user_id: userId, status: { in: ['completed', 'partially_refunded'] } } }, select: { id: true } });
    if (!item) throw new NotFoundException('Delivered order item not found');
    if (input.imageAssetIds.length) {
      const assets = await this.prisma.mediaAssets.findMany({ where: { id: { in: input.imageAssetIds }, scan_status: 'clean', rights_status: 'approved', visibility: 'public' }, select: { id: true } });
      if (assets.length !== new Set(input.imageAssetIds).size) throw new ConflictException('Review images must reference approved public media');
    }
    return this.prisma.$transaction(async (tx) => {
      const review = await tx.supportReviews.create({ data: { user_id: userId, order_item_id: item.id, rating: input.rating, body: input.body ? redactSensitiveText(input.body).slice(0, 4000) : undefined, status: 'pending' } });
      if (input.imageAssetIds.length) await tx.supportReviewImages.createMany({ data: input.imageAssetIds.map((asset_id, sort_order) => ({ review_id: review.id, asset_id, sort_order })) });
      await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: 'user', action: 'support.review.create', entity_schema: 'support', entity_type: 'reviews', entity_id: review.id, outcome: 'success', role_snapshot: [] } });
      return { ...review, images: input.imageAssetIds };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }

  publicReviews(orderItemId: string, query: Page) {
    const { page, pageSize } = pageValues(query); const where = { order_item_id: orderItemId, status: 'approved' };
    return this.prisma.supportReviews.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, select: { id: true, rating: true, body: true, created_at: true, fromSupportReviewImagesReviewId: { orderBy: { sort_order: 'asc' }, select: { asset_id: true } } } }).then(async (data) => ({ data, total: await this.prisma.supportReviews.count({ where }), page, pageSize }));
  }

  async reviewSummary(orderItemId: string) {
    const result = await this.prisma.supportReviews.aggregate({ where: { order_item_id: orderItemId, status: 'approved' }, _avg: { rating: true }, _count: { id: true } });
    return { average_rating: result._avg.rating ?? 0, review_count: result._count.id };
  }

  async adminReviews(query: Page) {
    const { page, pageSize } = pageValues(query); const where = query.status ? { status: query.status } : {};
    const [data, total] = await Promise.all([this.prisma.supportReviews.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, include: { relatedUserId: { select: { id: true, email_normalized: true } }, relatedOrderItemId: { select: { order_id: true, product_name_snapshot: true } }, fromSupportReviewImagesReviewId: true } }), this.prisma.supportReviews.count({ where })]);
    return { data, total, page, pageSize };
  }

  async moderateReview(actorId: string, id: string, status: 'approved' | 'rejected', reason: string) {
    return this.prisma.$transaction(async (tx) => {
      const review = await tx.supportReviews.findUnique({ where: { id }, select: { id: true, status: true, user_id: true } });
      if (!review) throw new NotFoundException('Review not found');
      if (review.status !== 'pending' && review.status !== 'flagged') throw new ConflictException('Review is not awaiting moderation');
      const updated = await tx.supportReviews.update({ where: { id }, data: { status, moderated_by: actorId, moderated_at: new Date() } });
      await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: 'support.review.moderate', entity_schema: 'support', entity_type: 'reviews', entity_id: id, outcome: 'success', reason: redactSensitiveText(reason).slice(0, 500), role_snapshot: [] } });
      return updated;
    });
  }

  async reportReview(userId: string, reviewId: string, reasonCode: 'spam' | 'harassment' | 'misleading' | 'privacy' | 'other', details?: string) {
    const review = await this.prisma.supportReviews.findFirst({ where: { id: reviewId, status: 'approved' }, select: { id: true } });
    if (!review) throw new NotFoundException('Approved review not found');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const report = await tx.supportReviewReports.create({ data: { review_id: review.id, reporter_user_id: userId, reason_code: reasonCode, details_redacted: details ? redactSensitiveText(details).slice(0, 1000) : undefined }, select: { id: true, review_id: true, reason_code: true, status: true, created_at: true } });
        await tx.auditEvents.create({ data: { actor_user_id: userId, actor_type: 'user', action: 'support.review.report', entity_schema: 'support', entity_type: 'review_reports', entity_id: report.id, outcome: 'success', role_snapshot: [] } });
        return report;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw new ConflictException('You have already reported this review');
      throw error;
    }
  }

  async adminReviewReports(query: Page) {
    const { page, pageSize } = pageValues(query); const where = query.status ? { status: query.status } : {};
    const [data, total] = await Promise.all([
      this.prisma.supportReviewReports.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' }, include: { relatedReviewId: { select: { id: true, status: true, rating: true, body: true } }, relatedReporterId: { select: { id: true } }, relatedModeratedById: { select: { id: true } } } }),
      this.prisma.supportReviewReports.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async resolveReviewReport(actorId: string, reportId: string, status: 'reviewing' | 'resolved' | 'rejected', moderationReason: string, resolution?: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM support.review_reports WHERE id = ${reportId}::uuid FOR UPDATE`;
      const report = await tx.supportReviewReports.findUnique({ where: { id: reportId }, select: { id: true, status: true } });
      if (!report) throw new NotFoundException('Review report not found');
      if (!['pending', 'reviewing'].includes(report.status)) throw new ConflictException('Review report is already resolved');
      if (status !== 'reviewing' && !resolution?.trim()) throw new ConflictException('A resolution note is required for a terminal decision');
      const terminal = status === 'resolved' || status === 'rejected';
      const updated = await tx.supportReviewReports.update({ where: { id: reportId }, data: { status, moderated_by: actorId, moderation_reason: redactSensitiveText(moderationReason).slice(0, 500), resolution: resolution ? redactSensitiveText(resolution).slice(0, 1000) : undefined, resolved_at: terminal ? new Date() : null } });
      await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: 'support.review_report.moderate', entity_schema: 'support', entity_type: 'review_reports', entity_id: reportId, outcome: 'success', reason: redactSensitiveText(moderationReason).slice(0, 500), role_snapshot: [] } });
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 3000, timeout: 10000 });
  }
}
