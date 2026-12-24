import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

type Page = { page?: number; pageSize?: number; type?: string };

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
    return this.prisma.notificationDeliveries.findMany({ skip: (page - 1) * pageSize, take: pageSize, orderBy: { attempted_at: 'desc' }, include: { relatedNotificationId: { select: { user_id: true, notification_type: true, content_ref_type: true, content_ref_id: true } } } }).then(async (data) => ({ data, total: await this.prisma.notificationDeliveries.count(), page, pageSize }));
  }

  adminTemplates(query: Page) {
    const page = query.page ?? 1; const pageSize = query.pageSize ?? 25; const where = query.type ? { template_key: { contains: query.type, mode: 'insensitive' as const } } : {};
    return this.prisma.notificationTemplates.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: [{ template_key: 'asc' }, { version: 'desc' }], select: { id: true, template_key: true, channel: true, locale: true, version: true, status: true, updated_at: true } }).then(async (data) => ({ data, total: await this.prisma.notificationTemplates.count({ where }), page, pageSize }));
  }

  async saveTemplate(actorId: string, input: { templateKey: string; locale: string; title: string; body: string; status: 'draft' | 'active' | 'paused' }) {
    const channel = 'in_app';
    const latest = await this.prisma.notificationTemplates.findFirst({ where: { template_key: input.templateKey, channel, locale: input.locale }, orderBy: { version: 'desc' }, select: { version: true } });
    const template = await this.prisma.notificationTemplates.create({ data: { template_key: input.templateKey, channel, locale: input.locale, version: (latest?.version ?? 0) + 1, subject: input.title.slice(0, 180), body_template: input.body.slice(0, 2000), status: input.status } });
    await this.prisma.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: 'notification.template.create', entity_schema: 'notification', entity_type: 'templates', entity_id: template.id, outcome: 'success', role_snapshot: [] } });
    return { id: template.id, template_key: template.template_key, channel: template.channel, locale: template.locale, version: template.version, status: template.status };
  }
}
