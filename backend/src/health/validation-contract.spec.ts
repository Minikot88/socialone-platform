import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { promotionEvaluationResponseSchema } from '@socialone/contracts';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { CatalogController } from '../modules/catalog/catalog.controller.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { ContentController } from '../modules/content/content.controller.js';
import { ContentService } from '../modules/content/content.service.js';
import { DigitalController } from '../modules/digital/digital.controller.js';
import { DigitalService } from '../modules/digital/digital.service.js';
import { GameController } from '../modules/game/game.controller.js';
import { GameService } from '../modules/game/game.service.js';
import { SocialController } from '../modules/social/social.controller.js';
import { SocialService } from '../modules/social/social.service.js';

const id = '00000000-0000-4000-8000-000000000042';
const invalid = { valid: false, errors: { value: 'Required' } };
const validate = vi.fn().mockResolvedValue(invalid);
const promotion = {
  id, code: 'FIXTURE', name: 'Scoped fixture', currency_code: 'THB', discount_type: 'fixed', discount_value: '123',
  fromContentPromotionConditionsPromotionId: [], fromContentPromotionProductsPromotionId: [],
};
const findPromotion = vi.fn().mockResolvedValue(promotion);
const redemption = vi.fn();
let app: NestFastifyApplication;

beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [CatalogController, DigitalController, GameController, SocialController, ContentController],
    providers: [
      { provide: CatalogService, useValue: { validateInput: validate } },
      { provide: DigitalService, useValue: { validateInputForAny: validate } },
      { provide: GameService, useValue: { validatePackageInput: validate } },
      { provide: SocialService, useValue: { validateInput: validate } },
      { provide: ContentService, useValue: new ContentService({
        contentPromotions: { findFirst: findPromotion },
        contentPromotionRedemptions: { count: vi.fn().mockResolvedValue(0), create: redemption },
      } as never, {} as never) },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: () => false } },
    ],
  }).compile();
  app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(new ApiExceptionFilter());
  await app.init();
});

afterAll(async () => { await app?.close(); });

it('documents dynamic fields and the field-error response across the product validation routes', async () => {
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Input validation fixture').setVersion('1').build());
  const paths = [
    { path: '/v1/catalog/variants/{id}/input-validation', params: [id], body: { value: '' } },
    { path: '/v1/digital/variants/{id}/input-validation', params: [id], body: { value: '' } },
    { path: '/v1/games/{id}/packages/{variantId}/input-validation', params: [id, id], body: { value: '' } },
    { path: '/v1/social/variants/{variantId}/input-validation', params: [id], body: { quantity: '10', values: { value: '' } } },
  ];
  for (const [index, { path, params, body }] of paths.entries()) {
    const operation = document.paths[path]?.post;
    expect(operation?.requestBody).toMatchObject({ required: true, content: { 'application/json': { schema: { type: 'object' } } } });
    if ('values' in body) {
      expect(operation?.requestBody).toMatchObject({ content: { 'application/json': { schema: { additionalProperties: false, required: ['values'] } } } });
    }
    expect(operation?.responses['201']).toMatchObject({ content: { 'application/json': { schema: {
      required: ['valid', 'errors'], properties: { errors: { type: 'object', additionalProperties: { type: 'string' } } },
    } } } });
    const response = await app.inject({ method: 'POST', url: path.replace(/\{[^}]+\}/gu, id), payload: body });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual(invalid);
    expect(validate).toHaveBeenNthCalledWith(index + 1, ...params, body);
  }
});

it('documents the session-scoped promotion quote and keeps monetary amounts exact', async () => {
  const url = '/v1/content/promotions/evaluate';
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Promotion fixture').setVersion('1').build());
  expect(document.paths[url]?.post?.requestBody).toMatchObject({ required: true, content: { 'application/json': { schema: {
    additionalProperties: false, required: ['code', 'market_id', 'currency_code', 'subtotal_minor', 'items'],
  } } } });
  expect(document.paths[url]?.post?.responses['201']).toMatchObject({ content: { 'application/json': { schema: {
    required: ['eligible', 'reason'], properties: { discount_minor: { type: 'string' }, payable_minor: { type: 'string' } },
  } } } });
  const headers = { cookie: 'session=customer' };
  const payload = { code: 'FIXTURE', market_id: id, currency_code: 'THB', subtotal_minor: '9007199254740993', items: [{ product_id: id, line_subtotal_minor: '9007199254740993' }] };
  expect((await app.inject({ method: 'POST', url, payload })).statusCode).toBe(401);
  expect((await app.inject({ method: 'POST', url, headers, payload: { ...payload, subtotal_minor: 12 } })).statusCode).toBe(400);
  expect(findPromotion).not.toHaveBeenCalled();
  const response = await app.inject({ method: 'POST', url, headers, payload });
  expect(response.statusCode).toBe(201);
  const parsed = promotionEvaluationResponseSchema.parse(response.json());
  expect(parsed).toMatchObject({
    eligible: true, promotion: { id, code: 'FIXTURE', name: 'Scoped fixture' },
    discount_minor: '123', payable_minor: '9007199254740870', stacking: false, redemption_reserved: false,
  });
  expect(redemption).not.toHaveBeenCalled();
});
it('documents guarded status updates for game, digital and social variants', () => {
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Variant fixture').setVersion('1').build());
  for (const path of ['/v1/games/packages/{variantId}', '/v1/digital/admin/{type}/variants/{id}', '/v1/social/admin/variants/{id}']) {
    const body = document.paths[path]?.patch?.requestBody;
    const schema = body && 'content' in body && body.content['application/json']?.schema;
    expect(schema).toMatchObject({
      [path.includes('/digital/') ? 'anyOf' : 'oneOf']: expect.arrayContaining([
        expect.objectContaining({ additionalProperties: false, required: ['status', 'expected_status', 'expected_product_version'] }),
      ]),
    });
  }
});
