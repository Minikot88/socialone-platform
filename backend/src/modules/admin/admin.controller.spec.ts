import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuthorizationService } from '../access-control/authorization.service.js';
import type { EmailDeliveryService } from '../auth/email-delivery.service.js';
import { AdminController } from './admin.controller.js';

describe('AdminController media library read', () => {
  it('paginates metadata, serializes byte sizes, and excludes storage secrets', async () => {
    const asset = { id: 'asset-id', mime_type: 'image/webp', byte_size: 4096n, visibility: 'private', scan_status: 'clean', rights_status: 'approved', alt_text: 'cover', created_at: new Date('2026-12-23T00:00:00Z'), fromMediaAssetVariantsAssetId: [{ id: 'variant-id', variant_key: 'thumb', mime_type: 'image/webp', byte_size: 1024n, width: 160, height: 90 }] };
    const findMany = vi.fn().mockResolvedValue([asset]);
    const count = vi.fn().mockResolvedValue(1);
    const prisma = { mediaAssets: { findMany, count } } as unknown as PrismaService;
    const controller = new AdminController(prisma, {} as AuthorizationService, {} as EmailDeliveryService);

    const result = await controller.listMediaAssets({ page: 1, pageSize: 25, q: 'cover', scanStatus: 'clean', rightsStatus: 'approved' });

    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 25, data: [{ byte_size: '4096', fromMediaAssetVariantsAssetId: [{ byte_size: '1024' }] }] });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ scan_status: 'clean', rights_status: 'approved' }), select: expect.not.objectContaining({ storage_key: true, bucket: true, sha256: true }) }));
  });
});
