import { VersioningType } from '@nestjs/common';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { ApiExceptionFilter } from '../../common/api-exception.filter.js';
import { installRequestSecurityHooks } from '../../common/security-hooks.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthService } from '../auth/auth.service.js';
import { ContentController } from './content.controller.js';
import { ContentService } from './content.service.js';

const id = '10000000-0000-4000-8000-000000000094';
const actor = '30000000-0000-4000-8000-000000000094';
const createdAt = '2026-12-27T04:00:00.000Z';
const url = `/v1/content/admin/activities/${id}`;
const origin = 'http://127.0.0.1:55930';
const body = { title: 'Isolated archival fixture', content: 'Preserve existing content' };
const slug = 'isolated-archive-94';
const expected = { status: 'archived', expected_updated_at: createdAt, original: { slug, body } };

function snapshot(status: string) {
  return {
    item: { id, slug, status, body, attachmentIds: ['existing-fixture-id'], updated_at: new Date(createdAt), published_at: null },
    audit: [] as Array<Record<string, unknown>>,
    changes: [] as Array<Record<string, unknown>>,
  };
}

function fixture(status = 'draft', failAudit = false) {
  let committed = snapshot(status);
  const txFor = (draft: ReturnType<typeof snapshot>) => ({
    contentActivities: {
      findUnique: vi.fn(async () => draft.item),
      update: vi.fn(async ({ where, data }: {
        where: { id: string; status: string; updated_at: { gte: Date; lt: Date }; slug: string; body: { equals: unknown } };
        data: Partial<typeof draft.item>;
      }) => {
        if (where.id !== id || where.status !== draft.item.status ||
            !(where.updated_at.gte <= draft.item.updated_at && draft.item.updated_at < where.updated_at.lt) ||
            where.slug !== draft.item.slug || JSON.stringify(where.body.equals) !== JSON.stringify(draft.item.body)) {
          throw new Prisma.PrismaClientKnownRequestError('Fixture precondition mismatch', { code: 'P2025', clientVersion: 'fixture' });
        }
        Object.assign(draft.item, data);
        return { ...draft.item };
      }),
    },
    auditEvents: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        draft.audit.push(data);
        return { id: 'audit-fixture' };
      }),
    },
    auditEventChanges: {
      createMany: vi.fn(async ({ data }: { data: Array<Record<string, unknown>> }) => {
        if (failAudit) throw new Error('Fixture audit failure');
        draft.changes.push(...data);
      }),
    },
  });
  const findPublic = vi.fn(async ({ where }: { where: { status: { in: string[] } } }) => (
    where.status.in.includes(committed.item.status) ? committed.item : null
  ));
  const transaction = vi.fn(async (write: (tx: ReturnType<typeof txFor>) => Promise<unknown>) => {
    const draft = structuredClone(committed);
    const result = await write(txFor(draft));
    committed = draft;
    return result;
  });
  const prisma = {
    $transaction: transaction,
    contentActivities: { findUnique: async () => committed.item, findFirst: findPublic },
  };
  return { service: new ContentService(prisma as never, new AuditService(prisma as never)), transaction, committed: () => committed, findPublic };
}

async function isolatedApi(service: ContentService) {
  const module = await Test.createTestingModule({
    controllers: [ContentController],
    providers: [
      { provide: ContentService, useValue: service },
      { provide: AuthService, useValue: { authenticate: (token: string) => ({ id: token }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (id: string, permission: string) => id === actor && permission === 'catalog.manage' } },
    ],
  }).compile();
  const app = module.createNestApplication<import('../../../backend/node_modules/@nestjs/platform-fastify/index.js').NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalFilters(new ApiExceptionFilter());
  installRequestSecurityHooks(app.getHttpAdapter().getInstance(), origin, 1000, 60_000);
  await app.init();
  return app;
}

const access = (user = actor) => ({ origin, cookie: `session=${user}; csrf_token=fixture-csrf`, 'x-csrf-token': 'fixture-csrf' });
const patch = { method: 'PATCH' as const, url, payload: expected };

it('requires catalog permission and CSRF, archives draft only and records one atomic transition', async () => {
  const fx = fixture();
  const app = await isolatedApi(fx.service);
  try {
    expect((await app.inject(patch)).statusCode).toBe(401);
    expect((await app.inject({ ...patch, headers: access('reader-without-manage') })).statusCode).toBe(403);
    expect((await app.inject({ ...patch, headers: { ...access(), 'x-csrf-token': 'invalid-fixture-csrf' } })).statusCode).toBe(403);
    expect((await app.inject({ ...patch, headers: access(), payload: { ...expected, status: 'published' } })).statusCode).toBe(400);
    expect((await app.inject({ ...patch, headers: access(), payload: { ...expected, body: { title: 'Unexpected extra write' } } })).statusCode).toBe(400);
    expect(fx.transaction).not.toHaveBeenCalled();
    const response = await app.inject({ ...patch, headers: access() });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ id, status: 'archived', slug, body });
    expect(fx.committed().item.attachmentIds).toEqual(['existing-fixture-id']);
    expect(fx.committed().audit).toMatchObject([{ actor_user_id: actor, action: 'content.activity.archive', entity_id: id, outcome: 'success' }]);
    expect(fx.committed().changes).toMatchObject([{ field_name: 'status', before_redacted: 'draft', after_redacted: 'archived' }]);
    const readback = await app.inject({ url, headers: access() });
    expect(readback.headers['cache-control']).toBe('private, no-store');
    expect(readback.json()).toMatchObject({ id, status: 'archived' });
    expect((await app.inject({ url, headers: access('reader-without-manage') })).statusCode).toBe(403);
    expect((await app.inject({ url: `/v1/content/activities/${id}` })).statusCode).toBe(404);
    expect((await app.inject({ ...patch, headers: access() })).statusCode).toBe(409);
    expect(fx.committed().audit).toHaveLength(1);
    const document = SwaggerModule.createDocument(app, { info: { title: 'CMS archive fixture', version: '1' }, openapi: '3.0.0' });
    const schema = document.paths['/v1/content/admin/activities/{id}']?.patch?.requestBody;
    expect(schema).toMatchObject({ content: { 'application/json': { schema: { oneOf: expect.arrayContaining([
      expect.objectContaining({ required: ['status', 'expected_updated_at', 'original'], properties: expect.objectContaining({ status: { type: 'string', enum: ['archived'] } }) }),
    ]) } } } });
  } finally {
    await app.close();
  }
});

it('does not mutate a draft when its original body differs or a record is published', async () => {
  for (const status of ['draft', 'published']) {
    const fx = fixture(status);
    const app = await isolatedApi(fx.service);
    try {
      const payload = status === 'draft' ? { ...expected, original: { slug, body: { title: 'Stale original' } } } : expected;
      expect((await app.inject({ ...patch, payload, headers: access() })).statusCode).toBe(409);
      expect(fx.committed()).toEqual(snapshot(status));
    } finally {
      await app.close();
    }
  }
});

it('rolls back the draft status when the audit write fails late', async () => {
  const fx = fixture('draft', true);
  const app = await isolatedApi(fx.service);
  try {
    expect((await app.inject({ ...patch, headers: access() })).statusCode).toBe(500);
    expect(fx.committed()).toEqual(snapshot('draft'));
  } finally {
    await app.close();
  }
});
