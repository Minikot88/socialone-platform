import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { AuditService } from '../audit/audit.service.js';

it('scopes public catalog reads and serializes an authorized price update with history', async () => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('DATABASE_URL', 'postgresql://socialone_app:fixture@127.0.0.1:5432/socialone_db');
  vi.stubEnv('DATABASE_SSL_MODE', 'disable');
  vi.stubEnv('MFA_ENCRYPTION_KEY', 'A'.repeat(43));
  vi.stubEnv('LOG_LEVEL', 'silent');
  vi.stubEnv('CATALOG_PRICE_POLICY_APPROVED', 'true');
  const variantId = '00000000-0000-4000-8000-000000000004';
  const from = '2026-12-28T12:00:00.000Z';
  const publicProducts = vi.fn().mockResolvedValue([]);
  const dynamicFields = [{ field_key: 'target_url', label: 'Link', value_type: 'text', required: true }];
  const publicInput = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({
    schema_key: 'published-schema', version: 1, fromCatalogInputSchemaFieldsInputSchemaId: dynamicFields,
  });
  const stock = vi.fn().mockResolvedValue(null);
  const record = vi.fn().mockResolvedValue(undefined);
  const appendHistory = vi.fn().mockResolvedValue(undefined);
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ product_id: '00000000-0000-4000-8000-000000000006' }]),
    catalogProducts: { update: vi.fn().mockResolvedValue({}), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    catalogProductVariants: { findUnique: vi.fn().mockResolvedValue({
      relatedProductId: { id: variantId, market_id: variantId, relatedMarketId: { currency_code: 'THB' }, fromCatalogProductCategoriesProductId: [] },
      fromIntegrationProviderMappingsInternalVariantId: [],
    }) },
    catalogPricingRules: { findMany: vi.fn().mockResolvedValue([{
      id: variantId, market_id: variantId, product_id: null, variant_id: null, priority: 1,
      rule_type: 'fixed_price', rate: null, fixed_minor: 800n, minimum_minor: 0n,
    }]) },
    catalogPrices: {
      findFirst: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ retail_minor: 750n }).mockResolvedValueOnce({ id: 'same-time' }),
      create: vi.fn().mockResolvedValue({ id: 'new-price', retail_minor: 800n }),
    },
    catalogPriceHistory: { create: appendHistory },
  };
  const transactions = vi.fn((operation: unknown) =>
    typeof operation === 'function' ? operation(tx) : Promise.all(operation as Promise<unknown>[]));
  const prisma = {
    catalogProducts: { findMany: publicProducts, count: vi.fn().mockResolvedValue(0) },
    catalogInputSchemas: { findFirst: publicInput },
    catalogProductVariants: { findFirst: stock },
    accessUserRoles: { findMany: vi.fn(async ({ where }: { where: { user_id: string } }) =>
      where.user_id === 'pricer' ? [{ role_id: 'pricing' }] : where.user_id === 'catalog-manager' ? [{ role_id: 'catalog' }] : []) },
    accessRolePermissions: { count: vi.fn().mockResolvedValue(1) },
    $transaction: transactions,
  };
  let app: NestFastifyApplication | undefined;
  try {
    const { AppModule } = await import('../../app.module.js');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue(prisma)
      .overrideProvider(AuthService).useValue({ authenticate: async (token: string) => ({ id: token }) })
      .overrideProvider(AuditService).useValue({ record })
      .compile();
    app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
    const server = app.getHttpAdapter().getInstance();
    await server.ready();

    for (const path of ['/v1/catalog/admin/development-preview', `/v1/catalog/admin/development-preview/${variantId}`]) {
      expect((await server.inject({ method: 'GET', url: path })).statusCode).toBe(401);
      expect((await server.inject({ method: 'GET', url: path, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    }
    expect(publicProducts).not.toHaveBeenCalled();
    const authorizedPreview = await server.inject({
      method: 'GET', url: '/v1/catalog/admin/development-preview', headers: { cookie: 'session=catalog-manager' },
    });
    expect(authorizedPreview.statusCode).toBe(200);
    expect(authorizedPreview.headers['cache-control']).toBe('private, no-store');
    expect(authorizedPreview.json()).toEqual({ data: [], page: 1, pageSize: 12, total: 0 });

    const catalog = await server.inject({ method: 'GET', url: '/v1/catalog/products?productType=social_service' });
    expect(catalog.statusCode).toBe(200);
    expect(catalog.json()).toMatchObject({ data: [], total: 0 });
    const requiredProduct = expect.objectContaining({
      status: 'published', published_at: { not: null }, relatedMarketId: { active: true },
      AND: [expect.any(Object), { OR: [
        { product_type: { not: 'social_service' } },
        { fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } },
      ] }],
    });
    expect(publicProducts).toHaveBeenCalledWith(expect.objectContaining({ where: requiredProduct, select: expect.objectContaining({
      fromCatalogProductImagesProductId: expect.objectContaining({ where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: 'image/webp' } } }),
    }) }));
    expect((await server.inject({ method: 'GET', url: `/v1/catalog/variants/${variantId}/input-requirements` })).statusCode).toBe(404);
    expect(publicInput).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ relatedVariantId: { status: 'active', relatedProductId: requiredProduct } }) }));
    const fieldResponse = await server.inject({ method: 'GET', url: '/v1/catalog/variants/00000000-0000-4000-8000-000000000005/input-requirements' });
    expect(fieldResponse.statusCode).toBe(200);
    expect(fieldResponse.json()).toMatchObject({ fields: dynamicFields, fromCatalogInputSchemaFieldsInputSchemaId: dynamicFields });
    expect((await server.inject({ method: 'GET', url: `/v1/catalog/variants/${variantId}/availability` })).statusCode).toBe(404);
    expect(stock).toHaveBeenCalledWith(expect.objectContaining({ where: { id: variantId, relatedProductId: requiredProduct } }));

    const price = `/v1/catalog/variants/${variantId}/prices`;
    const payload = { currency_code: 'THB', retail_minor: 800, effective_from: from };
    expect((await server.inject({ method: 'POST', url: price, payload })).statusCode).toBe(401);
    expect((await server.inject({ method: 'POST', url: price, payload, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    expect(tx.$queryRaw).not.toHaveBeenCalled();
    const changed = await server.inject({ method: 'POST', url: price, payload, headers: { cookie: 'session=pricer' } });
    expect(changed.statusCode).toBe(201);
    expect(changed.json()).toMatchObject({ id: 'new-price', retail_minor: '800' });
    expect((await server.inject({ method: 'POST', url: price, payload, headers: { cookie: 'session=pricer' } })).statusCode).toBe(409);
    expect(tx.catalogPrices.create).toHaveBeenCalledTimes(1);
    expect(appendHistory).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'pricer', old_minor: 750n, new_minor: 800n, effective_at: new Date(from) }) });
    expect(tx.catalogProducts.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: '00000000-0000-4000-8000-000000000006' }, data: { row_version: { increment: 1 } },
    });
    expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ actorUserId: 'pricer', action: 'catalog.price.set', entityId: 'new-price' }), tx);
    expect(prisma.accessRolePermissions.count).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
      OR: expect.arrayContaining([{ relatedPermissionId: { key: 'catalog.pricing.manage' } }]),
    }) }));

    const publication = { method: 'PATCH' as const, url: `/v1/catalog/admin/products/${variantId}/publication`,
      payload: { status: 'draft', row_version: 3 } };
    expect((await server.inject(publication)).statusCode).toBe(401);
    prisma.accessRolePermissions.count.mockResolvedValueOnce(0);
    expect((await server.inject({ ...publication, headers: { cookie: 'session=pricer' } })).statusCode).toBe(403);
    expect(tx.catalogProducts.updateMany).not.toHaveBeenCalled();
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'published', row_version: 4 }]);
    const authorized = { ...publication, headers: { cookie: 'session=catalog-manager' } };
    expect((await server.inject(authorized)).statusCode).toBe(409);
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'published', row_version: 3 }]);
    const withdrawn = await server.inject(authorized);
    expect(withdrawn.statusCode).toBe(200);
    expect(withdrawn.headers['cache-control']).toBe('private, no-store');
    expect(withdrawn.json()).toEqual({ product_id: variantId, status: 'draft', row_version: 4 });
    expect(prisma.accessRolePermissions.count).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
      OR: expect.arrayContaining([{ relatedPermissionId: { key: 'catalog.manage' } }]),
    }) }));
    expect(tx.catalogProducts.updateMany).toHaveBeenCalledOnce();
    const image = { method: 'PATCH' as const, url: `/v1/catalog/admin/products/${variantId}/primary-image`,
      payload: { asset_id: variantId, row_version: 3 } };
    expect((await server.inject(image)).statusCode).toBe(401);
    prisma.accessRolePermissions.count.mockResolvedValueOnce(0);
    expect((await server.inject({ ...image, headers: { cookie: 'session=pricer' } })).statusCode).toBe(403);
    tx.$queryRaw.mockResolvedValueOnce([{ status: 'draft', row_version: 4 }]);
    expect((await server.inject({ ...image, headers: { cookie: 'session=catalog-manager' } })).statusCode).toBe(409);
  } finally {
    await app?.close();
    vi.unstubAllEnvs();
  }
});
