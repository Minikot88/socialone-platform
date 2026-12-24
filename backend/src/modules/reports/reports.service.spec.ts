import { describe, expect, it, vi } from 'vitest';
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
});
