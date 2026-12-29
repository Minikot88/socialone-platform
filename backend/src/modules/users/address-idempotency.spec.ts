import { ConflictException, ForbiddenException, VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { PrismaService as PrismaProvider } from '../../infrastructure/database/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { UsersController } from './users.controller.js';

const user = { user: { id: '00000000-0000-4000-8000-000000000011', email: 'fixture@example.test', sessionId: 'fixture' } };
const address = {
  recipient: 'Fixture', line1: 'Fixture street', city: 'Bangkok', countryCode: 'TH',
  isDefault: true, idempotencyKey: `v1_${Date.now()}_00000000-0000-4000-8000-000000000012`, expectedUserId: user.user.id,
};

type Key = { id: string; request_digest: Buffer; result_type: string; result_id?: string };
type Address = { id: string; user_id: string };
function fixture() {
  let state: { key?: Key; address?: Address; audits: number } = { audits: 0 };
  const lock = vi.fn().mockResolvedValue([{ id: user.user.id }]);
  const failAudit = vi.fn();
  const prisma = { $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
    const next = { ...state };
    const tx = {
      $queryRaw: lock,
      systemIdempotencyKeys: {
        findUnique: async ({ where }: { where: { principal_type_principal_id_operation_key: { principal_id: string; operation: string; key: string } } }) => {
          const k = where.principal_type_principal_id_operation_key;
          return k.principal_id === user.user.id && k.operation === 'user.address.create' && k.key === address.idempotencyKey ? next.key ?? null : null;
        },
        create: async ({ data }: { data: { request_digest: Buffer; result_type: string } }) => {
          next.key = { id: 'key', ...data }; return next.key;
        },
        update: async ({ data }: { data: { result_id: string } }) => { next.key = { ...next.key!, ...data }; },
      },
      identityUserAddresses: {
        updateMany: async () => ({ count: 0 }),
        create: async ({ data }: { data: { user_id: string } }) => {
          next.address = { id: 'address', user_id: data.user_id }; return next.address;
        },
        findFirst: async ({ where }: { where: Address }) => next.address?.id === where.id && next.address.user_id === where.user_id ? next.address : null,
      },
      auditEvents: { create: async () => { failAudit(); next.audits++; return { id: 'audit' }; } },
      auditEventChanges: { create: async () => ({}) },
    };
    const result = await run(tx);
    state = next;
    return result;
  } };
  return { controller: new UsersController(prisma as unknown as PrismaService), lock, failAudit, state: () => state };
}

describe('address create idempotency', () => {
  it('rejects a switched account and expired or future keys before any transaction', async () => {
    const f = fixture();
    await expect(f.controller.createAddress(user, { ...address, expectedUserId: '00000000-0000-4000-8000-000000000099' })).rejects.toBeInstanceOf(ForbiddenException);
    for (const time of [Date.now() - 30 * 86400000, Date.now() + 600_000]) {
      await expect(f.controller.createAddress(user, {
        ...address, idempotencyKey: `v1_${time}_00000000-0000-4000-8000-000000000012`,
      })).rejects.toBeInstanceOf(ConflictException);
    }
    expect(f.lock).not.toHaveBeenCalled();
  });

  it('replays the same user-bound result without a second address or audit', async () => {
    const f = fixture();
    const first = await f.controller.createAddress(user, address);
    await expect(f.controller.createAddress(user, address)).resolves.toEqual(first);
    expect(f.state().audits).toBe(1);
    expect(f.state().key?.result_id).toBe('address');
    expect(f.lock).toHaveBeenCalledTimes(2);
    await expect(f.controller.createAddress(user, { ...address, line1: 'Changed' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not recreate a deleted or misbound result and rolls back on audit failure', async () => {
    const f = fixture();
    f.failAudit.mockImplementationOnce(() => { throw new Error('audit failed'); });
    await expect(f.controller.createAddress(user, address)).rejects.toThrow('audit failed');
    expect(f.state()).toEqual({ audits: 0 });
    await f.controller.createAddress(user, address);
    f.state().address!.user_id = 'other';
    await expect(f.controller.createAddress(user, address)).rejects.toBeInstanceOf(ConflictException);
    expect(f.state().audits).toBe(1);
  });
});

it('documents the key, rejects invalid input and keeps address reads private', async () => {
  const list = vi.fn().mockResolvedValue([]);
  const module = await Test.createTestingModule({
    controllers: [UsersController],
    providers: [
      { provide: PrismaProvider, useValue: { identityUserAddresses: { findMany: list } } },
      { provide: AuthService, useValue: { authenticate: () => user.user } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const doc = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Address fixture').setVersion('1').build());
    const body = doc.paths['/v1/users/me/addresses']?.post?.requestBody;
    if (!body || !('content' in body)) throw new Error('Missing address schema');
    expect(body.content['application/json']?.schema).toMatchObject({
      additionalProperties: false, properties: { idempotencyKey: { type: 'string', pattern: '^v1_[0-9]{13}_[0-9a-f-]{36}$' }, expectedUserId: { type: 'string', format: 'uuid' } },
    });
    const server = app.getHttpAdapter().getInstance();
    await server.ready();
    const url = '/v1/users/me/addresses';
    expect((await server.inject({ method: 'GET', url })).statusCode).toBe(401);
    const response = await server.inject({ method: 'GET', url, headers: { cookie: 'session=fixture' } });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ where: { user_id: user.user.id } }));
    const invalid = await server.inject({ method: 'POST', url, headers: { cookie: 'session=fixture' }, payload: { ...address, idempotencyKey: 'short' } });
    expect(invalid.statusCode).toBe(400);
    const missingOwner = await server.inject({ method: 'POST', url, headers: { cookie: 'session=fixture' }, payload: { ...address, expectedUserId: undefined } });
    expect(missingOwner.statusCode).toBe(400);
    const changedOwner = await server.inject({ method: 'POST', url, headers: { cookie: 'session=fixture' }, payload: { ...address, expectedUserId: '00000000-0000-4000-8000-000000000099' } });
    expect(changedOwner.statusCode).toBe(403);
  } finally {
    await app.close();
  }
});
