import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { MarketplaceController } from '../modules/marketplace/marketplace.controller.js';
import { MarketplaceService } from '../modules/marketplace/marketplace.service.js';

it('projects linked gear metadata and exact detail prices only to catalog managers', async () => {
  const item = { id: 'fixture-gear', slug: 'fixture-gear', name: 'Fixture gear', status: 'draft',
    updated_at: new Date('2026-12-24T10:00:00.000Z'), fromMarketplaceGearDetailsProductId: { manufacturer_brand_id: null, warranty_months: 12 } };
  const count = vi.fn().mockResolvedValue(2);
  const findMany = vi.fn().mockResolvedValue([
    { ...item, fromCatalogProductCategoriesProductId: [{ relatedCategoryId: { name: 'Audio' } }, { relatedCategoryId: { name: 'Peripherals' } }],
      fromMarketplaceAffiliateOffersProductId: [
        { program_id: 'fixture-program-1', relatedProgramId: { name: 'Merchant A' } },
        { program_id: 'fixture-program-2', relatedProgramId: { name: 'Merchant B' } },
      ] },
    { ...item, id: 'fixture-empty', fromCatalogProductCategoriesProductId: [], fromMarketplaceAffiliateOffersProductId: [] },
  ]);
  const detailId = '00000000-0000-4000-8000-000000000084';
  const exactMinor = 9007199254740993n;
  const price = { id: 'fixture-price', currency_code: 'THB', retail_minor: exactMinor, source: 'manual' };
  const pricedVariant = { id: 'fixture-priced', fromCatalogPricesVariantId: [price] };
  const unpricedVariant = { id: 'fixture-unpriced', fromCatalogPricesVariantId: [] };
  const findFirst = vi.fn().mockResolvedValue({ ...item, id: detailId,
    fromCatalogProductVariantsProductId: [pricedVariant, unpricedVariant],
  });
  const service = new MarketplaceService({ catalogProducts: { count, findMany, findFirst } } as never, {} as never, {} as never, { get: () => undefined } as never);
  const module = await Test.createTestingModule({
    controllers: [MarketplaceController],
    providers: [
      { provide: MarketplaceService, useValue: service },
      { provide: AuthService, useValue: { authenticate: (token: string) => ({ id: token }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (id: string, permission: string) => id === 'fixture-catalog' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    const url = '/v1/marketplace/admin/gear?status=draft&page=2&pageSize=25&q=fixture';
    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url, headers: { cookie: 'session=fixture-reader' } })).statusCode).toBe(403);
    expect(findMany).not.toHaveBeenCalled();
    expect(count).not.toHaveBeenCalled();

    const allowed = await app.inject({ method: 'GET', url, headers: { cookie: 'session=fixture-catalog' } });
    expect(allowed.statusCode).toBe(200);
    const existing = { ...item, updated_at: item.updated_at.toISOString() };
    expect(allowed.json()).toEqual({ data: [
      { ...existing, category_names: ['Audio', 'Peripherals'], affiliate_program_names: ['Merchant A', 'Merchant B'] },
      { ...existing, id: 'fixture-empty', category_names: [], affiliate_program_names: [] },
    ], page: 2, pageSize: 25, total: 2 });
    expect(findMany).toHaveBeenCalledOnce();
    const query = findMany.mock.calls[0]?.[0];
    expect(count).toHaveBeenCalledExactlyOnceWith({ where: query.where });
    expect(query).toMatchObject({
      where: { product_type: 'gear', status: 'draft', fromMarketplaceGearDetailsProductId: { isNot: null } },
      skip: 25, take: 25, orderBy: [{ updated_at: 'desc' }, { id: 'asc' }],
    });
    expect(query.select.fromCatalogProductCategoriesProductId.select).toEqual({ relatedCategoryId: { select: { name: true } } });
    expect(query.select.fromMarketplaceAffiliateOffersProductId).toMatchObject({ distinct: ['program_id'] });
    expect(query.select.fromMarketplaceAffiliateOffersProductId.select).toEqual({ program_id: true, relatedProgramId: { select: { name: true } } });

    const detailUrl = `/v1/marketplace/admin/gear/${detailId}`;
    expect((await app.inject({ method: 'GET', url: detailUrl })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: detailUrl, headers: { cookie: 'session=fixture-reader' } })).statusCode).toBe(403);
    expect(findFirst).not.toHaveBeenCalled();
    const detail = await app.inject({ method: 'GET', url: detailUrl, headers: { cookie: 'session=fixture-catalog' } });
    expect(detail.statusCode).toBe(200);
    expect(detail.json()).toMatchObject({ id: detailId, fromCatalogProductVariantsProductId: [
      { ...pricedVariant, fromCatalogPricesVariantId: [{ ...price, retail_minor: exactMinor.toString() }] },
      unpricedVariant,
    ] });
    expect(price.retail_minor).toBe(exactMinor);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: detailId, product_type: 'gear' } }));
  } finally {
    await app.close();
  }
});
