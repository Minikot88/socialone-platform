import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';

it('requires catalog management for stored batch staging', async () => {
  const stage = vi.fn().mockResolvedValue({ items: [] });
  const module = await Test.createTestingModule({
    controllers: [SocialController],
    providers: [
      { provide: SocialService, useValue: { stageStoredAds4uBatch: stage } },
      { provide: CatalogService, useValue: {} },
      { provide: AuthService, useValue: { authenticate: (session: string) => ({ id: session }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (user: string, permission: string) => user === 'catalog' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  try {
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const path = '/v1/social/admin/services/from-stored-ads4u-batch';
    expect(document.paths[path]?.post?.requestBody).toMatchObject({
      content: { 'application/json': { schema: { properties: { items: { minItems: 2, maxItems: 20 } } } } },
    });
    const payload = { items: [] };
    expect((await app.inject({ method: 'POST', url: path, payload })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: path, payload, headers: { cookie: 'session=member' } })).statusCode).toBe(403);
    expect(stage).not.toHaveBeenCalled();
    expect((await app.inject({ method: 'POST', url: path, payload, headers: { cookie: 'session=catalog' } })).statusCode).toBe(201);
    expect(stage).toHaveBeenCalledOnce();
    expect(stage).toHaveBeenCalledWith(payload, 'catalog', undefined, undefined);
  } finally {
    await app.close();
  }
});
