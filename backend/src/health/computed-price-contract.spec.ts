import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import type { PrismaService } from '../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { CatalogController } from '../modules/catalog/catalog.controller.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { DigitalController } from '../modules/digital/digital.controller.js';
import { DigitalService } from '../modules/digital/digital.service.js';

it('documents and validates digital and catalog previews and retains exact minor-unit strings', async () => {
  const id = '00000000-0000-4000-8000-000000000010';
  const variantType = vi.fn().mockResolvedValue({ fromDigitalMobileDetailsVariantId: { variant_id: id } });
  const publicVariant = vi.fn().mockResolvedValue({ id });
  const currentPrice = vi.fn().mockResolvedValue({ currency_code: 'THB', retail_minor: 9007199254740993n });
  const activeRule = vi.fn().mockResolvedValue({ rule_type: 'markup_fixed', fixed_minor: 25n, rate: null, minimum_minor: 0n, active: true });
  const prisma = {
    catalogProductVariants: { findUnique: variantType, findFirst: publicVariant },
    catalogPrices: { findFirst: currentPrice },
    catalogPricingRules: { findUnique: activeRule },
  } as unknown as PrismaService;
  const catalog = new CatalogService(prisma, {} as never);
  const module = await Test.createTestingModule({
    controllers: [CatalogController, DigitalController],
    providers: [
      { provide: CatalogService, useValue: catalog },
      { provide: DigitalService, useValue: new DigitalService(prisma, catalog, {} as never) },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) => userId === 'editor' && permission === 'catalog.pricing.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Pricing fixture').setVersion('1').build());
    const schemas = [
      ['/v1/digital/variants/{id}/price-preview', 'currency_code', '^[A-Z]{3}$'],
      ['/v1/catalog/pricing-rules/{id}/preview', 'base_minor', '^\\d{1,18}$'],
    ];
    for (const [path, field, pattern] of schemas) {
      const operation = document.paths[path]?.post;
      expect(operation?.requestBody).toMatchObject({ required: true, content: { 'application/json': {
        schema: { additionalProperties: false, required: [field], properties: { [field]: { type: 'string', pattern } } },
      } } });
      expect(operation?.responses['201']).toMatchObject({ content: { 'application/json': {
        schema: { properties: { retail_minor: { type: 'string' } } },
      } } });
    }
    const digitalUrl = `/v1/digital/variants/${id}/price-preview`;
    const catalogUrl = `/v1/catalog/pricing-rules/${id}/preview`;
    const editor = { cookie: 'session=editor' };
    for (const payload of [{}, { currency_code: 'thb' }, { currency_code: 'THB', retail_minor: '1' }]) {
      expect((await app.inject({ method: 'POST', url: digitalUrl, payload })).statusCode).toBe(400);
    }
    expect(variantType).not.toHaveBeenCalled();
    expect(currentPrice).not.toHaveBeenCalled();
    const request = { method: 'POST' as const, url: catalogUrl, payload: { base_minor: '999999999999999999' } };
    expect((await app.inject(request)).statusCode).toBe(401);
    expect((await app.inject({ ...request, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    expect((await app.inject({ ...request, headers: editor, payload: { base_minor: 25 } })).statusCode).toBe(400);
    expect(activeRule).not.toHaveBeenCalled();
    const price = await app.inject({ method: 'POST', url: digitalUrl, payload: { currency_code: 'THB' } });
    expect(price.statusCode).toBe(201);
    expect(price.json()).toEqual({ currency_code: 'THB', retail_minor: '9007199254740993' });
    const adjusted = await app.inject({ ...request, headers: editor });
    expect(adjusted.statusCode).toBe(201);
    expect(adjusted.json()).toEqual({ retail_minor: '1000000000000000024' });
  } finally {
    await app.close();
  }
});
