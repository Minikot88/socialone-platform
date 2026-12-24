import { describe, expect, it, vi } from 'vitest';
import { AuditService } from './audit.service.js';

describe('AuditService redaction', () => {
  it('redacts secret-shaped keys before writing event JSON', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'event-id' });
    const securityCreate = vi.fn().mockResolvedValue({ id: 'security-event' });
    const service = new AuditService({ auditEvents: { create }, auditSecurityEvents: { create: securityCreate } } as never);
    await service.record({ actorType: 'user', action: 'test', entityType: 'test', outcome: 'success', roleSnapshot: ['CUSTOMER'], reason: 'token=very-secret' });
    await service.recordSecurity({ eventType: 'test', outcome: 'failure', details: { password: 'never-store', safe: 'visible' } });
    const stored = securityCreate.mock.calls[0]?.[0].data.details_redacted;
    expect(stored).toEqual({ password: '[REDACTED]', safe: 'visible' });
    expect(JSON.stringify(stored)).not.toContain('never-store');
    expect(create.mock.calls[0]?.[0].data.reason).toBe('token=[REDACTED]');
  });
});
