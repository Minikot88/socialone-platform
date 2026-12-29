import { describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service.js';

describe('NotificationService in-app delivery', () => {
  it('honors disabled preferences and records in-app delivery with the notification', async () => {
    const tx = { notificationPreferences: { findUnique: vi.fn().mockResolvedValue({ enabled: false }) }, notificationNotifications: { create: vi.fn() }, notificationDeliveries: { create: vi.fn() } };
    const service = new NotificationService({} as never);
    await expect(service.createInApp(tx as never, { userId: 'user', type: 'order_status', title: 'Order', body: 'Updated' })).resolves.toBeNull();
    expect(tx.notificationNotifications.create).not.toHaveBeenCalled();
    tx.notificationPreferences.findUnique.mockResolvedValue(null);
    tx.notificationNotifications.create.mockResolvedValue({ id: 'notification' });
    await expect(service.createInApp(tx as never, { userId: 'user', type: 'order_status', title: 'Order', body: 'Updated' })).resolves.toEqual({ id: 'notification' });
    expect(tx.notificationDeliveries.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ channel: 'in_app', status: 'delivered' }) }));
  });

  it('lists, counts and opens only notifications belonging to the session owner', async () => {
    const model = {
      findMany: vi.fn().mockResolvedValue([{ id: 'notice' }]),
      count: vi.fn().mockResolvedValue(1),
      findFirst: vi.fn().mockResolvedValue(null),
    };
    const service = new NotificationService({ notificationNotifications: model } as never);
    await expect(service.list('owner', { page: 2, pageSize: 10, type: 'support_ticket' })).resolves.toEqual({
      data: [{ id: 'notice' }], total: 1, page: 2, pageSize: 10,
    });
    const where = { user_id: 'owner', notification_type: 'support_ticket' };
    expect(model.findMany).toHaveBeenCalledWith({ where, skip: 10, take: 10, orderBy: { created_at: 'desc' } });
    expect(model.count).toHaveBeenCalledWith({ where });
    await expect(service.unreadCount('owner')).resolves.toEqual({ count: 1 });
    expect(model.count).toHaveBeenLastCalledWith({ where: { user_id: 'owner', read_at: null } });
    await expect(service.detail('different-owner', 'notice')).resolves.toBeNull();
    expect(model.findFirst).toHaveBeenCalledWith({ where: { id: 'notice', user_id: 'different-owner' } });
  });

  it('persists read state once and leaves other users’ notifications untouched', async () => {
    const readAt = new Map([['owner:notice', null as Date | null], ['other:notice2', null]]);
    const findFirst = vi.fn(async ({ where }: { where: { id: string; user_id: string } }) => {
      const key = `${where.user_id}:${where.id}`;
      return readAt.has(key) ? { id: where.id, read_at: readAt.get(key) } : null;
    });
    const updateMany = vi.fn(async ({ where, data }: { where: { id?: string; user_id: string; read_at: null }; data: { read_at: Date } }) => {
      const matching = [...readAt].filter(([key, value]) =>
        key.startsWith(`${where.user_id}:`) && (!where.id || key === `${where.user_id}:${where.id}`) && value === where.read_at);
      for (const [key] of matching) readAt.set(key, data.read_at);
      return { count: matching.length };
    });
    const service = new NotificationService({ notificationNotifications: { findFirst, updateMany } } as never);
    await expect(service.markRead('other', 'notice')).rejects.toThrow('Notification not found');
    await expect(service.markRead('owner', 'notice')).resolves.toEqual({ id: 'notice', read: true });
    const saved = readAt.get('owner:notice');
    expect(saved).toBeInstanceOf(Date);
    await expect(service.markRead('owner', 'notice')).resolves.toEqual({ id: 'notice', read: true });
    expect(readAt.get('owner:notice')).toBe(saved);
    readAt.set('owner:notice3', null);
    await expect(service.markAllRead('owner')).resolves.toEqual({ updated: 1 });
    expect(readAt.get('owner:notice3')).toBeInstanceOf(Date);
    expect(readAt.get('other:notice2')).toBeNull();
  });
});

describe('NotificationService admin delivery and template versions', () => {
  it('selects only the metadata shown in delivery history', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(26);
    const service = new NotificationService({ notificationDeliveries: { findMany, count } } as never);
    await expect(service.adminDeliveries({ page: 2 })).resolves.toEqual({ data: [], total: 26, page: 2, pageSize: 25 });
    expect(findMany).toHaveBeenCalledExactlyOnceWith({
      skip: 25, take: 25, orderBy: [{ attempted_at: 'desc' }, { id: 'asc' }],
      select: { id: true, channel: true, status: true, created_at: true, relatedNotificationId: { select: { notification_type: true } } },
    });
  });

  it('returns the original version receipt on an exact retry and rejects different content', async () => {
    const receipt = { id: 'fixture-template', template_key: 'order.status', channel: 'in_app', locale: 'th-TH', status: 'draft', version: 2 };
    const findUnique = vi.fn().mockResolvedValue({ ...receipt, subject: 'Fixture title', body_template: 'Fixture body' });
    const create = vi.fn();
    const audit = vi.fn();
    const proof = { actor_user_id: 'fixture-admin', actor_type: 'user', action: 'notification.template.create',
      entity_schema: 'notification', entity_type: 'templates', entity_id: receipt.id, outcome: 'success', reason: null };
    const queryRaw = vi.fn().mockResolvedValue([{ audit: proof, version: 3, receipt }]);
    const tx = { $queryRaw: queryRaw, notificationTemplates: { findFirst: vi.fn().mockResolvedValue({ version: 3 }), findUnique, create }, auditEvents: { create: audit } };
    const service = new NotificationService({ $transaction: (execute: (db: typeof tx) => Promise<unknown>) => execute(tx) } as never);
    const request = { templateKey: 'order.status', locale: 'th-TH', title: 'Fixture title', body: 'Fixture body', status: 'draft' as const,
      expectedVersion: 1, attemptId: '5a5d553b-bb43-4ae0-aeb9-839fd3511023' };
    await expect(service.saveTemplate('fixture-admin', request)).resolves.toEqual(receipt);
    expect(queryRaw.mock.calls[0]).toEqual([expect.any(Array), request.attemptId, 'order.status', 'in_app', 'th-TH', 2, 'order.status', 'in_app', 'th-TH']);
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: receipt.id } }));
    await expect(service.saveTemplate('fixture-admin', { ...request, body: 'Changed body' })).rejects.toMatchObject({ status: 409 });
    await expect(service.saveTemplate('fixture-rival', request)).rejects.toMatchObject({ status: 409 });
    expect(create).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
  });
});
