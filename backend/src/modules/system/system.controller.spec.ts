import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { SystemController } from './system.controller.js';

describe('SystemController language catalog read', () => {
  it('returns only public language administration fields in locale order', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'lang-id', locale: 'th-TH', name: 'Thai', native_name: 'ไทย', active: true, updated_at: new Date('2026-12-23T00:00:00Z') }]);
    const controller = new SystemController({ masterLanguages: { findMany } } as unknown as PrismaService);

    const result = await controller.languages();

    expect(result).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith({ select: { id: true, locale: true, name: true, native_name: true, active: true, updated_at: true }, orderBy: { locale: 'asc' } });
  });
});
