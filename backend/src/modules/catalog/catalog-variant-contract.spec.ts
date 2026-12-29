import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

it('documents and protects the guarded variant status contract', async () => {
  const update = vi.fn().mockResolvedValue({ id: 'fixture', status: 'active' });
  const module = await Test.createTestingModule({
    controllers: [CatalogController],
    providers: [
      { provide: CatalogService, useValue: { updateAdminVariant: update } },
      { provide: AuthService, useValue: { authenticate: (id: string) => ({ id }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (id: string, permission: string) => id === 'manager' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Catalog fixture').setVersion('1').build());
    const body = doc.paths['/v1/catalog/variants/{id}']?.patch?.requestBody;
    if (!body || !('content' in body)) throw new Error('Missing variant request schema');
    const schema = body.content['application/json']?.schema;
    expect(schema).toMatchObject({ oneOf: [
      { required: ['status', 'expected_status', 'expected_product_version'], additionalProperties: false, properties: {
        status: { enum: ['active', 'inactive', 'retired'] }, expected_status: { enum: ['active', 'inactive', 'retired'] },
        expected_product_version: { type: 'integer', minimum: 1 },
      } },
      { additionalProperties: false },
    ] });
    const server = app.getHttpAdapter().getInstance();
    await server.ready();
    const url = '/v1/catalog/variants/00000000-0000-4000-8000-000000000010';
    const payload = { status: 'active', expected_status: 'inactive', expected_product_version: 7 };
    expect((await server.inject({ method: 'PATCH', url, payload })).statusCode).toBe(401);
    expect((await server.inject({ method: 'PATCH', url, payload, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    expect(update).not.toHaveBeenCalled();
    expect((await server.inject({ method: 'PATCH', url, payload, headers: { cookie: 'session=manager' } })).statusCode).toBe(200);
    expect(update).toHaveBeenCalledExactlyOnceWith(url.split('/').at(-1), payload, 'manager', undefined, undefined);
  } finally {
    await app.close();
  }
});
