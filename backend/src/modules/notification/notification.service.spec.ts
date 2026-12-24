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
});
