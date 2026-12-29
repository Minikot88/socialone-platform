import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';

const prohibitedKey = /(password|token|secret|credential|api.?key|authorization|cookie)/i;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const uuidOrUndefined = (value?: string) => value && uuidPattern.test(value) ? value : undefined;
export function redactSensitiveText(value: string): string {
  return value
    .replace(/\b(Bearer|Basic)\s+[^\s,;]+/gi, '$1 [REDACTED]')
    .replace(/\b(password|token|secret|api[_ -]?key|authorization|cookie)\b\s*[:=]\s*(?:(?:Bearer|Basic)\s+\[REDACTED\]|"[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1=[REDACTED]')
    .slice(0, 2000);
}

function redact(value: unknown): Prisma.InputJsonValue {
  if (Array.isArray(value)) return value.slice(0, 50).map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).slice(0, 100).map(([key, item]) => [key, prohibitedKey.test(key) ? '[REDACTED]' : redact(item)]));
  }
  if (typeof value === 'string') return redactSensitiveText(value);
  if (value === null) return 'null';
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return String(value).slice(0, 2000);
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: { actorUserId?: string; actorType: 'user' | 'system' | 'provider'; action: string; entityType: string; entitySchema?: string; entityId?: string; outcome: string; reason?: string; requestId?: string; correlationId?: string; ip?: string; userAgent?: string; roleSnapshot?: string[]; changes?: Array<{ fieldName: string; before: unknown; after: unknown; redactionClass?: string }> }, dbTx?: Prisma.TransactionClient) {
    const execute = async (tx: Prisma.TransactionClient) => {
      const event = await tx.auditEvents.create({ data: {
        actor_user_id: input.actorUserId,
        actor_type: input.actorType,
        role_snapshot: redact(input.roleSnapshot ?? []),
        action: input.action.slice(0, 120),
        entity_schema: input.entitySchema?.slice(0, 80),
        entity_type: input.entityType.slice(0, 100),
        entity_id: input.entityId?.slice(0, 100),
        outcome: input.outcome.slice(0, 30),
        reason: input.reason ? redactSensitiveText(input.reason).slice(0, 500) : undefined,
        request_id: uuidOrUndefined(input.requestId),
        correlation_id: uuidOrUndefined(input.correlationId),
        ip_hash: input.ip ? createHash('sha256').update(input.ip).digest() : undefined,
        user_agent_redacted: input.userAgent ? redactSensitiveText(input.userAgent).slice(0, 180) : undefined,
      } });
      const changes = (input.changes ?? []).filter((item) => /^[a-z][a-z0-9_]{0,63}$/u.test(item.fieldName)).slice(0, 50);
      if (changes.length) await tx.auditEventChanges.createMany({ data: changes.map((change) => { const sensitiveField = prohibitedKey.test(change.fieldName); const redactionClass = ['public', 'personal', 'sensitive', 'secret'].includes(change.redactionClass ?? '') ? change.redactionClass! : 'sensitive'; return { event_id: event.id, field_name: change.fieldName, before_redacted: sensitiveField ? '[REDACTED]' : redact(change.before), after_redacted: sensitiveField ? '[REDACTED]' : redact(change.after), redaction_class: redactionClass }; }) });
      return event;
    };
    return dbTx ? execute(dbTx) : this.prisma.$transaction(execute);
  }

  async recordSecurity(input: { userId?: string; eventType: string; outcome: string; requestId?: string; ip?: string; details?: Record<string, unknown> }) {
    return this.prisma.auditSecurityEvents.create({ data: {
      user_id: input.userId,
      event_type: input.eventType.slice(0, 120),
      outcome: input.outcome.slice(0, 30),
      request_id: uuidOrUndefined(input.requestId),
      ip_hash: input.ip ? createHash('sha256').update(input.ip).digest() : undefined,
      details_redacted: redact(input.details ?? {}),
    } });
  }
}
