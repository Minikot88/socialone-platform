import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule, type SchemaObject } from '@nestjs/swagger';
import { apiErrorSchema } from '@socialone/contracts';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { attachRequestContext } from '../common/request-context.js';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

describe('API foundation health endpoint', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DATABASE_URL', 'postgresql://masteradmin:test-only@127.0.0.1:5432/socialone_db');
    vi.stubEnv('DATABASE_SSL_MODE', 'disable');
    vi.stubEnv('MFA_ENCRYPTION_KEY', 'A'.repeat(43));
    for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM']) {
      vi.stubEnv(key, '');
    }
    vi.stubEnv('SMTP_SECURE', 'false');
    vi.stubEnv('REXZY_PROXY_ENABLED', 'true');
    vi.stubEnv('REXZY_PROXY_URL', 'socks5h://127.0.0.1:1080');
    const { AppModule } = await import('../app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ isHealthy: async () => true })
      .compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.getHttpAdapter().getInstance().addHook('onRequest', attachRequestContext);
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(async () => { await app?.close(); vi.unstubAllEnvs(); });
  it('serves a valid health response without a database connection', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toMatchObject({ status: 'ok', service: 'socialone-api' });
    expect(Date.parse(body.timestamp)).not.toBeNaN();
  });

  it('serves database health through the shared Prisma provider', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/health/database' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', service: 'socialone-api' });
  });

  it('validates login input before reaching the authentication service', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'POST', url: '/v1/auth/login', payload: { email: 'not-an-email', password: '' } });
    expect(response.statusCode).toBe(400);
  });

  it('bounds master-data pagination at the API boundary', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/master-data/countries?page=0&pageSize=500' });
    expect(response.statusCode).toBe(400);
  });

  it('does not enable registration email delivery without SMTP configuration', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'POST', url: '/v1/auth/register', payload: { username: 'new-user', email: 'user@example.test', password: 'long-enough-password', displayName: 'New User' } });
    expect(response.statusCode).toBe(503);
  });

  it('denies admin access without an authenticated session', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/admin/users' });
    expect(response.statusCode).toBe(401);
  });

  it('denies Game Top-up administration without an authenticated session', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/games/admin' });
    expect(response.statusCode).toBe(401);
  });

  it('documents the checkout and role permission operations used by the storefront', () => {
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('SocialOne fixture').setVersion('1').build());
    expect(document.paths['/v1/commerce/checkout']?.post).toBeDefined();
    expect(document.paths['/v1/commerce/checkout/preview']?.get).toBeDefined();
    expect(document.paths['/v1/admin/roles/{roleId}/permissions']).toMatchObject({
      get: expect.any(Object), post: expect.any(Object),
    });
    expect(document.paths['/v1/admin/roles/{roleId}/permissions/{permissionId}']?.delete).toBeDefined();
  });

  it('publishes concrete request schemas for the Phase 09 typed actions', () => {
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('SocialOne fixture').setVersion('1').build());
    const routes = [
      ['patch', '/v1/notifications/preferences', 'notificationType'],
      ['post', '/v1/support/tickets', 'subject'],
      ['post', '/v1/support/reviews', 'rating'],
      ['post', '/v1/support/reviews/{id}/report', 'reasonCode'],
      ['patch', '/v1/support/admin/review-reports/{id}', 'moderationReason'],
      ['post', '/v1/finance/refunds', 'amountMinor'],
      ['post', '/v1/content/admin/activities', 'body'],
      ['patch', '/v1/content/admin/activities/{id}', 'expected_updated_at'],
      ['post', '/v1/content/admin/promotions', 'discount_value'],
      ['patch', '/v1/content/admin/promotions/{id}', 'discount_value'],
      ['post', '/v1/social/admin/services', 'min_quantity'],
      ['patch', '/v1/social/admin/services/{id}', 'min_quantity'],
      ['post', '/v1/social/admin/services/{id}/variants', 'input_fields'],
      ['patch', '/v1/social/admin/variants/{id}', 'input_fields'],
      ['post', '/v1/social/admin/variants/{id}/prices', 'retail_minor'],
      ['post', '/v1/social/admin/variants/{id}/provider-mappings', 'provider_variant_id'],
      ['patch', '/v1/social/admin/provider-mappings/{id}/status', 'active'],
      ['patch', '/v1/marketplace/admin/listings/{id}/moderation', 'status'],
      ['post', '/v1/marketplace/listings', 'asking_price_minor'],
      ['patch', '/v1/marketplace/listings/{id}', 'asking_price_minor'],
      ['post', '/v1/marketplace/listings/{id}/reports', 'reason_code'],
      ['post', '/v1/marketplace/listings/{id}/contacts', 'channel'],
      ['post', '/v1/marketplace/listings/{id}/images', 'asset_id'],
      ['post', '/v1/marketplace/admin/gear', 'specifications'],
      ['patch', '/v1/marketplace/admin/gear/{id}', 'specifications'],
      ['post', '/v1/marketplace/admin/gear/{id}/offers', 'destination_url'],
      ['post', '/v1/digital/admin/affiliate-programs', 'network'],
      ['patch', '/v1/digital/admin/affiliate-programs/{id}', 'network'],
      ['post', '/v1/digital/admin/affiliate-offers', 'market_id'],
      ['patch', '/v1/digital/admin/affiliate-offers/{id}', 'commission_rate'],
      ['patch', '/v1/digital/admin/affiliate-offers/{id}/status', 'status'],
      ['post', '/v1/digital/admin/variants/{id}/stock/import', 'codes'],
      ['post', '/v1/games/packages/{variantId}/provider-mappings', 'provider_variant_id'],
      ['patch', '/v1/games/provider-mappings/{mappingId}/status', 'active'],
    ] as const;
    function hasTypedField(schema: SchemaObject, property: string): boolean {
      const field = schema.properties?.[property];
      return Boolean(field && 'type' in field && field.type) ||
        [...(schema.oneOf ?? []), ...(schema.anyOf ?? []), ...(schema.allOf ?? [])].some(branch => hasTypedField(branch, property));
    }
    for (const [method, path, property] of routes) {
      const body = document.paths[path]?.[method]?.requestBody;
      const label = `${method.toUpperCase()} ${path}`;
      expect.soft(body, label).toMatchObject({ required: true });
      const schema = body && 'content' in body && body.content['application/json']?.schema;
      expect.soft(schema && !('$ref' in schema) && hasTypedField(schema, property), `${label} field ${property}`).toBe(true);
    }
  });

  it.each([
    '/v1/games?pageSize=99999',
    '/v1/digital/memberships?sort=fixture-invalid-sort',
    '/v1/catalog/variants/fixture-invalid-uuid/availability',
  ])('returns the public client error contract for invalid input at %s', async url => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url });
    expect(response.statusCode, response.body).toBe(400);
    expect(apiErrorSchema.parse(response.json())).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Request validation failed' },
      requestId: response.headers['x-request-id'],
      correlationId: response.headers['x-correlation-id'],
    });
    expect(response.body).not.toContain('fixture-invalid');
  });
});
