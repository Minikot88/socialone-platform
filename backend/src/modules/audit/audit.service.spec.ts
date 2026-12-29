import { describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service.js';

describe('AuditService redaction', () => {
  it('redacts secret-shaped keys before writing event JSON', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'event-id' });
    const changesCreateMany = vi.fn().mockResolvedValue({ count: 0 });
    const securityCreate = vi.fn().mockResolvedValue({ id: 'security-event' });
    const prisma = { auditEvents: { create }, auditEventChanges: { createMany: changesCreateMany }, auditSecurityEvents: { create: securityCreate }, $transaction: (callback: (tx: unknown) => unknown) => callback(prisma) };
    const service = new AuditService(prisma as never);
    await service.record({ actorType: 'user', action: 'test', entityType: 'test', outcome: 'success', roleSnapshot: ['CUSTOMER'], reason: 'token=very-secret', changes: [{ fieldName: 'status', before: 'draft', after: 'published' }, { fieldName: 'api_key', before: 'old-secret', after: 'new-secret' }] });
    await service.recordSecurity({ eventType: 'test', outcome: 'failure', details: { password: 'never-store', safe: 'visible' } });
    const stored = securityCreate.mock.calls[0]?.[0].data.details_redacted;
    expect(stored).toEqual({ password: '[REDACTED]', safe: 'visible' });
    expect(JSON.stringify(stored)).not.toContain('never-store');
    expect(create.mock.calls[0]?.[0].data.reason).toBe('token=[REDACTED]');
    expect(changesCreateMany.mock.calls[0]?.[0].data).toEqual([
      { event_id: 'event-id', field_name: 'status', before_redacted: 'draft', after_redacted: 'published', redaction_class: 'sensitive' },
      { event_id: 'event-id', field_name: 'api_key', before_redacted: '[REDACTED]', after_redacted: '[REDACTED]', redaction_class: 'sensitive' },
    ]);
  });

  it('tracks the actor and request while masking credentials in structured text', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'security-event' });
    const service = new AuditService({ auditSecurityEvents: { create } } as never);
    const requestId = '00000000-0000-4000-8000-000000000001';
    await service.recordSecurity({
      userId: 'fixture-actor', eventType: 'auth.review', outcome: 'success', requestId,
      details: { status: 'verified', notes: ['authorization: Bearer fixture-value', 'password="fixture phrase"'] },
    });
    expect(create).toHaveBeenCalledExactlyOnceWith({ data: {
      user_id: 'fixture-actor', event_type: 'auth.review', outcome: 'success', request_id: requestId, ip_hash: undefined,
      details_redacted: { status: 'verified', notes: ['authorization=[REDACTED]', 'password=[REDACTED]'] },
    } });
  });
});
