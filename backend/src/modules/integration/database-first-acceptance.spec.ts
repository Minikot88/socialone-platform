import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { IntegrationAdminService } from './integration-admin.service.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';

afterEach(() => vi.unstubAllGlobals());

describe('database-first stored provider previews', () => {
  it.each(['ads4u', 'byshop'] as const)('binds %s category and text to both stored count and page', async code => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(0);
    const service = new IntegrationAdminService({ integrationProviderProducts: { findMany, count } } as unknown as PrismaService, new ConfigService({}));
    const category = '  ไทย %_ & A+B  ';
    await service.catalogPreview(code, undefined, { page: 2, pageSize: 10 }, 'ABC', category);
    const where = {
      relatedProviderAccountId: { relatedProviderId: { code } },
      source_payload_redacted: { path: ['category'], equals: category },
      OR: [{ name: { contains: 'ABC', mode: 'insensitive' } }, { external_product_id: { contains: 'ABC', mode: 'insensitive' } }],
    };
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 10, take: 10 }));
    expect(count).toHaveBeenCalledWith({ where });
    await expect(service.catalogPreview('rexzy', undefined, undefined, undefined, category)).rejects.toMatchObject({ status: 400 });
    expect(findMany).toHaveBeenCalledOnce();
  });
  it('filters the stored count and page by literal case-insensitive name or ID without provider access', async () => {
    const fetch = vi.fn().mockRejectedValue(new Error('Provider access forbidden'));
    vi.stubGlobal('fetch', fetch);
    const findMany = vi.fn().mockResolvedValue([]);
    const count = vi.fn().mockResolvedValue(0);
    const service = new IntegrationAdminService({
      integrationProviderProducts: { findMany, count },
    } as unknown as PrismaService, new ConfigService({}));
    await service.catalogPreview('ads4u', 'game-topup', { page: 2, pageSize: 10 }, '  50%_  ');
    const where = {
      relatedProviderAccountId: { relatedProviderId: { code: 'ads4u' } },
      OR: [
        { name: { contains: '50\\%\\_', mode: 'insensitive' } },
        { external_product_id: { contains: '50\\%\\_', mode: 'insensitive' } },
      ],
    };
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where, skip: 10, take: 10 }));
    expect(count).toHaveBeenCalledWith({ where });
    expect(fetch).not.toHaveBeenCalled();
  });
  for (const provider of ['rexzy', 'ads4u', 'byshop'] as const) {
    it.each([1, 2])(`${provider} page %i never calls a provider, even with live reads enabled`, async (page) => {
      const requests = vi.fn().mockRejectedValue(new Error('Provider access forbidden'));
      vi.stubGlobal('fetch', requests);
      const findMany = vi.fn().mockResolvedValue([]);
      const count = vi.fn().mockResolvedValue(0);
      const service = new IntegrationAdminService({
        integrationProviderProducts: { findMany, count },
      } as unknown as PrismaService, new ConfigService({
        REXZY_API_ENABLED: true, ADS4U_API_ENABLED: true, BYSHOP_API_ENABLED: true,
      }));
      const result = await service.catalogPreview(provider, 'game-topup', { page, pageSize: 10 });
      expect(result).toMatchObject({ provider, source: 'stored_read_only', items: [], data_written: false });
      expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: (page - 1) * 10, take: 10 }));
      expect(count).toHaveBeenCalledOnce();
      expect(requests).not.toHaveBeenCalled();
    });
  }
});
