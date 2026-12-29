import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../../common/api-exception.filter.js';
import { installRequestSecurityHooks } from '../../common/security-hooks.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { SocialController } from '../social/social.controller.js';
import { SocialService } from '../social/social.service.js';
import { ads4uDraftSourceFingerprint } from './provider-category-normalization.js';
import { StoredProviderMappingController } from './stored-provider-mapping.controller.js';

const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const first = id(1);
const second = id(2);
const mappingId = id(3);
const origin = 'http://127.0.0.1:3000';
const batchPath = '/v1/social/admin/services/from-stored-ads4u-batch';
const mappingPath = '/v1/admin/providers/rexzy/mappings/' + mappingId;
const headers = { cookie: 'session=catalog; csrf_token=fixture-csrf', origin, 'x-csrf-token': 'fixture-csrf' };
const review = { expected_product_version: 2, expected_verification_state: 'pending',
  verification_state: 'verified', region_match: 'exact', input_match: 'compatible' };
const activation = { expected_product_version: 3, expected_active: false, active: true };

function source(key: string, external: string) {
  return { id: key, external_product_id: external, name: 'Fixture service ' + external, sync_state: 'staged',
    source_payload_redacted: { provider_service_id: external, category: 'Views', minimum: '10', maximum: '5000', refill: true, cancel: false },
    relatedProviderAccountId: { account_code: 'development-read-only', environment: 'production', status: 'active',
      read_enabled: true, live_order_enabled: false, relatedProviderId: { code: 'ads4u', status: 'read_only' } } };
}

function input(row: ReturnType<typeof source>) {
  return { provider_product_id: row.id, source_fingerprint: ads4uDraftSourceFingerprint(row),
    market_id: id(10), platform_brand_id: id(11), unit_id: id(12), service_kind: 'views', quantity_step: 1, price_basis_quantity: 1000 };
}

async function fixture() {
  const row1 = source(first, '100');
  const row2 = source(second, '200');
  const state = { version: 2, mapping: { verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false },
    products: [] as Array<Record<string, unknown>>, audits: [] as Array<Record<string, unknown>> };
  const locks: unknown[] = [];
  const attemptedProducts: Array<Record<string, unknown>> = [];
  let sequence = 100;
  const transaction = vi.fn(async (work: (tx: unknown) => Promise<unknown>) => {
    const pending = structuredClone(state);
    const tx = {
      $queryRaw: async (_sql: TemplateStringsArray, ...params: unknown[]) => {
        locks.push(params[0]);
        return [{ id: id(20), status: 'draft', row_version: pending.version }];
      },
      integrationProviderProducts: { findUnique: async ({ where }: { where: { id: string } }) => where.id === first ? row1 : row2 },
      catalogMarkets: { findUnique: async () => ({ code: 'SOCIAL_SERVICES' }) },
      masterBrands: { findUnique: async () => ({ status: 'active' }) },
      masterUnits: { findUnique: async () => ({ id: id(12) }) },
      catalogProducts: {
        findUnique: async () => null,
        create: async ({ data }: { data: Record<string, unknown> }) => {
          attemptedProducts.push(data);
          pending.products.push(data);
          return { id: id(sequence++) };
        },
        update: async () => { pending.version++; },
      },
      integrationProviderVariants: { findUnique: async () => ({ id: id(21) }) },
      socialServiceDetails: { create: async () => ({}) },
      catalogProductVariants: { create: async () => ({ id: id(sequence++) }) },
      socialVariantDetails: { create: async () => ({}) },
      integrationProviderMappings: {
        findFirst: async () => null,
        create: async () => ({ id: id(sequence++) }),
        findUnique: async () => ({ ...pending.mapping, internal_variant_id: id(22), provider_variant_id: id(21),
          relatedInternalVariantId: { product_id: id(20), relatedProductId: { product_type: 'social_service' } },
          relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } } } }),
        updateMany: async ({ data }: { data: Partial<typeof state.mapping> }) => {
          Object.assign(pending.mapping, data);
          return { count: 1 };
        },
      },
      auditEvents: { create: async (data: Record<string, unknown>) => { pending.audits.push(data); } },
    };
    const result = await work(tx);
    Object.assign(state, pending);
    return result;
  });
  const module = await Test.createTestingModule({
    controllers: [StoredProviderMappingController, SocialController],
    providers: [
      SocialService,
      { provide: CatalogService, useValue: {} },
      { provide: PrismaService, useValue: { $transaction: transaction } },
      { provide: AuditService, useValue: { record: (data: Record<string, unknown>, tx: {
        auditEvents: { create: (value: Record<string, unknown>) => Promise<void> };
      }) => tx.auditEvents.create(data) } },
      { provide: AuthService, useValue: { authenticate: (token: string) => ({ id: token }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (user: string, permission: string) => user === 'catalog' && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
  installRequestSecurityHooks(app.getHttpAdapter().getInstance(), origin, 1000, 5000);
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(new ApiExceptionFilter());
  await app.init();
  return { app, transaction, state, attemptedProducts, locks, items: [input(row1), input(row2)] };
}

it('rejects absent CSRF, wrong origin, and insufficient permissions on mapping and batch before transaction', async () => {
  const { app, transaction, items } = await fixture();
  try {
    for (const route of [
      { method: 'PATCH', url: mappingPath + '/review', payload: review },
      { method: 'PATCH', url: mappingPath + '/activation', payload: activation },
      { method: 'POST', url: batchPath, payload: { items } },
    ] as const) {
      const noCsrf = await app.inject({ ...route, headers: { cookie: headers.cookie, origin } });
      const wrongOrigin = await app.inject({ ...route, headers: { ...headers, origin: 'https://outside.invalid' } });
      const wrongRole = await app.inject({ ...route, headers: { ...headers, cookie: 'session=member; csrf_token=fixture-csrf' } });
      expect([noCsrf.statusCode, wrongOrigin.statusCode, wrongRole.statusCode]).toEqual([403, 403, 403]);
      expect([noCsrf.json().error.code, wrongOrigin.json().error.code, wrongRole.json().error.code])
        .toEqual(['CSRF_TOKEN_REQUIRED', 'CSRF_ORIGIN_REJECTED', 'ACCESS_DENIED']);
    }
    expect(transaction).not.toHaveBeenCalled();
  } finally { await app.close(); }
});

it('returns HTTP 400 before opening a transaction for malformed authorized batches and mapping requests', async () => {
  const { app, transaction, items } = await fixture();
  try {
    expect((await app.inject({ method: 'POST', url: batchPath, headers, payload: { items: [items[0], items[0]] } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PATCH', url: mappingPath + '/review', headers,
      payload: { ...review, expected_product_version: 0 } })).statusCode).toBe(400);
    expect(transaction).not.toHaveBeenCalled();
  } finally { await app.close(); }
});

it('versions review and activation and rejects stale replays at HTTP without extra audit', async () => {
  const { app, state } = await fixture();
  try {
    const send = (operation: string, payload: object) => app.inject({ method: 'PATCH', url: mappingPath + '/' + operation, headers, payload });
    const accepted = await send('review', review);
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({ product_version: 3, verification_state: 'verified', active: false });
    expect((await send('review', review)).statusCode).toBe(409);
    expect((await send('activation', { ...activation, expected_product_version: 2 })).statusCode).toBe(409);
    expect(state.version).toBe(3);
    expect(state.audits).toHaveLength(1);
    expect((await send('activation', activation)).json()).toMatchObject({ product_version: 4, active: true });
    expect(state.version).toBe(4);
    expect(state.audits).toHaveLength(2);
  } finally { await app.close(); }
});

it('returns HTTP 409 and commits neither product nor audit when the second ADS4U source is stale', async () => {
  const { app, state, attemptedProducts, locks, items } = await fixture();
  try {
    const stale = { ...items[1], source_fingerprint: '0'.repeat(64) };
    const response = await app.inject({ method: 'POST', url: batchPath, headers, payload: { items: [stale, items[0]] } });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('CONFLICT');
    expect(locks).toEqual([first, second]);
    expect(attemptedProducts).toHaveLength(1);
    expect(state.products).toEqual([]);
    expect(state.audits).toEqual([]);
  } finally { await app.close(); }
});

it('commits both authorized ADS4U drafts and audits as one transaction', async () => {
  const { app, state, transaction, items } = await fixture();
  try {
    const response = await app.inject({ method: 'POST', url: batchPath, headers, payload: { items: [...items].reverse() } });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ items: [
      { provider_product_id: first, status: 'draft' },
      { provider_product_id: second, status: 'draft' },
    ] });
    expect(transaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { isolationLevel: 'ReadCommitted', timeout: 60_000 });
    expect(state.products).toHaveLength(2);
    expect(state.products.every(item => item.status === 'draft')).toBe(true);
    expect(state.audits).toHaveLength(2);
    expect(state.audits.every(item => item.actorUserId === 'catalog')).toBe(true);
  } finally { await app.close(); }
});

it('maps serialization failures to HTTP 409 and leaves unrelated database errors sanitized', async () => {
  const { Prisma } = await import('../../generated/prisma/client.js');
  const { app, transaction, state } = await fixture();
  try {
    const errors = [
      { code: 'P2034', status: 409, response: 'CONFLICT' },
      { code: 'P2010', meta: { driverAdapterError: { cause: { kind: 'TransactionWriteConflict' } } }, status: 409, response: 'CONFLICT' },
      { code: 'P2010', meta: { driverAdapterError: { cause: { kind: 'TableDoesNotExist' } } }, status: 500, response: 'INTERNAL_ERROR' },
    ];
    for (const { code, meta, status, response } of errors) {
      transaction.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Synthetic driver detail', {
        code, meta, clientVersion: 'fixture',
      }));
      const result = await app.inject({ method: 'PATCH', url: mappingPath + '/review', headers, payload: review });
      expect(result.statusCode).toBe(status);
      expect(result.json().error.code).toBe(response);
      expect(result.body).not.toContain('Synthetic driver detail');
    }
    expect(state.version).toBe(2);
    expect(state.audits).toEqual([]);
  } finally { await app.close(); }
});

it('enforces the product version and production CSRF guard on legacy Social mapping review', async () => {
  const { app, state, transaction } = await fixture();
  const url = '/v1/social/admin/provider-mappings/' + mappingId + '/review';
  const { expected_product_version: version, ...unversioned } = review;
  try {
    const send = (payload: object, requestHeaders = headers) =>
      app.inject({ method: 'PATCH', url, headers: requestHeaders, payload });
    const csrfDenied = await send(review, { ...headers, 'x-csrf-token': '' });
    expect(csrfDenied.statusCode).toBe(403);
    expect(csrfDenied.json().error.code).toBe('CSRF_TOKEN_REQUIRED');
    const roleDenied = await send(review, { ...headers, cookie: 'session=member; csrf_token=fixture-csrf' });
    expect(roleDenied.statusCode).toBe(403);
    expect(roleDenied.json().error.code).toBe('ACCESS_DENIED');
    const missing = await send(unversioned);
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.code).toBe('VALIDATION_FAILED');
    expect(transaction).not.toHaveBeenCalled();

    const stale = await send({ ...unversioned, expected_product_version: version - 1 });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().error.code).toBe('CONFLICT');
    expect(state.version).toBe(version);
    expect(state.audits).toEqual([]);

    const accepted = await send(review);
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({ id: mappingId, product_version: version + 1, verification_state: 'verified', active: false });
    expect((await send(review)).statusCode).toBe(409);
    expect(state.version).toBe(version + 1);
    expect(state.mapping.active).toBe(false);
    expect(state.audits).toMatchObject([{ actorUserId: 'catalog', action: 'social.provider_mapping.review', entityId: mappingId }]);
  } finally { await app.close(); }
});
