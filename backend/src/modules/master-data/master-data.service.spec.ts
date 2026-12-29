import { readFileSync } from 'node:fs';
import { BadRequestException, UnauthorizedException, VersioningType, type ExecutionContext } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { MasterDataController } from './master-data.controller.js';
import { MasterDataService } from './master-data.service.js';

describe('MasterDataService validation', () => {
  const service = new MasterDataService({} as never);
  it('rejects malformed master data before touching a database delegate', async () => {
    await expect(service.create('countries', { code: 'USA', name: 'United States' }, 'actor')).rejects.toBeInstanceOf(BadRequestException);
  });
  it('rejects unknown resources', async () => {
    await expect(service.list('unknown', 1, 20)).rejects.toBeInstanceOf(BadRequestException);
  });
});

const migration = readFileSync(new URL('../../../prisma/migrations/20261223190000_initial_database_foundation/migration.sql', import.meta.url), 'utf8');
const auditClasses = new Set(migration.match(/"ck_event_changes_1" CHECK \(redaction_class IN \(([^)]+)\)\)/u)?.[1]
  ?.match(/'[^']+'/gu)?.map((item) => item.slice(1, -1)));
const owner = '00000000-0000-4000-8000-000000000071';
const member = '00000000-0000-4000-8000-000000000072';
const rowId = '00000000-0000-4000-8000-000000000073';
const auditId = '00000000-0000-4000-8000-000000000074';
const requestId = '00000000-0000-4000-8000-000000000075';
const correlationId = '00000000-0000-4000-8000-000000000076';
const path = '/v1/master-data/brand-types';

type Row = Record<string, unknown>;
type State = { row?: Row; audits: Row[]; changes: Row[] };

async function fixture(before?: Row, failAudit = false) {
  const state: State = { row: before, audits: [], changes: [] };
  const hasPermission = vi.fn(async (id: string, permission: string) => id === owner && permission === 'master.data.manage');
  const transaction = vi.fn(async (work: (tx: unknown) => Promise<unknown>) => {
    const pending = structuredClone(state);
    const result = await work({
      masterCategories: {
        findMany: async () => pending.row ? [pending.row] : [],
        count: async () => pending.row ? 1 : 0,
        findUnique: async () => pending.row ?? null,
        findFirst: async () => null,
        update: async ({ data }: { data: Row }) => (pending.row = { ...pending.row, ...data }),
      },
      catalogProductCategories: { findFirst: async () => null },
      masterBrandTypes: {
        create: async ({ data }: { data: Row }) => (pending.row = { id: rowId, ...data }),
        findUnique: async () => pending.row ? { ...pending.row } : null,
        update: async ({ data }: { data: Row }) => (pending.row = { ...pending.row, ...data }),
      },
      auditEvents: { create: async ({ data }: { data: Row }) => {
        pending.audits.push({ id: auditId, ...data });
        return { id: auditId };
      } },
      auditEventChanges: { create: async ({ data }: { data: Row }) => {
        if (!auditClasses.has(String(data.redaction_class))) throw new Error('ck_event_changes_1');
        if (failAudit) throw new Error('Synthetic audit persistence failure');
        pending.changes.push(data);
      } },
    });
    Object.assign(state, pending);
    return result;
  });
  const testing = await Test.createTestingModule({
    controllers: [MasterDataController],
    providers: [MasterDataService,
      { provide: PrismaService, useValue: { $transaction: transaction } },
      { provide: AuthorizationService, useValue: { hasPermission } },
    ],
  }).overrideGuard(SessionAuthGuard).useValue({
    canActivate(context: ExecutionContext) {
      const req = context.switchToHttp().getRequest<{
        headers: Record<string, string | undefined>; user?: { id: string }; requestId?: string; correlationId?: string;
      }>();
      const session = req.headers['x-fixture-session'];
      if (session !== 'owner' && session !== 'member') throw new UnauthorizedException();
      req.user = { id: session === 'owner' ? owner : member };
      req.requestId = requestId;
      req.correlationId = correlationId;
      return true;
    },
  }).compile();
  const app = testing.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
  app.enableVersioning({ type: VersioningType.URI });
  await app.init();
  return { app, state, transaction, hasPermission };
}

describe('admin category management', () => {
  const url = '/v1/master-data/admin/categories';
  const original = { name: 'Local', slug: 'local', code: 'local', sort_order: 10, active: false, parent_id: null, category_type_id: auditId };
  const payload = { original, name: 'New name', sort_order: 20, active: true };
  const headers = { 'x-fixture-session': 'owner' };

  it.each([['guest', 401], ['member', 403]] as const)('denies %s reads and writes before accessing rows', async (session, status) => {
    const { app, transaction } = await fixture({ id: rowId, ...original });
    try {
      const denied = { 'x-fixture-session': session };
      expect((await app.inject({ method: 'GET', url, headers: denied })).statusCode).toBe(status);
      expect((await app.inject({ method: 'PATCH', url: url + '/' + rowId, headers: denied, payload })).statusCode).toBe(status);
      expect(transaction).not.toHaveBeenCalled();
    } finally { await app.close(); }
  });

  it('requires the same original snapshot on the legacy category PATCH route', async () => {
    const { app, state, transaction } = await fixture({ id: rowId, ...original });
    try {
      const legacy = '/v1/master-data/categories/' + rowId;
      const edit = (body: object) => app.inject({ method: 'PATCH', url: legacy, headers, payload: body });
      expect((await edit(original)).statusCode).toBe(400);
      expect(transaction).not.toHaveBeenCalled();
      expect((await edit(payload)).statusCode).toBe(200);
      expect((await edit(payload)).statusCode).toBe(409);
      expect(state.audits).toHaveLength(1);
    } finally { await app.close(); }
  });

  it('lists inactive categories privately and rejects stale edits without an extra audit', async () => {
    const { app, state } = await fixture({ id: rowId, ...original });
    try {
      const list = await app.inject({ method: 'GET', url: url + '?page=1&pageSize=25', headers });
      expect(list.headers['cache-control']).toBe('private, no-store');
      expect(list.json()).toMatchObject({ page: 1, pageSize: 25, total: 1, data: [{ active: false }] });
      const edit = () => app.inject({ method: 'PATCH', url: url + '/' + rowId, headers, payload });
      expect((await edit()).statusCode).toBe(200);
      expect((await edit()).statusCode).toBe(409);
      expect(state.audits).toHaveLength(1);
      expect(state.changes[0]).toMatchObject({ before_redacted: { active: false }, after_redacted: { active: true } });
    } finally { await app.close(); }
  });

  it.each([' old code ', '   '])('preserves raw legacy code "%s" and compares the original name verbatim', async code => {
    const legacy = { ...original, code, name: '  ' };
    const { app, state } = await fixture({ id: rowId, ...legacy });
    try {
      const response = await app.inject({ method: 'PATCH', url: url + '/' + rowId, headers,
        payload: { ...payload, name: '  corrected  ', original: legacy } });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ name: 'corrected', code });
      expect(state.changes[0]?.after_redacted).toEqual({ name: 'corrected', sort_order: 20, active: true });
    } finally { await app.close(); }
  });

  it('rejects malformed snapshots and attempts to change the slug', async () => {
    const service = new MasterDataService({} as never);
    for (const body of [{ ...payload, slug: 'overwrite' }, { ...payload, original: {} }, { ...payload, name: '  ' }]) {
      await expect(service.editCategory(rowId, body, owner)).rejects.toBeInstanceOf(BadRequestException);
    }
  });

  it.each(['child', 'published'])('protects a category with a %s dependency on both write paths', async dependency => {
    const service = new MasterDataService({ $transaction: (work: (tx: unknown) => unknown) => work({
      masterCategories: { findUnique: () => ({ ...original, active: true }), findFirst: () => dependency === 'child' ? { id: owner } : null },
      catalogProductCategories: { findFirst: () => dependency === 'published' ? { product_id: member } : null },
    }) } as never);
    await expect(service.update('categories', rowId, original, owner)).rejects.toMatchObject({ status: 409 });
    await expect(service.archive('categories', rowId, owner)).rejects.toMatchObject({ status: 409 });
  });

  it('rejects parent cycles, inactive parents and mismatched types', async () => {
    for (const parent of [{ ...original, active: true, parent_id: rowId }, original, { ...original, active: true, category_type_id: member }]) {
      const service = new MasterDataService({ $transaction: (work: (tx: unknown) => unknown) => work({
        masterCategories: { findUnique: ({ where }: { where: { id: string } }) => where.id === rowId ? original : parent },
      }) } as never);
      await expect(service.update('categories', rowId, { ...original, active: true, parent_id: owner }, owner)).rejects.toMatchObject({ status: 409 });
    }
  });
});

describe('master data audit on authorized routes', () => {
  it('creates public master data with a schema-valid audit row and drops out-of-schema fields', async () => {
    expect(auditClasses).toEqual(new Set(['public', 'personal', 'sensitive', 'secret']));
    const { app, state, transaction, hasPermission } = await fixture();
    try {
      const publicFields = { code: 'shop-fixture', name: 'Fixture brand type', description: 'Public reference description' };
      const response = await app.inject({ method: 'POST', url: path, headers: { 'x-fixture-session': 'owner' },
        payload: { ...publicFields, credential_token: 'synthetic-out-of-schema-marker' } });
      expect(response.statusCode).toBe(201);
      expect(response.json()).toEqual({ id: rowId, ...publicFields });
      expect(hasPermission).toHaveBeenCalledExactlyOnceWith(owner, 'master.data.manage');
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(state.audits).toEqual([{
        id: auditId, actor_user_id: owner, actor_type: 'user', action: 'master.brand-types.create', entity_schema: 'master',
        entity_type: 'brand-types', entity_id: rowId, outcome: 'success', request_id: requestId, correlation_id: correlationId, role_snapshot: [],
      }]);
      expect(state.changes).toEqual([{ event_id: auditId, field_name: 'record', after_redacted: publicFields, redaction_class: 'public' }]);
    } finally {
      await app.close();
    }
  });

  it('updates requested fields and excludes opaque or credential-like content from the audit snapshot', async () => {
    const before = { id: rowId, code: 'shop-fixture', name: 'Previous fixture',
      description: 'Basic synthetic-prior-marker', internal_metadata: { session_token: 'synthetic-internal-marker' } };
    const { app, state, transaction } = await fixture(before);
    try {
      const uri = new URL('postgresql://example.invalid/fixture');
      uri.username = 'fixture-user';
      uri.password = 'synthetic-uri-marker';
      const description = uri.toString();
      const response = await app.inject({ method: 'PATCH', url: path + '/' + rowId, headers: { 'x-fixture-session': 'owner' },
        payload: { code: 'shop-fixture', name: 'Updated fixture', description, password: 'synthetic-request-marker' } });
      expect(response.statusCode).toBe(200);
      expect(state.row).toMatchObject({ name: 'Updated fixture', description });
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(state.audits).toMatchObject([{ entity_id: rowId, action: 'master.brand-types.update', actor_user_id: owner }]);
      expect(state.changes).toEqual([{
        event_id: auditId, field_name: 'record', redaction_class: 'public',
        before_redacted: { code: 'shop-fixture', name: 'Previous fixture', description: 'Basic [REDACTED]' },
        after_redacted: { code: 'shop-fixture', name: 'Updated fixture', description: '[REDACTED]' },
      }]);
      expect(JSON.stringify(state.changes)).not.toContain('synthetic-');
    } finally {
      await app.close();
    }
  });

  it('denies guest/member and makes the master row and audit atomic on a failed authorized write', async () => {
    const before = { id: rowId, code: 'shop-fixture', name: 'Previous fixture' };
    const { app, state, transaction, hasPermission } = await fixture(before, true);
    const payload = { code: 'shop-fixture', name: 'Updated fixture' };
    try {
      const guest = await app.inject({ method: 'POST', url: path, payload });
      const forbidden = await app.inject({ method: 'PATCH', url: path + '/' + rowId, headers: { 'x-fixture-session': 'member' }, payload });
      expect([guest.statusCode, forbidden.statusCode]).toEqual([401, 403]);
      expect(hasPermission).toHaveBeenCalledExactlyOnceWith(member, 'master.data.manage');
      expect(transaction).not.toHaveBeenCalled();

      const ownerResult = await app.inject({ method: 'PATCH', url: path + '/' + rowId, headers: { 'x-fixture-session': 'owner' }, payload });
      expect(ownerResult.statusCode).toBe(500);
      expect(transaction).toHaveBeenCalledTimes(1);
      expect(state).toEqual({ row: before, audits: [], changes: [] });
    } finally {
      await app.close();
    }
  });
});
