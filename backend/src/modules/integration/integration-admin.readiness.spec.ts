import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { IntegrationAdminController } from './integration-admin.controller.js';
import { IntegrationAdminService } from './integration-admin.service.js';

it('only exposes stored catalog readiness to catalog managers', async () => {
  const readiness = vi.fn().mockResolvedValue({ provider: 'rexzy', data_written: false });
  const module = await Test.createTestingModule({
    controllers: [IntegrationAdminController],
    providers: [
      { provide: IntegrationAdminService, useValue: { catalogReadiness: readiness } },
      { provide: AuthService, useValue: { authenticate: (id: string) => ({ id }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (id: string, permission: string) => id === 'catalog' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  try {
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const operation = document.paths['/v1/admin/providers/{code}/catalog-readiness']?.get;
    expect(operation?.responses['200']).toMatchObject({
      content: { 'application/json': { schema: {
        type: 'object', additionalProperties: false,
        properties: {
          provider: { enum: ['rexzy', 'ads4u', 'byshop'] },
          data_written: { type: 'boolean', enum: [false] },
          provider_price_records: { type: 'array' },
          blockers: { type: 'array' },
        },
      } } },
    });
    const url = '/v1/admin/providers/rexzy/catalog-readiness';
    expect((await app.inject({ url })).statusCode).toBe(401);
    expect((await app.inject({ url, headers: { cookie: 'session=member' } })).statusCode).toBe(403);
    expect(readiness).not.toHaveBeenCalled();
    const headers = { cookie: 'session=catalog' };
    expect((await app.inject({ url: '/v1/admin/providers/24term/catalog-readiness', headers })).statusCode).toBe(400);
    expect(readiness).not.toHaveBeenCalled();
    const response = await app.inject({ url, headers });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.json()).toEqual({ provider: 'rexzy', data_written: false });
    expect(readiness).toHaveBeenCalledExactlyOnceWith('rexzy');
  } finally {
    await app.close();
  }
});
