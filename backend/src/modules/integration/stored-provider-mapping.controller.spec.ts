import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { StoredProviderMappingController } from './stored-provider-mapping.controller.js';

it('requires catalog permission and binds mapping changes to the requested provider', async () => {
  const id = '123e4567-e89b-42d3-a456-426614174000';
  const tx = {
    integrationProviderMappings: {
      findUnique: vi.fn().mockResolvedValue({ internal_variant_id: id, provider_variant_id: id,
        verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false,
        relatedInternalVariantId: { product_id: id },
        relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } } } }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ id, status: 'draft', row_version: 2 }]),
    catalogProducts: { update: vi.fn() },
  };
  const audit = { record: vi.fn() };
  const transaction = vi.fn((work: (client: typeof tx) => Promise<unknown>) => work(tx));
  const module = await Test.createTestingModule({
    controllers: [StoredProviderMappingController],
    providers: [
      { provide: PrismaService, useValue: { $transaction: transaction } },
      { provide: AuditService, useValue: audit },
      { provide: AuthService, useValue: { authenticate: (session: string) => ({ id: session }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (user: string, permission: string) => user === 'catalog' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  try {
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(document.paths['/v1/admin/providers/{code}/mappings/{id}/review']?.patch?.requestBody)
      .toMatchObject({ content: { 'application/json': { schema: { required: expect.arrayContaining(['expected_product_version']) } } } });
    expect(document.paths['/v1/admin/providers/{code}/mappings/{id}/activation']?.patch?.requestBody)
      .toMatchObject({ content: { 'application/json': { schema: { required: expect.arrayContaining(['expected_active']) } } } });
    const url = '/v1/admin/providers/rexzy/mappings/' + id + '/review';
    const payload = { expected_product_version: 2, expected_verification_state: 'pending',
      verification_state: 'verified', region_match: 'exact', input_match: 'compatible' };
    const headers = { cookie: 'session=catalog' };
    expect((await app.inject({ method: 'PATCH', url, payload })).statusCode).toBe(401);
    expect((await app.inject({ method: 'PATCH', url, payload, headers: { cookie: 'session=member' } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PATCH', url: url.replace('rexzy', '24term'), payload, headers })).statusCode).toBe(400);
    expect(transaction).not.toHaveBeenCalled();
    const response = await app.inject({ method: 'PATCH', url, payload, headers });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toMatchObject({ id, product_version: 3, verification_state: 'verified', active: false });
    expect(audit.record).toHaveBeenCalledOnce();
    expect((await app.inject({ method: 'PATCH', url: url.replace('rexzy', 'ads4u'), payload, headers })).statusCode).toBe(404);
    expect(audit.record).toHaveBeenCalledOnce();
  } finally {
    await app.close();
  }
});
