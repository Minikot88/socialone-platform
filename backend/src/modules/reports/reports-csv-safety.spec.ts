import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
describe('spreadsheet export cell safety', () => {
  const service = new ReportsService({} as never);
  const cell = (service as unknown as { csvCell(value: unknown): string }).csvCell.bind(service);
  it.each(['=1+1', '+SUM(A1)', '-1+2', '@SUM(A1)', '  =1+1', '\tplain', '\r=1', '\n=1', '＝1+1'])(
    'escapes formula or control prefix %j', value => {
      expect(cell(value)).toBe('"' + "'" + value.replaceAll('"', '""') + '"');
    },
  );
  it('preserves ordinary text, numeric negatives, and CSV quoting', () => {
    expect(cell('-123.50')).toBe('"-123.50"');
    expect(cell('safe, "value"')).toBe('"safe, ""value"""');
    expect(cell(null)).toBe('""');
  });
});

it('documents, authorizes and returns an audited CSV attachment through the real report route', async () => {
  const findMany = vi.fn().mockResolvedValue([{ id: 'fixture-row', order_number: '=formula', total_minor: 100n, subtotal_minor: 100n, discount_minor: 0n }]);
  const audit = vi.fn();
  const service = new ReportsService({
    commerceOrders: { findMany, count: vi.fn().mockResolvedValue(1) },
    auditExportEvents: { create: audit },
  } as never);
  const hasPermission = (actor: string, permission: string) => actor === 'exporter' && ['reports.read', 'reports.export'].includes(permission);
  const module = await Test.createTestingModule({
    controllers: [ReportsController],
    providers: [
      { provide: AuthService, useValue: { authenticate: (id: string) => ({ id }) } },
      { provide: AuthorizationService, useValue: { hasPermission } },
      { provide: ReportsService, useValue: service },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const route = '/v1/reports/admin';
    const dates = new URLSearchParams({ from: '2026-12-01T00:00:00Z', to: '2026-12-02T00:00:00Z' });
    const url = `${route}/orders/export.csv?${dates}`;
    const requester = { cookie: 'session=exporter' };
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Reports fixture').setVersion('1').build());
    const csv = document.paths[`${route}/{scope}/export.csv`]?.get;
    expect(csv?.responses['200']).toMatchObject({ content: { 'text/csv': { schema: { type: 'string' } } } });
    for (const operation of [csv, document.paths[`${route}/{scope}`]?.get]) {
      expect(operation?.parameters).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'scope', in: 'path', required: true }),
        expect.objectContaining({ name: 'from', in: 'query', required: true, schema: { type: 'string', format: 'date-time' } }),
        expect.objectContaining({ name: 'to', in: 'query', required: true }),
        expect.objectContaining({ name: 'pageSize', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 500, default: 25 } }),
      ]));
    }
    expect((await app.inject({ url })).statusCode).toBe(401);
    expect((await app.inject({ url, headers: { cookie: 'session=reader' } })).statusCode).toBe(403);
    const denied = await app.inject({ url: `${route}/payments/export.csv?${dates}`, headers: requester });
    expect(denied.statusCode).toBe(403);
    expect(denied.headers['content-type']).toContain('application/json');
    expect(denied.headers['content-disposition']).toBeUndefined();
    expect((await app.inject({ url: `${url}&pageSize=501`, headers: requester })).statusCode).toBe(400);
    expect(findMany).not.toHaveBeenCalled();
    expect(audit).not.toHaveBeenCalled();
    const downloaded = await app.inject({ url, headers: requester });
    expect(downloaded.statusCode).toBe(200);
    expect(downloaded.headers['content-type']).toContain('text/csv');
    expect(downloaded.headers['cache-control']).toBe('private, no-store');
    expect(downloaded.headers['content-disposition']).toBe('attachment; filename="report.csv"');
    expect(downloaded.body).toContain('"' + "'=formula" + '"');
    expect(audit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({ actor_user_id: 'exporter', scope: 'orders', row_count: 1n, outcome: 'completed' }) });
  } finally {
    await app.close();
  }
});
