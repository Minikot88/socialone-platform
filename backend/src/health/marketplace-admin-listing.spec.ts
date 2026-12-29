import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { installRequestSecurityHooks } from '../common/security-hooks.js';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { MarketplaceController } from '../modules/marketplace/marketplace.controller.js';
import { MarketplaceService } from '../modules/marketplace/marketplace.service.js';

it('guards listing moderation and report decisions and checks stale snapshots before writing', async () => {
  const id = '10000000-0000-4000-8000-000000000083';
  const reportTime = new Date('2026-12-27T06:00:00.000Z');
  const listing = { id, title: 'Fixture listing', status: 'published', row_version: 7, published_at: new Date() };
  const findUnique = vi.fn().mockResolvedValue(listing);
  const update = vi.fn().mockResolvedValue({ id, status: 'draft', published_at: null });
  const countReports = vi.fn().mockResolvedValue(1);
  const findReports = vi.fn().mockResolvedValue([{ id, listing_id: id, reason_code: 'unsafe_contact', status: 'actioned' }]);
  const reportStatus = { id, status: 'open', updated_at: reportTime };
  const findReportStatus = vi.fn().mockResolvedValue(reportStatus);
  const findReportForDecision = vi.fn().mockResolvedValue({ ...reportStatus, resolved_at: null });
  const updateReport = vi.fn().mockResolvedValue({ id, status: 'actioned', resolved_at: reportTime });
  const record = vi.fn();
  const tx = { marketplaceListings: { update }, marketplaceListingReports: { findUnique: findReportForDecision, update: updateReport } };
  const prisma = {
    marketplaceListings: { findUnique },
    marketplaceListingReports: { count: countReports, findMany: findReports, findUnique: findReportStatus },
    $transaction: (operation: ((fixture: typeof tx) => unknown) | Promise<unknown>[]) => Array.isArray(operation) ? Promise.all(operation) : operation(tx),
  };
  const service = new MarketplaceService(prisma as never, {} as never, { record } as never, { get: () => undefined } as never);
  const module = await Test.createTestingModule({
    controllers: [MarketplaceController],
    providers: [
      { provide: MarketplaceService, useValue: service },
      { provide: AuthService, useValue: { authenticate: (token: string) => ({ id: token }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (actor: string, permission: string) => actor === 'fixture-moderator' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalFilters(new ApiExceptionFilter());
    installRequestSecurityHooks(app.getHttpAdapter().getInstance(), 'http://127.0.0.1:3000', 1000, 60_000);
    await app.init();
    const document = SwaggerModule.createDocument(app, { info: { title: 'Moderation fixture', version: '1' }, openapi: '3.0.0' });
    expect(document.paths['/v1/marketplace/admin/listings']?.get?.parameters).toContainEqual(expect.objectContaining({
      name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['draft', 'review', 'published', 'rejected', 'archived'] },
    }));
    expect(document.paths['/v1/marketplace/admin/listing-reports']?.get?.parameters).toContainEqual(expect.objectContaining({
      name: 'status', in: 'query', required: false, schema: { type: 'string', enum: ['open', 'reviewing', 'resolved', 'actioned', 'dismissed'] },
    }));
    const url = `/v1/marketplace/admin/listings/${id}`;
    const moderator = { cookie: 'session=fixture-moderator; csrf_token=fixture-csrf', 'x-csrf-token': 'fixture-csrf' };
    const member = { ...moderator, cookie: 'session=fixture-member; csrf_token=fixture-csrf' };
    const read = { method: 'GET' as const, url };
    const write = { method: 'PATCH' as const, url: `${url}/moderation`, payload: { status: 'unpublished', row_version: 7 } };
    const reportsRead = { method: 'GET' as const, url: '/v1/marketplace/admin/listing-reports?page=2&status=resolved' };
    expect((await app.inject(reportsRead)).statusCode).toBe(401);
    expect((await app.inject({ ...reportsRead, headers: member })).statusCode).toBe(403);
    expect((await app.inject({ ...reportsRead, url: reportsRead.url.replace('resolved', 'draft'), headers: moderator })).statusCode).toBe(400);
    expect(findReports).not.toHaveBeenCalled();
    const reports = await app.inject({ ...reportsRead, headers: moderator });
    expect(reports.statusCode).toBe(200);
    expect(reports.json()).toMatchObject({ page: 2, total: 1, data: [{ reason_code: 'unsafe_contact' }] });
    expect(countReports).toHaveBeenCalledExactlyOnceWith({ where: { status: 'actioned' } });
    expect(findReports).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where: { status: 'actioned' }, orderBy: [{ created_at: 'desc' }, { id: 'asc' }], skip: 25,
    }));
    expect((await app.inject(read)).statusCode).toBe(401);
    expect((await app.inject({ ...read, headers: member })).statusCode).toBe(403);
    expect((await app.inject(write)).statusCode).toBe(401);
    expect((await app.inject({ ...write, headers: member })).statusCode).toBe(403);
    expect((await app.inject({ ...write, headers: { cookie: moderator.cookie } })).statusCode).toBe(403);
    expect(findUnique).not.toHaveBeenCalled();

    expect((await app.inject({ ...read, headers: moderator })).json()).toMatchObject({ id, row_version: 7 });
    expect((await app.inject({
      ...write, headers: moderator, payload: { ...write.payload, row_version: 6 },
    })).statusCode).toBe(409);
    expect(update).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
    expect((await app.inject({ ...write, headers: moderator })).json()).toEqual({ id, status: 'draft', published_at: null });
    expect(update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where: { id, row_version: 7 }, data: { status: 'draft', published_at: null, row_version: { increment: 1 } },
    }));
    expect(record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      action: 'marketplace.listing.moderate', actorUserId: 'fixture-moderator', entityId: id,
    }), tx);

    const reportPath = `/v1/marketplace/admin/listing-reports/${id}`;
    expect((await app.inject({ method: 'GET', url: reportPath, headers: member })).statusCode).toBe(403);
    expect(findReportStatus).not.toHaveBeenCalled();
    const current = await app.inject({ method: 'GET', url: reportPath, headers: moderator });
    expect(current.statusCode).toBe(200);
    expect(current.headers['cache-control']).toBe('private, no-store');
    expect(current.json()).toEqual({ id, status: 'open', updated_at: reportTime.toISOString() });
    expect(findReportStatus).toHaveBeenCalledExactlyOnceWith({ where: { id }, select: { id: true, status: true, updated_at: true } });
    const decision = {
      method: 'PATCH' as const, url: reportPath,
      payload: { status: 'resolved', expected_status: 'open', expected_updated_at: reportTime.toISOString() },
    };
    expect((await app.inject({ ...decision, headers: { cookie: moderator.cookie } })).statusCode).toBe(403);
    expect((await app.inject({ ...decision, headers: member })).statusCode).toBe(403);
    expect(findReportForDecision).not.toHaveBeenCalled();
    const stale = { ...decision.payload, expected_updated_at: new Date(0).toISOString() };
    expect((await app.inject({ ...decision, payload: stale, headers: moderator })).statusCode).toBe(409);
    expect(updateReport).not.toHaveBeenCalled();
    const saved = await app.inject({ ...decision, headers: moderator });
    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toMatchObject({ id, status: 'actioned' });
    expect(updateReport).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenLastCalledWith(expect.objectContaining({
      action: 'marketplace.listing_report.resolve', actorUserId: 'fixture-moderator', entityId: id,
      changes: [{ fieldName: 'status', before: 'open', after: 'actioned', redactionClass: 'public' }],
    }), tx);
  } finally {
    await app.close();
  }
});
