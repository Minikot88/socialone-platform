import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { MarketplaceController } from './marketplace.controller.js';
import { MarketplaceService } from './marketplace.service.js';

it('publishes the nine strict Marketplace request body contracts', async () => {
  const module = await Test.createTestingModule({
    controllers: [MarketplaceController],
    providers: [
      { provide: MarketplaceService, useValue: {} },
      { provide: AuthService, useValue: {} },
      { provide: AuthorizationService, useValue: {} },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());

  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Marketplace fixture').setVersion('1').build());
    const actions = {
      createListing: { path: '/listings', method: 'post' },
      updateListing: { path: '/listings/{id}', method: 'patch' },
      reportListing: { path: '/listings/{id}/reports', method: 'post' },
      addImage: { path: '/listings/{id}/images', method: 'post' },
      addContact: { path: '/listings/{id}/contacts', method: 'post' },
      moderateListing: { path: '/admin/listings/{id}/moderation', method: 'patch' },
      createGear: { path: '/admin/gear', method: 'post' },
      updateGear: { path: '/admin/gear/{id}', method: 'patch' },
      addGearOffer: { path: '/admin/gear/{id}/offers', method: 'post' },
    } as const;
    function schema(action: keyof typeof actions) {
      const { path, method } = actions[action];
      const body = document.paths[`/v1/marketplace${path}`]?.[method]?.requestBody;
      expect(body, action).toMatchObject({ required: true });
      if (!body || '$ref' in body) throw new Error(`Missing inline request body for ${action}`);
      return body.content['application/json']?.schema;
    }

    expect(schema('createListing')).toMatchObject({
      additionalProperties: false,
      required: ['game_id', 'title', 'description', 'asking_price_minor', 'currency_code', 'policy_accepted'],
      properties: { game_id: { format: 'uuid' }, title: { minLength: 4, maxLength: 180 }, description: { minLength: 20, maxLength: 8000 },
        asking_price_minor: { type: 'string', pattern: '^[1-9]\\d{0,14}$' }, policy_accepted: { enum: [true] }, level: { type: 'integer', minimum: 1, maximum: 100000 },
        features: { default: {}, additionalProperties: { oneOf: [{ type: 'string', maxLength: 500 }, { type: 'number' }, { type: 'boolean' }] } } },
    });
    expect(schema('updateListing')).toMatchObject({ additionalProperties: false, minProperties: 1 });
    expect(schema('updateListing')).not.toHaveProperty('required');
    expect(schema('updateListing')).not.toHaveProperty('properties.features.default');
    expect(schema('reportListing')).toMatchObject({ additionalProperties: false, required: ['reason_code'], properties: {
      reason_code: { enum: ['scam', 'prohibited', 'misleading', 'duplicate', 'unsafe_contact', 'other'] }, details: { maxLength: 2000 },
    } });
    expect(schema('addImage')).toMatchObject({ additionalProperties: false, required: ['asset_id'], properties: {
      asset_id: { format: 'uuid' }, sort_order: { type: 'integer', minimum: 0, maximum: 100, default: 0 },
    } });
    expect(schema('addContact')).toMatchObject({ oneOf: [
      { additionalProperties: false, required: ['channel', 'value'], properties: { channel: { enum: ['website', 'discord', 'telegram'] }, value: { format: 'uri', minLength: 3, maxLength: 500 } } },
      { additionalProperties: false, required: ['channel', 'value'], properties: { channel: { enum: ['email'] }, value: { pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$', minLength: 3, maxLength: 500 } } },
    ] });
    expect(schema('moderateListing')).toMatchObject({ additionalProperties: false, required: ['status'], properties: {
      status: { enum: ['draft', 'review', 'pending_review', 'published', 'unpublished', 'rejected', 'archived'] }, reason: { maxLength: 500 },
    } });
    expect(schema('createGear')).toMatchObject({ additionalProperties: false, required: ['market_id', 'slug', 'name'], properties: {
      slug: { maxLength: 115 }, status: { enum: ['draft', 'published', 'archived'], default: 'draft' }, specifications: { default: {} },
      featured: { default: false }, warranty_months: { type: 'integer', minimum: 0, maximum: 1200 },
    } });
    expect(schema('updateGear')).toMatchObject({ additionalProperties: false, properties: { slug: { maxLength: 160 } } });
    expect(schema('updateGear')).not.toHaveProperty('required');
    expect(schema('updateGear')).not.toHaveProperty('minProperties');
    expect(schema('updateGear')).not.toHaveProperty('properties.status.default');
    expect(schema('updateGear')).not.toHaveProperty('properties.specifications.default');
    expect(schema('updateGear')).not.toHaveProperty('properties.featured.default');
    expect(schema('addGearOffer')).toMatchObject({ additionalProperties: false, required: ['program_id', 'destination_url', 'valid_from'], properties: {
      destination_url: { format: 'uri', maxLength: 2048 }, valid_from: { type: 'string', pattern: expect.any(String) },
      valid_until: { type: 'string', pattern: expect.any(String) }, commission_rate: { type: 'string', pattern: '^(0(\\.\\d{1,5})?|1(\\.0{1,5})?)$' },
      status: { enum: ['draft', 'active', 'inactive'], default: 'draft' },
    } });
  } finally {
    await app.close();
  }
});
