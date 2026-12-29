import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type AuditEvents } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

type Page = { page?: number; pageSize?: number; type?: string };
type TemplateIdentity = { templateKey: string; locale: string };
type TemplateAttempt = TemplateIdentity & { expectedVersion: number; attemptId: string };
type TemplateWrite = TemplateAttempt & { title: string; body: string; status: 'draft' | 'active' | 'retired' };
type AttemptClient = Pick<PrismaService, '$queryRaw' | 'notificationTemplates'>;
const templateIdentity = (input: TemplateIdentity) => ({ template_key: input.templateKey, channel: 'in_app', locale: input.locale });
const attemptSlot = (input: TemplateAttempt) => ({ ...templateIdentity(input), version: input.expectedVersion + 1 });
const discardedSlot = (input: TemplateAttempt) => JSON.stringify([input.templateKey, input.locale, input.expectedVersion + 1]);
const templateReceipt = { id: true, template_key: true, channel: true, locale: true, version: true, status: true } as const;
type AttemptSnapshot = {
  audit: Pick<AuditEvents, 'actor_user_id' | 'actor_type' | 'action' | 'entity_schema' | 'entity_type' | 'entity_id' | 'outcome' | 'reason'> | null;
  receipt: Prisma.NotificationTemplatesGetPayload<{ select: typeof templateReceipt }> | null;
  version: number;
};
const templateAudit = { actor_type: 'user', entity_schema: 'notification', entity_type: 'templates', outcome: 'success' } as const;
const templateConflict = 'The template version changed. Review the latest version before saving';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async createInApp(tx: Prisma.TransactionClient, input: { userId: string; type: string; title: string; body: string; refType?: string; refId?: string; outboxEventId?: string }) {
    const preference = await tx.notificationPreferences.findUnique({ where: { user_id_channel_notification_type: { user_id: input.userId, channel: 'in_app', notification_type: input.type } }, select: { enabled: true } });
    if (preference?.enabled === false) return null;
    const notification = await tx.notificationNotifications.create({ data: { user_id: input.userId, notification_type: input.type, content_ref_type: input.refType, content_ref_id: input.refId, title: input.title.slice(0, 180), body: input.body.slice(0, 2000), created_by_event_id: input.outboxEventId } });
    await tx.notificationDeliveries.create({ data: { notification_id: notification.id, channel: 'in_app', attempt_number: 1, status: 'delivered', attempted_at: new Date(), delivered_at: new Date() } });
    return notification;
  }

  async list(userId: string, query: Page) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = { user_id: userId, ...(query.type ? { notification_type: query.type } : {}) };
    const [data, total] = await Promise.all([this.prisma.notificationNotifications.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { created_at: 'desc' } }), this.prisma.notificationNotifications.count({ where })]);
    return { data, total, page, pageSize };
  }

  async detail(userId: string, id: string) { return this.prisma.notificationNotifications.findFirst({ where: { id, user_id: userId } }); }
  async unreadCount(userId: string) { return { count: await this.prisma.notificationNotifications.count({ where: { user_id: userId, read_at: null } }) }; }

  async markRead(userId: string, id: string) {
    const result = await this.prisma.notificationNotifications.updateMany({ where: { id, user_id: userId, read_at: null }, data: { read_at: new Date() } });
    if (!result.count) { const exists = await this.detail(userId, id); if (!exists) throw new NotFoundException('Notification not found'); }
    return { id, read: true };
  }

  async markAllRead(userId: string) { const result = await this.prisma.notificationNotifications.updateMany({ where: { user_id: userId, read_at: null }, data: { read_at: new Date() } }); return { updated: result.count }; }

  preferences(userId: string) { return this.prisma.notificationPreferences.findMany({ where: { user_id: userId }, orderBy: [{ notification_type: 'asc' }, { channel: 'asc' }] }); }

  async setPreference(userId: string, channel: string, type: string, enabled: boolean) {
    if (channel !== 'in_app') throw new NotFoundException('Only in-app notification preferences are enabled');
    return this.prisma.notificationPreferences.upsert({ where: { user_id_channel_notification_type: { user_id: userId, channel, notification_type: type } }, create: { user_id: userId, channel, notification_type: type, enabled }, update: { enabled } });
  }

  adminDeliveries(query: Page) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25;
    return this.prisma.notificationDeliveries.findMany({
      skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ attempted_at: 'desc' }, { id: 'asc' }],
      select: { id: true, channel: true, status: true, created_at: true, relatedNotificationId: { select: { notification_type: true } } },
    }).then(async (data) => ({ data, total: await this.prisma.notificationDeliveries.count(), page, pageSize }));
  }

  adminTemplates(query: Page) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = query.type ? { template_key: { contains: query.type, mode: 'insensitive' as const } } : {};
    return this.prisma.notificationTemplates.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ template_key: 'asc' }, { version: 'desc' }], select: { id: true, template_key: true, channel: true, locale: true, version: true, status: true, updated_at: true } }).then(async (data) => ({ data, total: await this.prisma.notificationTemplates.count({ where }), page, pageSize }));
  }

  async adminTemplateVersion(actorId: string, input: TemplateIdentity & Partial<TemplateAttempt>) {
    const locale = await this.prisma.masterLanguages.findUnique({ where: { locale: input.locale }, select: { locale: true } });
    if (!locale) throw new BadRequestException('Notification locale is not configured');
    if (input.expectedVersion !== undefined && input.attemptId) {
      return this.inspectTemplateAttempt(this.prisma, actorId, { ...input, expectedVersion: input.expectedVersion, attemptId: input.attemptId });
    }
    const latest = await this.prisma.notificationTemplates.findFirst({
      where: templateIdentity(input), orderBy: { version: 'desc' }, select: { version: true },
    });
    return { version: latest?.version ?? 0 };
  }

  private async inspectTemplateAttempt(client: AttemptClient, actorId: string, input: TemplateAttempt) {
    const slot = attemptSlot(input);
    // The audit, exact slot and head must come from the same snapshot while a save commits.
    const [{ audit, receipt, version }] = await client.$queryRaw<[AttemptSnapshot]>`
      SELECT
        (SELECT row_to_json(proof) FROM (
          SELECT actor_user_id, actor_type, action, entity_schema, entity_type, entity_id, outcome, reason
          FROM audit.events WHERE id = ${input.attemptId}::uuid
        ) AS proof) AS audit,
        (SELECT row_to_json(exact_slot) FROM (
          SELECT id, template_key, channel, locale, version, status
          FROM notification.templates
          WHERE template_key = ${slot.template_key} AND channel = ${slot.channel} AND locale = ${slot.locale} AND version = ${slot.version}
        ) AS exact_slot) AS receipt,
        COALESCE((SELECT version FROM notification.templates
          WHERE template_key = ${slot.template_key} AND channel = ${slot.channel} AND locale = ${slot.locale}
          ORDER BY version DESC LIMIT 1), 0) AS version
    `;
    const owned = audit?.actor_user_id === actorId && audit.actor_type === templateAudit.actor_type &&
      audit.entity_schema === templateAudit.entity_schema && audit.entity_type === templateAudit.entity_type && audit.outcome === templateAudit.outcome;
    if (owned && audit.action === 'notification.template.create' && receipt && audit.entity_id === receipt.id) {
      return { version, state: 'committed' as const, receipt };
    }
    if (owned && audit.action === 'notification.template.discard' && audit.reason === discardedSlot(input)) {
      return { version, state: 'discarded' as const, receipt: null };
    }
    return { version, state: audit || receipt ? 'conflict' as const : 'absent' as const, receipt: null };
  }

  async discardTemplateAttempt(actorId: string, input: TemplateAttempt) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const attempt = await this.inspectTemplateAttempt(tx, actorId, input);
        if (attempt.state === 'discarded') return { discarded: true };
        if (attempt.state !== 'absent') throw new ConflictException(templateConflict);
        await tx.auditEvents.create({ data: {
          ...templateAudit, id: input.attemptId, actor_user_id: actorId,
          action: 'notification.template.discard', reason: discardedSlot(input),
        } });
        return { discarded: true };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const attempt = await this.inspectTemplateAttempt(this.prisma, actorId, input);
        if (attempt.state === 'discarded') return { discarded: true };
        throw new ConflictException(templateConflict);
      }
      throw error;
    }
  }

  async saveTemplate(actorId: string, input: TemplateWrite) {
    const identity = templateIdentity(input);
    const version = input.expectedVersion + 1;
    const subject = input.title.slice(0, 180);
    const body_template = input.body.slice(0, 2000);
    const findReplay = async (client: AttemptClient) => {
      const attempt = await this.inspectTemplateAttempt(client, actorId, input);
      if (attempt.state === 'absent') return null;
      if (attempt.state !== 'committed') throw new ConflictException(templateConflict);
      const found = await client.notificationTemplates.findUnique({
        where: { id: attempt.receipt.id },
        select: { ...templateReceipt, subject: true, body_template: true },
      });
      if (!found) throw new ConflictException(templateConflict);
      const { subject: storedTitle, body_template: storedBody, ...receipt } = found;
      if (storedTitle !== subject || storedBody !== body_template || receipt.status !== input.status) throw new ConflictException(templateConflict);
      return receipt;
    };
    try {
      return await this.prisma.$transaction(async (tx) => {
        const latest = await tx.notificationTemplates.findFirst({
          where: identity, orderBy: { version: 'desc' }, select: { version: true },
        });
        if ((latest?.version ?? 0) !== input.expectedVersion) {
          const replay = await findReplay(tx);
          if (replay) return replay;
          throw new ConflictException(templateConflict);
        }
        const locale = await tx.masterLanguages.findUnique({ where: { locale: input.locale }, select: { locale: true } });
        if (!locale) throw new BadRequestException('Notification locale is not configured');
        const created = await tx.notificationTemplates.create({
          data: { ...identity, version, subject, body_template, status: input.status }, select: templateReceipt,
        });
        await tx.auditEvents.create({ data: { ...templateAudit, id: input.attemptId, actor_user_id: actorId, action: 'notification.template.create', entity_id: created.id } });
        return created;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const replay = await findReplay(this.prisma);
        if (replay) return replay;
      }
      throw error;
    }
  }
}
