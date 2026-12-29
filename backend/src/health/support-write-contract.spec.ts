import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { AuthorizationService } from '../modules/access-control/authorization.service.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { FinanceController } from '../modules/finance/finance.controller.js';
import { FinanceService } from '../modules/finance/finance.service.js';
import { LedgerService } from '../modules/finance/ledger.service.js';
import { WalletOperationsService } from '../modules/finance/wallet-operations.service.js';
import { NotificationController } from '../modules/notification/notification.controller.js';
import { NotificationService } from '../modules/notification/notification.service.js';
import { SupportController } from '../modules/support/support.controller.js';
import { SupportService } from '../modules/support/support.service.js';

const id = '00000000-0000-4000-8000-000000000061';
const customer = { cookie: 'session=customer' };
const reviewer = { cookie: 'session=reviewer' };
const setPreference = vi.fn().mockResolvedValue({ ok: true });
const createTicket = vi.fn().mockResolvedValue({ ok: true });
const createReview = vi.fn().mockResolvedValue({ ok: true });
const reportReview = vi.fn().mockResolvedValue({ ok: true });
const requestRefund = vi.fn().mockResolvedValue({ ok: true });
const requestWalletOrderRefund = vi.fn().mockResolvedValue({ ok: true });
const reportTransaction = {
  $queryRaw: vi.fn(),
  supportReviewReports: {
    findUnique: vi.fn().mockResolvedValue({ id, status: 'pending' }),
    update: vi.fn().mockResolvedValue({ ok: true }),
  },
  auditEvents: { create: vi.fn() },
};
const reportService = new SupportService({ $transaction: (action: (tx: typeof reportTransaction) => unknown) => action(reportTransaction) } as never, {} as never);
let app: NestFastifyApplication;

beforeAll(async () => {
  const fixture = await Test.createTestingModule({
    controllers: [NotificationController, SupportController, FinanceController],
    providers: [
      { provide: NotificationService, useValue: { setPreference } },
      { provide: SupportService, useValue: { createTicket, createReview, reportReview, resolveReviewReport: reportService.resolveReviewReport.bind(reportService) } },
      { provide: FinanceService, useValue: { requestRefund } },
      { provide: LedgerService, useValue: {} },
      { provide: WalletOperationsService, useValue: { requestWalletOrderRefund } },
      { provide: AuthService, useValue: { authenticate: (actor: string) => ({ id: actor }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (actor: string, permission: string) => actor === 'reviewer' && permission === 'support.reviews.manage' } },
    ],
  }).compile();
  app = fixture.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  await app.init();
});

afterAll(async () => { await app?.close(); });

function generatedSchema(path: string, method: 'post' | 'patch') {
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Support and finance contract fixture').setVersion('1').build());
  const requestBody = document.paths[path]?.[method]?.requestBody;
  expect(requestBody).toMatchObject({ required: true, content: { 'application/json': { schema: expect.any(Object) } } });
  if (!requestBody || !('content' in requestBody)) throw new Error(`No request body on ${method} ${path}`);
  return requestBody.content['application/json']?.schema;
}

it('documents and validates notification preferences', async () => {
  const url = '/v1/notifications/preferences';
  expect(generatedSchema(url, 'patch')).toMatchObject({
    type: 'object', additionalProperties: false, required: ['channel', 'notificationType', 'enabled'],
    properties: { channel: { type: 'string', enum: ['in_app'] }, notificationType: { type: 'string', minLength: 1, maxLength: 80 }, enabled: { type: 'boolean' } },
  });
  const payload = { channel: 'in_app', notificationType: '  order.status  ', enabled: false };
  expect((await app.inject({ method: 'PATCH', url, payload })).statusCode).toBe(401);
  for (const invalid of [{ ...payload, enabled: 'false' }, { ...payload, channel: 'email' }, { ...payload, notificationType: ' ' }]) {
    expect((await app.inject({ method: 'PATCH', url, headers: customer, payload: invalid })).statusCode).toBe(400);
  }
  expect((await app.inject({ method: 'PATCH', url, headers: customer, payload })).statusCode).toBe(200);
  expect(setPreference).toHaveBeenCalledExactlyOnceWith('customer', 'in_app', 'order.status', false);
});

it('documents ticket content and optional owned references', async () => {
  const url = '/v1/support/tickets';
  expect(generatedSchema(url, 'post')).toMatchObject({
    type: 'object', additionalProperties: false, required: ['subject', 'body'],
    properties: { subject: { minLength: 3, maxLength: 180 }, body: { minLength: 3, maxLength: 8000 }, categoryId: { format: 'uuid' }, orderId: { format: 'uuid' } },
  });
  const payload = { subject: '  Ticket fixture  ', body: '  Fixture details  ' };
  for (const invalid of [{ body: payload.body }, { ...payload, orderId: null }, { ...payload, categoryId: 'fixture' }, { ...payload, extra: true }]) {
    expect((await app.inject({ method: 'POST', url, headers: customer, payload: invalid })).statusCode).toBe(400);
  }
  expect((await app.inject({ method: 'POST', url, headers: customer, payload })).statusCode).toBe(201);
  expect(createTicket).toHaveBeenCalledExactlyOnceWith('customer', { subject: 'Ticket fixture', body: 'Fixture details' });
});

it('documents review rating and default image references', async () => {
  const url = '/v1/support/reviews';
  expect(generatedSchema(url, 'post')).toMatchObject({
    type: 'object', additionalProperties: false, required: ['orderItemId', 'rating'],
    properties: {
      orderItemId: { type: 'string', format: 'uuid' }, rating: { type: 'integer', minimum: 1, maximum: 5 },
      body: { type: 'string', maxLength: 4000 }, imageAssetIds: { type: 'array', maxItems: 5, default: [], items: { type: 'string', format: 'uuid' } },
    },
  });
  const payload = { orderItemId: id, rating: 5 };
  for (const invalid of [{ ...payload, rating: 4.5 }, { ...payload, rating: 6 }, { ...payload, body: null }, { ...payload, imageAssetIds: Array(6).fill(id) }]) {
    expect((await app.inject({ method: 'POST', url, headers: customer, payload: invalid })).statusCode).toBe(400);
  }
  expect((await app.inject({ method: 'POST', url, headers: customer, payload })).statusCode).toBe(201);
  expect(createReview).toHaveBeenCalledExactlyOnceWith('customer', { ...payload, imageAssetIds: [] });
});

it('documents review report reasons and optional details', async () => {
  expect(generatedSchema('/v1/support/reviews/{id}/report', 'post')).toMatchObject({
    type: 'object', additionalProperties: false, required: ['reasonCode'],
    properties: { reasonCode: { type: 'string', enum: ['spam', 'harassment', 'misleading', 'privacy', 'other'] }, details: { type: 'string', maxLength: 1000 } },
  });
  const url = `/v1/support/reviews/${id}/report`;
  for (const invalid of [{ reasonCode: 'fixture' }, { reasonCode: 'spam', details: 'a'.repeat(1001) }]) {
    expect((await app.inject({ method: 'POST', url, headers: customer, payload: invalid })).statusCode).toBe(400);
  }
  expect((await app.inject({ method: 'POST', url, headers: customer, payload: { reasonCode: 'spam' } })).statusCode).toBe(201);
  expect(reportReview).toHaveBeenCalledExactlyOnceWith('customer', id, 'spam', undefined);
});

it('documents the conditional resolution note and verifies the service rejects an incomplete terminal decision', async () => {
  expect(generatedSchema('/v1/support/admin/review-reports/{id}', 'patch')).toMatchObject({ oneOf: [
    { additionalProperties: false, required: ['status', 'moderationReason'], properties: { status: { enum: ['reviewing'] }, moderationReason: { minLength: 3, maxLength: 500 } } },
    { additionalProperties: false, required: ['status', 'moderationReason', 'resolution'], properties: { status: { enum: ['resolved', 'rejected'] }, resolution: { minLength: 3, maxLength: 1000 } } },
  ] });
  const url = `/v1/support/admin/review-reports/${id}`;
  const payload = { status: 'resolved', moderationReason: 'Fixture review' };
  expect((await app.inject({ method: 'PATCH', url, headers: customer, payload })).statusCode).toBe(403);
  expect((await app.inject({ method: 'PATCH', url, headers: reviewer, payload })).statusCode).toBe(409);
  expect(reportTransaction.supportReviewReports.update).not.toHaveBeenCalled();
  expect((await app.inject({ method: 'PATCH', url, headers: reviewer, payload: { ...payload, status: 'reviewing' } })).statusCode).toBe(200);
  expect((await app.inject({ method: 'PATCH', url, headers: reviewer, payload: { ...payload, resolution: 'Fixture resolution' } })).statusCode).toBe(200);
  expect(reportTransaction.supportReviewReports.update).toHaveBeenCalledTimes(2);
});

it('documents and enforces the refund source XOR and exact minor-unit strings', async () => {
  const url = '/v1/finance/refunds';
  const common = {
    amountMinor: { type: 'string', pattern: '^[1-9]\\d{0,18}$' },
    reason: { type: 'string', minLength: 3, maxLength: 500 },
    idempotencyKey: { type: 'string', pattern: '^[A-Za-z0-9_-]{16,128}$' },
  };
  expect(generatedSchema(url, 'post')).toMatchObject({ oneOf: [
    { additionalProperties: false, required: ['paymentTransactionId', 'amountMinor', 'reason', 'idempotencyKey'], properties: { ...common, paymentTransactionId: { format: 'uuid' } } },
    { additionalProperties: false, required: ['orderId', 'amountMinor', 'reason', 'idempotencyKey'], properties: { ...common, orderId: { format: 'uuid' } } },
  ] });
  const refund = { amountMinor: '9007199254740993', reason: 'Fixture refund', idempotencyKey: 'refund_fixture_request' };
  expect((await app.inject({ method: 'POST', url, payload: { ...refund, orderId: id } })).statusCode).toBe(401);
  for (const invalid of [refund, { ...refund, orderId: id, paymentTransactionId: id }, { ...refund, orderId: id, amountMinor: 50 }, { ...refund, paymentTransactionId: id, amountMinor: '0' }]) {
    expect((await app.inject({ method: 'POST', url, headers: customer, payload: invalid })).statusCode).toBe(400);
  }
  expect((await app.inject({ method: 'POST', url, headers: customer, payload: { ...refund, paymentTransactionId: id } })).statusCode).toBe(201);
  expect((await app.inject({ method: 'POST', url, headers: customer, payload: { ...refund, orderId: id } })).statusCode).toBe(201);
  expect(requestRefund).toHaveBeenCalledExactlyOnceWith('customer', { ...refund, paymentTransactionId: id });
  expect(requestWalletOrderRefund).toHaveBeenCalledExactlyOnceWith('customer', { ...refund, orderId: id });
});
