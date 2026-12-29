import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

describe('ReportsService safety', () => {
  it('rejects reversed and oversized date ranges before reading data', async () => {
    const prisma = { $queryRaw: vi.fn() };
    const service = new ReportsService(prisma as never);
    await expect(service.report('sales', { from: '2026-02-02', to: '2026-02-01' })).rejects.toThrow('valid date range');
    await expect(service.report('sales', { from: '2025-01-01', to: '2026-02-02' })).rejects.toThrow('valid date range');
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('escapes CSV values that could be interpreted as spreadsheet formulas', () => {
    const service = new ReportsService({} as never);
    const csvCell = (service as unknown as { csvCell(value: unknown): string }).csvCell.bind(service);
    expect(csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(csvCell('safe, value')).toBe('"safe, value"');
  });

  it('requires audit scope and restricts audit reads to the approved metadata projection', async () => {
    const data = [{ id: 'audit-event', actor_type: 'user', action: 'identity.user.status.update', outcome: 'success' }];
    const findMany = vi.fn().mockResolvedValue(data);
    const service = new ReportsService({ auditEvents: { findMany, count: vi.fn().mockResolvedValue(1) } } as never);
    const hasPermission = vi.fn(async (actorId: string, permission: string) => actorId === 'auditor' && permission === 'audit.read');
    const controller = new ReportsController(service, { hasPermission } as never);
    const query = { from: '2026-01-01T00:00:00.000Z', to: '2026-01-02T00:00:00.000Z', page: 1, pageSize: 25, sort: 'desc' as const };
    await expect(controller.report({ user: { id: 'member' } }, 'audit', query)).rejects.toBeInstanceOf(ForbiddenException);
    expect(findMany).not.toHaveBeenCalled();
    await expect(controller.report({ user: { id: 'auditor' } }, 'audit', query)).resolves.toMatchObject({ data, total: 1 });
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ select: {
      id: true, actor_type: true, action: true, entity_schema: true, entity_type: true, outcome: true, created_at: true,
    } }));
  });

  it('uses the same literal action, outcome and time window in audit counts and pages', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(7);
    const service = new ReportsService({ auditEvents: { findMany, count } } as never);
    const from = '2026-01-01T00:00:00.000Z';
    const to = '2026-01-02T00:00:00.000Z';
    const result = await service.report('audit', {
      from, to, q: 'member_update%', status: 'denied', page: 2, pageSize: 5, sort: 'asc',
    });
    const where = {
      created_at: { gte: new Date(from), lt: new Date(to) },
      outcome: 'denied',
      action: { contains: 'member\\_update\\%', mode: 'insensitive' },
    };
    expect(findMany).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where, skip: 5, take: 5, orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
    }));
    expect(count).toHaveBeenCalledExactlyOnceWith({ where });
    expect(result).toEqual({ data: [], total: 7, page: 2, pageSize: 5 });
  });
});
