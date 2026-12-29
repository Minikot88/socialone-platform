import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../../common/api-exception.filter.js';
import { attachRequestContext } from '../../common/request-context.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';

describe('Social price preview request contract', () => {
  const variantId = '00000000-0000-4000-8000-000000000001';
  const endpoint = `/v1/social/variants/${variantId}/price-preview`;
  const offer = { quantity: '500', currency_code: 'THB' };
  const prisma = {
    catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id: variantId }) },
    socialVariantDetails: { findUnique: vi.fn().mockResolvedValue({ min_quantity: 100, max_quantity: 1000, quantity_step: 100, input_constraints: { price_basis_quantity: 100 } }) },
    catalogPrices: { findFirst: vi.fn().mockResolvedValue({ currency_code: 'THB', retail_minor: 125n }) },
  };
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const catalog = {} as CatalogService;
    const social = new SocialService(prisma as unknown as PrismaService, catalog, {} as never);
    const module = await Test.createTestingModule({
      controllers: [SocialController],
      providers: [{ provide: SocialService, useValue: social }, { provide: CatalogService, useValue: catalog }],
    })
      .overrideGuard(SessionAuthGuard).useValue({ canActivate: () => false })
      .overrideGuard(PermissionGuard).useValue({ canActivate: () => false })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.getHttpAdapter().getInstance().addHook('onRequest', attachRequestContext);
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => { await app?.close(); });

  it('publishes the strict JSON request and exact minor-unit response in OpenAPI', () => {
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('SocialOne fixture').setVersion('1').build());
    const operation = document.paths['/v1/social/variants/{variantId}/price-preview']?.post;
    expect(operation?.requestBody).toMatchObject({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object', additionalProperties: false, required: ['quantity', 'currency_code'],
            properties: {
              quantity: { type: 'string', pattern: '^\\d{1,10}$' },
              currency_code: { type: 'string', pattern: '^[A-Z]{3}$' },
            },
          },
        },
      },
    });
    expect(operation?.responses['201']).toMatchObject({ content: { 'application/json': { schema: {
      required: ['currency_code', 'quantity', 'price_basis_quantity', 'retail_minor'],
      properties: { quantity: { type: 'string' }, price_basis_quantity: { type: 'integer' }, retail_minor: { type: 'string' } },
    } } } });
  });

    it('prices the storefront request through the actual route and service', async () => {
    const result = await app.inject({ method: 'POST', url: endpoint, payload: offer });
    expect(result.statusCode).toBe(201);
    expect(result.json()).toEqual({ ...offer, price_basis_quantity: 100, retail_minor: '625' });
  });

it.each([{ quantity: 500, currency_code: 'THB' }, { quantity: '500', currency_code: 'thb' }, { ...offer, unexpected: true }, { quantity: '500' }])('rejects an invalid request %# using the existing validation response', async (payload) => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'POST', url: endpoint, payload });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Request validation failed' },
      requestId: response.headers['x-request-id'],
      correlationId: response.headers['x-correlation-id'],
    });
  });
});
