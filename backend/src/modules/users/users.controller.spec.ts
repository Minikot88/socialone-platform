import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { UsersController } from './users.controller.js';

function checkAuditClass({ redaction_class }: { redaction_class: string }) {
  if (!['public', 'personal', 'sensitive', 'secret'].includes(redaction_class)) {
    throw new Error('Fixture follows the database audit redaction constraint');
  }
}

it('accepts explicit phone removal and scopes revocation and its audit to the current account', async () => {
  const currentId = '00000000-0000-4000-8000-000000000041';
  const otherId = '00000000-0000-4000-8000-000000000042';
  const upsert = vi.fn().mockResolvedValue({ id: 'profile', phone_e164: null });
  const findMany = vi.fn().mockResolvedValue([{ id: currentId }, { id: otherId }]);
  const updateMany = vi.fn().mockResolvedValue({ count: 1 });
  const auditSecurity = vi.fn();
  const tx = {
    identityUserProfiles: { findUnique: vi.fn(), upsert },
    identityUserSessions: { findMany, updateMany },
    auditEvents: { create: vi.fn().mockResolvedValue({ id: 'audit' }) },
    auditEventChanges: { createMany: vi.fn(({ data }: { data: { redaction_class: string }[] }) => data.forEach(checkAuditClass)) },
    auditSecurityEvents: { create: auditSecurity },
  };
  const testing = await Test.createTestingModule({
    controllers: [UsersController],
    providers: [{ provide: PrismaService, useValue: { ...tx, $transaction: (run: (db: typeof tx) => unknown) => run(tx) } }],
  }).overrideGuard(SessionAuthGuard).useValue({
    canActivate: (context: { switchToHttp: () => { getRequest: () => { user?: object } } }) => {
      context.switchToHttp().getRequest().user = { id: 'customer', sessionId: currentId };
      return true;
    },
  }).compile();
  const app = testing.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const profile = await app.inject({ method: 'PATCH', url: '/v1/users/me/profile', payload: { displayName: 'Customer', phoneE164: null } });
    expect(profile.statusCode).toBe(200);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { user_id: 'customer' }, update: { display_name: 'Customer', phone_e164: null },
    }));
    const sessions = await app.inject({ method: 'GET', url: '/v1/users/me/sessions' });
    expect(sessions.json()).toEqual([{ id: currentId, current: true }, { id: otherId, current: false }]);
    const removed = await app.inject({ method: 'DELETE', url: `/v1/users/me/sessions/${otherId}` });
    expect(removed.json()).toEqual({ revoked: true });
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: otherId, user_id: 'customer', revoked_at: null } }));
    expect(auditSecurity).toHaveBeenCalledExactlyOnceWith({ data: {
      user_id: 'customer', event_type: 'auth.session_revoked', outcome: 'success',
      details_redacted: { session_id: otherId, current_session: false },
    } });
  } finally {
    await app.close();
  }
});

it('persists account preferences and edits only owned addresses with redacted audit changes', async () => {
  const addressId = '00000000-0000-4000-8000-000000000043';
  const user = { user: { id: 'customer', email: 'fixture@example.test', sessionId: 'session' } };
  const preferences = { locale: 'en-US', theme: 'light', timezone: 'Asia/Bangkok' } as const;
  const address = { recipient: 'Fixture customer', phoneE164: '+66000000000', line1: 'Fixture address',
    city: 'Bangkok', countryCode: 'TH', isDefault: true };
  const createChange = vi.fn(({ data }) => checkAuditClass(data));
  const updateMany = vi.fn().mockResolvedValue({ count: 1 });
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'customer' }]),
    identityUserPreferences: {
      findUnique: vi.fn().mockResolvedValue({ locale: 'th-TH', theme: 'dark', timezone: 'Asia/Bangkok' }),
      upsert: vi.fn().mockResolvedValue({ id: 'preferences', ...preferences }),
    },
    identityUserAddresses: {
      updateMany, create: vi.fn().mockResolvedValue({ id: addressId }),
      findFirst: vi.fn().mockResolvedValue({ id: addressId }), deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    auditEvents: { create: vi.fn().mockResolvedValue({ id: 'audit' }) },
    auditEventChanges: { create: createChange },
  };
  const prisma = { $transaction: (run: (db: typeof tx) => unknown) => run(tx) } as unknown as PrismaService;
  const controller = new UsersController(prisma);
  await expect(controller.updatePreferences(user, preferences)).resolves.toMatchObject(preferences);
  await expect(controller.createAddress(user, address)).resolves.toEqual({ id: addressId });
  await expect(controller.updateAddress(user, addressId, address)).resolves.toEqual({ id: addressId });
  await expect(controller.deleteAddress(user, addressId)).resolves.toEqual({ deleted: true });
  expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: addressId, user_id: 'customer' } }));
  expect(tx.identityUserAddresses.deleteMany).toHaveBeenCalledWith({ where: { id: addressId, user_id: 'customer' } });
  expect(createChange.mock.calls.map(([{ data }]) => data)).toEqual([
    { event_id: 'audit', field_name: 'preferences', before_redacted: '[REDACTED]', after_redacted: '[REDACTED]', redaction_class: 'personal' },
    { event_id: 'audit', field_name: 'address', after_redacted: '[REDACTED]', redaction_class: 'personal' },
    { event_id: 'audit', field_name: 'address', before_redacted: '[REDACTED]', after_redacted: '[REDACTED]', redaction_class: 'personal' },
    { event_id: 'audit', field_name: 'address', before_redacted: '[REDACTED]', redaction_class: 'personal' },
  ]);
});
