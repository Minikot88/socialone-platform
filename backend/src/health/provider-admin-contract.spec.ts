import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { DigitalController } from '../modules/digital/digital.controller.js';
import { DigitalService } from '../modules/digital/digital.service.js';
import { GameController } from '../modules/game/game.controller.js';
import { GameService } from '../modules/game/game.service.js';
import { SocialController } from '../modules/social/social.controller.js';
import { SocialService } from '../modules/social/social.service.js';

it('documents ten Social, Game mapping, and Digital stock request bodies without changing their guards', async () => {
  const module = await Test.createTestingModule({
    controllers: [SocialController, GameController, DigitalController],
    providers: [
      { provide: SocialService, useValue: {} }, { provide: CatalogService, useValue: {} },
      { provide: GameService, useValue: {} }, { provide: DigitalService, useValue: {} },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: () => false } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  const id = '00000000-0000-4000-8000-000000000042';
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Admin catalog fixture').setVersion('1').build());
    function requestSchema(path: string, method: 'post' | 'patch', required: string[]) {
      const body = document.paths[path]?.[method]?.requestBody;
      if (!body || !('content' in body)) throw new Error(`${method} ${path} has no request body`);
      let schema = body.content['application/json']?.schema;
      if (path === '/v1/social/admin/variants/{id}' && schema && 'oneOf' in schema) {
        expect(schema.oneOf?.[0]).toMatchObject({ required: ['status', 'expected_status', 'expected_product_version'] });
        schema = schema.oneOf?.[1];
      }
      if (!schema || !('type' in schema)) throw new Error(`${method} ${path} has no concrete JSON schema`);
      expect(body.required).toBe(true);
      expect(schema).toMatchObject({ type: 'object', additionalProperties: false, ...(required.length ? { required } : {}) });
      if (!required.length) expect(schema.required ?? []).toEqual([]);
      return schema;
    }

    const listResponse = document.paths['/v1/social/admin/services']?.get?.responses?.['200'];
    if (!listResponse || !('content' in listResponse)) throw new Error('Social admin list response missing');
    const listSchema = listResponse.content?.['application/json']?.schema;
    expect(listSchema).toMatchObject({
      type: 'object', required: ['data', 'page', 'pageSize', 'total'],
      properties: { data: { type: 'array', items: { properties: {
        created_at: { type: 'string', format: 'date-time' },
        published_at: { type: 'string', nullable: true },
        status: { enum: ['draft', 'published', 'archived'] },
      } } } },
    });
    const service = requestSchema('/v1/social/admin/services', 'post', ['market_id', 'platform_brand_id', 'service_kind', 'slug', 'name', 'min_quantity', 'max_quantity']);
    expect(service.properties).toMatchObject({ status: { default: 'draft' }, refill_supported: { default: false } });
    const servicePatch = requestSchema('/v1/social/admin/services/{id}', 'patch', []);
    expect(servicePatch.minProperties).toBe(1);
    expect(servicePatch.properties?.status).not.toHaveProperty('default');

    const variant = requestSchema('/v1/social/admin/services/{id}/variants', 'post', ['sku', 'name', 'unit_id', 'quantity', 'min_quantity', 'max_quantity', 'price_basis_quantity', 'input_fields']);
    expect(variant.properties?.input_fields).toMatchObject({
      type: 'array', minItems: 1, maxItems: 50, items: { additionalProperties: false, required: ['field_key', 'label', 'value_type'] },
    });
    const variantPatch = requestSchema('/v1/social/admin/variants/{id}', 'patch', []);
    expect(variantPatch.minProperties).toBeUndefined();
    expect(variantPatch.properties?.fulfillment_mode).not.toHaveProperty('default');
    const price = requestSchema('/v1/social/admin/variants/{id}/prices', 'post', ['currency_code', 'retail_minor', 'effective_from']);
    expect(price.properties?.retail_minor).toMatchObject({ type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER });
    const timestamp = (price.properties?.effective_from as { pattern: string }).pattern;
    expect(new RegExp(timestamp).test('2026-12-25T12:00Z')).toBe(true);
    expect(new RegExp(timestamp).test('2026-12-25T12:00:00+00:00')).toBe(false);

    for (const [create, status] of [
      ['/v1/social/admin/variants/{id}/provider-mappings', '/v1/social/admin/provider-mappings/{id}/status'],
      ['/v1/games/packages/{variantId}/provider-mappings', '/v1/games/provider-mappings/{mappingId}/status'],
    ] as const) {
      expect(requestSchema(create, 'post', ['provider_variant_id']).properties).toMatchObject({
        verification_state: { enum: ['pending', 'verified', 'rejected'], default: 'pending' },
        region_match: { enum: ['exact', 'compatible', 'unknown', 'mismatch'], default: 'unknown' },
        input_match: { enum: ['exact', 'compatible', 'unknown', 'mismatch'], default: 'unknown' },
      });
      expect(requestSchema(status, 'patch', ['active']).properties).toMatchObject({ active: { type: 'boolean' } });
    }

    const stock = requestSchema('/v1/digital/admin/variants/{id}/stock/import', 'post', ['codes']);
    expect(stock.properties?.codes).toMatchObject({ minItems: 1, maxItems: 100, items: { minLength: 1, maxLength: 512, writeOnly: true } });
    const codePattern = (stock.properties?.codes as { items: { pattern: string } }).items.pattern;
    expect(new RegExp(codePattern).test('fixture code')).toBe(true);
    expect(new RegExp(codePattern).test(' fixture code')).toBe(false);
    expect(new RegExp(codePattern).test('fixture\tcode')).toBe(false);
    expect(new RegExp(codePattern).test('fixture\n')).toBe(false);

    const url = `/v1/digital/admin/variants/${id}/stock/import`;
    expect((await app.inject({ method: 'POST', url, payload: { codes: ['fixture'] } })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url, headers: { cookie: 'session=fixture' }, payload: { codes: ['fixture'] } })).statusCode).toBe(403);
  } finally {
    await app.close();
  }
});
