import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuditService } from '../modules/audit/audit.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { CatalogService } from '../modules/catalog/catalog.service.js';
import { DigitalController } from '../modules/digital/digital.controller.js';
import { DigitalService } from '../modules/digital/digital.service.js';

it('documents affiliate create and patch contracts and leaves draft creation guarded', async () => {
  const id = '00000000-0000-4000-8000-000000000088';
  const date = '2026-12-27T00:00Z';
  const headers = { cookie: 'session=editor' };
  const productCreate = vi.fn().mockResolvedValue({ id });
  const programCreate = vi.fn().mockResolvedValue({ id, status: 'inactive' });
  const programUpdate = vi.fn().mockResolvedValue({ id, status: 'inactive' });
  const offerCreate = vi.fn().mockResolvedValue({ id, status: 'draft' });
  const offerUpdate = vi.fn().mockResolvedValue({ id, status: 'draft' });
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ status: 'active', version: '2026-12-27T00:00:00.000001Z' }]),
    $executeRaw: vi.fn(),
    marketplaceAffiliatePrograms: { update: programUpdate },
  };
  const prisma = {
    $transaction: (callback: (value: typeof tx) => unknown) => callback(tx),
    catalogProducts: { create: productCreate },
    marketplaceAffiliatePrograms: { findUnique: vi.fn().mockResolvedValue({ id, status: 'active' }), create: programCreate, update: programUpdate },
    marketplaceAffiliateOffers: {
      findUnique: vi.fn().mockResolvedValue({ valid_from: new Date(date), valid_until: null, relatedProgramId: { status: 'active' } }),
      create: offerCreate, update: offerUpdate,
    },
  };
  const audit = { record: vi.fn() } as unknown as AuditService;
  const catalog = new CatalogService(prisma as never, audit);
  const module = await Test.createTestingModule({
    controllers: [DigitalController],
    providers: [
      { provide: CatalogService, useValue: catalog },
      { provide: DigitalService, useValue: new DigitalService(prisma as never, catalog, audit) },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) => userId === 'editor' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
    const liveSpec = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Affiliate fixture').setVersion('1').build());
    const programs = '/v1/digital/admin/affiliate-programs';
    const offers = '/v1/digital/admin/affiliate-offers';
    for (const [url, method, schema] of [
      [programs, 'post', { required: ['code', 'name', 'network'], additionalProperties: false, properties: { status: { default: 'inactive' } } }],
      [offers, 'post', { required: ['program_id', 'market_id', 'slug', 'name', 'destination_url', 'valid_from'], additionalProperties: false, properties: { slug: { maxLength: 99 }, status: { default: 'draft' } } }],
      [`${offers}/{id}`, 'patch', { minProperties: 1, additionalProperties: false, properties: { commission_rate: { type: 'string' }, valid_until: { type: 'string' } } }],
      [`${offers}/{id}/status`, 'patch', { required: ['status'], properties: { status: { enum: ['draft', 'active', 'inactive'] } } }],
    ] as const) {
      expect(liveSpec.paths[url]?.[method]?.requestBody).toMatchObject({ required: true, content: { 'application/json': { schema } } });
    }
    const programBody = liveSpec.paths[programs + '/{id}']?.patch?.requestBody;
    const programSchema = programBody && 'content' in programBody && programBody.content['application/json']?.schema;
    expect(programSchema).toMatchObject({ oneOf: [
      { additionalProperties: false, required: ['status', 'expected_status', 'expected_version'], properties: { status: { enum: ['inactive', 'active', 'suspended'] } } },
      { additionalProperties: false, minProperties: 1, properties: { name: { type: 'string' } } },
    ] });
    const createOfferBody = liveSpec.paths[offers]?.post?.requestBody;
    const createOfferSchema = createOfferBody && 'content' in createOfferBody && createOfferBody.content['application/json']?.schema;
    const validFrom = createOfferSchema && 'properties' in createOfferSchema && createOfferSchema.properties?.valid_from;
    expect(validFrom && 'pattern' in validFrom && validFrom.pattern).toEqual(expect.any(String));
    const timestampPattern = new RegExp(validFrom && 'pattern' in validFrom ? validFrom.pattern! : '');
    expect(timestampPattern.test(date)).toBe(true);
    expect(timestampPattern.test('2026-02-29T00:00Z')).toBe(false);
    expect(timestampPattern.test('2026-12-27T00:00:00+07:00')).toBe(false);
    const program = { code: 'FIXTURE', name: 'Fixture program', network: 'Fixture network' };
    const offer = { program_id: id, market_id: id, slug: 'fixture-offer', name: 'Fixture offer', destination_url: 'https://fixture.invalid/offer', valid_from: date };
    expect((await app.inject({ method: 'POST', url: programs, payload: program })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: offers, headers: { cookie: 'session=reader' }, payload: offer })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: offers, headers, payload: { ...offer, slug: 'a'.repeat(100) } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PATCH', url: `${offers}/${id}`, headers, payload: { valid_until: null } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PATCH', url: `${programs}/${id}`, headers, payload: {} })).statusCode).toBe(400);
    for (const write of [productCreate, programCreate, programUpdate, offerCreate, offerUpdate]) expect(write).not.toHaveBeenCalled();
    expect((await app.inject({ method: 'POST', url: programs, headers, payload: program })).statusCode).toBe(201);
    expect(programCreate).toHaveBeenCalledWith(expect.objectContaining({ data: { ...program, status: 'inactive' } }));
    expect((await app.inject({ method: 'PATCH', url: `${programs}/${id}`, headers, payload: { name: 'Revised' } })).statusCode).toBe(200);
    expect(programUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: { name: 'Revised' } }));
    expect((await app.inject({ method: 'PATCH', url: programs + '/' + id, headers, payload: { status: 'inactive' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: offers, headers, payload: offer })).statusCode).toBe(201);
    expect(productCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'draft' }) }));
    expect(offerCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: 'draft' }) }));
    expect((await app.inject({ method: 'PATCH', url: `${offers}/${id}`, headers, payload: { commission_rate: '0.025' } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PATCH', url: `${offers}/${id}/status`, headers, payload: { status: 'inactive', extra: 'ignored' } })).statusCode).toBe(200);
    expect(offerUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ data: { status: 'inactive' } }));
  } finally {
    await app.close();
  }
});
