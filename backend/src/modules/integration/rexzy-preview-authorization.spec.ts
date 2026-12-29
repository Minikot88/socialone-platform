import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { IntegrationAdminController } from './integration-admin.controller.js';
import { IntegrationAdminService } from './integration-admin.service.js';

it('bounds and protects on-demand Rexzy variant reads', async () => {
  const variants = vi.fn().mockResolvedValue({ product_id: 'product', data: [], total: 0, page: 1, pageSize: 25 });
  const list = vi.fn().mockResolvedValue({ items: [], data_written: false });
  const module = await Test.createTestingModule({
    controllers: [IntegrationAdminController],
    providers: [
      { provide: IntegrationAdminService, useValue: { rexzyPreviewVariants: variants, catalogPreview: list } },
      { provide: AuthService, useValue: { authenticate: (id: string) => ({ id }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (id: string) => id === 'catalog' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  const id = '00000000-0000-4000-8000-000000000001';
  const path = `/v1/admin/providers/rexzy/catalog-preview/${id}/variants`;
  try {
    await app.init();
    expect((await app.inject({ url: path })).statusCode).toBe(401);
    expect((await app.inject({ url: path, headers: { cookie: 'session=member' } })).statusCode).toBe(403);
    const headers = { cookie: 'session=catalog' };
    expect((await app.inject({ url: `${path}?pageSize=26`, headers })).statusCode).toBe(400);
    expect((await app.inject({ url: path.replace(id, 'invalid'), headers })).statusCode).toBe(400);
    expect(variants).not.toHaveBeenCalled();
    const response = await app.inject({ url: path, headers });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(variants).toHaveBeenCalledExactlyOnceWith(id, { page: 1, pageSize: 25 });
    const compact = await app.inject({ url: '/v1/admin/providers/rexzy/catalog-preview?compact=true', headers });
    expect(compact.statusCode).toBe(200);
    expect(list).toHaveBeenCalledWith('rexzy', 'game-topup', { page: 1, pageSize: 10 }, undefined, undefined, true);
    expect((await app.inject({ url: '/v1/admin/providers/rexzy/catalog-preview?compact=1', headers })).statusCode).toBe(400);
  } finally { await app.close(); }
});
