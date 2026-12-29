import { describe, expect, it, vi } from 'vitest';
import { VersioningType } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { SystemController } from './system.controller.js';

describe('SystemController language catalog read', () => {
  it('returns only public language administration fields in locale order', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'lang-id', locale: 'th-TH', name: 'Thai', native_name: 'ไทย', active: true, updated_at: new Date('2026-12-23T00:00:00Z') }]);
    const controller = new SystemController({ masterLanguages: { findMany } } as unknown as PrismaService, {} as AuthorizationService);

    const result = await controller.languages();

    expect(result).toHaveLength(1);
    expect(findMany).toHaveBeenCalledWith({ select: { id: true, locale: true, name: true, native_name: true, active: true, updated_at: true }, orderBy: { locale: 'asc' } });
  });
});

describe('SystemController settings edits', () => {
  const resource = '/v1/system/settings';
  const editor = { cookie: 'session=editor' };
  const reader = { cookie: 'session=reader' };
  const managingReader = { cookie: 'session=managing-reader' };
  const allowedValueTypes = ['string', 'integer', 'boolean', 'json', 'duration'];
  const allowedAuditClasses = ['public', 'personal', 'sensitive', 'secret'];

  async function openSettingsFixture() {
    type StoredSetting = { id: string; key: string; value: unknown; value_type: string; description?: string; updated_at?: Date };
    const updated_at = new Date('2026-12-28T00:00:00Z');
    const initial = { id: 'display-id', key: 'display_name', value: 'Original title', value_type: 'string', description: 'Title', updated_at };
    const legacy = { id: 'legacy-id', key: 'legacy_config', value: { note: 'private fixture text' }, value_type: 'json', updated_at };
    const rows = new Map<string, StoredSetting>([[initial.key, initial], [legacy.key, legacy]]);
    const events: Array<Record<string, unknown>> = [];
    const changes: Array<Record<string, unknown>> = [];
    const controls: { failAudit: boolean; commitError?: Error } = { failAudit: false };
    const findMany = vi.fn(async ({ select }: { select: Record<string, boolean> }) => select.id ? [
      initial,
      { id: 'filtered-id', key: 'example_password', value: 'fixture placeholder', value_type: 'string' },
    ] : [
      { key: 'Security.uppercase_marker' }, { key: 'display_name' }, { key: 'example_password' },
      { key: 'legacy_config' }, { key: 'security.owner_bootstrap_consumed' },
    ]);
    const transaction = vi.fn(async (operation: (tx: object) => Promise<unknown>) => {
      const stagedRows = new Map(rows);
      const stagedEvents: typeof events = [];
      const stagedChanges: typeof changes = [];
      const result = await operation({
        systemSettings: {
          findUnique: ({ where }: { where: { key: string } }) => stagedRows.get(where.key),
          upsert: ({ where, create, update }: {
            where: { key: string };
            create: Omit<StoredSetting, 'id'>;
            update: Partial<StoredSetting>;
          }) => {
            const existing = stagedRows.get(where.key);
            const row = existing ? { ...existing, ...update } : { ...create, id: where.key + '-id' };
            if (!allowedValueTypes.includes(row.value_type)) throw new Error('ck_settings_1');
            stagedRows.set(where.key, row);
            return row;
          },
        },
        auditEvents: {
          create: ({ data }: { data: Record<string, unknown> }) => {
            stagedEvents.push(data);
            return { id: 'audit-id' };
          },
        },
        auditEventChanges: {
          create: ({ data }: { data: Record<string, unknown> }) => {
            if (controls.failAudit || !allowedAuditClasses.includes(String(data.redaction_class))) {
              throw new Error('ck_event_changes_1');
            }
            stagedChanges.push(data);
          },
        },
      });
      if (controls.commitError) throw controls.commitError;
      for (const [key, row] of stagedRows) rows.set(key, row);
      events.push(...stagedEvents);
      changes.push(...stagedChanges);
      return result;
    });
    const module = await Test.createTestingModule({
      controllers: [SystemController],
      providers: [
        { provide: PrismaService, useValue: { systemSettings: { findMany }, $transaction: transaction } },
        { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
        { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) =>
          (['editor', 'managing-reader'].includes(userId) && permission === 'system.settings.update') ||
          (['reader', 'managing-reader'].includes(userId) && permission === 'system.settings.read'),
        } },
      ],
    }).compile();
    const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const patch = (key: string, payload: object, headers?: { cookie: string }) =>
      app.inject({ method: 'PATCH', url: resource + '/' + key, headers, payload });
    return { app, patch, rows, events, changes, controls, transaction, findMany, initial };
  }

  it('returns a private write-access result only to authenticated settings readers', async () => {
    const fixture = await openSettingsFixture();
    try {
      const url = resource + '/write-access';
      expect((await fixture.app.inject({ url })).statusCode).toBe(401);
      expect((await fixture.app.inject({ url, headers: editor })).statusCode).toBe(403);
      const readonly = await fixture.app.inject({ url, headers: reader });
      expect(readonly.statusCode).toBe(200);
      expect(readonly.headers['cache-control']).toBe('private, no-store');
      expect(readonly.json()).toEqual({ canUpdate: false, editableKeys: [] });
      expect(fixture.findMany).not.toHaveBeenCalled();
      const writable = await fixture.app.inject({ url, headers: managingReader });
      expect(writable.statusCode).toBe(200);
      expect(writable.headers['cache-control']).toBe('private, no-store');
      expect(writable.json()).toEqual({ canUpdate: true, editableKeys: ['display_name', 'legacy_config'] });
      expect(fixture.findMany).toHaveBeenCalledExactlyOnceWith({ select: { key: true }, orderBy: { key: 'asc' } });
      expect(fixture.transaction).not.toHaveBeenCalled();
      expect((await fixture.patch(fixture.initial.key, { value: 'New title', valueType: 'string' }, reader)).statusCode).toBe(403);
    } finally {
      await fixture.app.close();
    }
  });

  it('rejects security and credential setting keys before either compatible PATCH path writes', async () => {
    const fixture = await openSettingsFixture();
    try {
      for (const key of ['security.owner_bootstrap_consumed', 'Security.uppercase_marker', 'example_password']) {
        const input = { value: false, valueType: 'boolean' };
        expect((await fixture.patch(key, input, managingReader)).statusCode).toBe(400);
        expect((await fixture.patch(key, { ...input, expectedUpdatedAt: fixture.initial.updated_at.toISOString() }, managingReader)).statusCode).toBe(400);
      }
      expect(fixture.transaction).not.toHaveBeenCalled();
      expect(fixture.events).toEqual([]);
      expect(fixture.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });

  it('accepts a current timestamp and rejects stale or missing rows before writes', async () => {
    const fixture = await openSettingsFixture();
    const key = fixture.initial.key;
    const expectedUpdatedAt = fixture.initial.updated_at.toISOString();
    const input = { value: 'New title', valueType: 'string' };
    try {
      for (const invalid of ['not-a-timestamp', '2026-12-28T00:00:00.000001Z']) {
        expect((await fixture.patch(key, { ...input, expectedUpdatedAt: invalid }, managingReader)).statusCode).toBe(400);
      }
      expect(fixture.transaction).not.toHaveBeenCalled();
      expect((await fixture.patch('missing_setting', { ...input, expectedUpdatedAt }, managingReader)).statusCode).toBe(409);
      expect((await fixture.patch(key, { ...input, expectedUpdatedAt: '2026-12-27T00:00:00.000Z' }, managingReader)).statusCode).toBe(409);
      expect(fixture.rows.get(key)).toEqual(fixture.initial);
      expect(fixture.rows.has('missing_setting')).toBe(false);
      expect(fixture.events).toEqual([]);
      expect(fixture.changes).toEqual([]);

      const now = vi.spyOn(Date, 'now').mockReturnValue(fixture.initial.updated_at.getTime());
      const saved = await fixture.patch(key, { ...input, expectedUpdatedAt: '2026-12-28T07:00:00.000+07:00' }, managingReader)
        .finally(() => now.mockRestore());
      expect(saved.statusCode).toBe(200);
      expect(saved.json()).toMatchObject({ value: input.value, updated_at: expect.any(String) });
      expect(Date.parse(saved.json().updated_at)).toBe(fixture.initial.updated_at.getTime() + 1);
      expect((await fixture.patch(key, { ...input, expectedUpdatedAt }, managingReader)).statusCode).toBe(409);
      expect(fixture.events).toHaveLength(1);
      expect(fixture.changes).toHaveLength(1);

      const legacy = await fixture.patch(key, { ...input, value: 'Legacy-client title' }, editor);
      expect(legacy.statusCode).toBe(200);
      expect(legacy.json()).toMatchObject({ value: 'Legacy-client title' });
      expect(fixture.events).toHaveLength(2);
      expect(fixture.changes).toHaveLength(2);
    } finally {
      await fixture.app.close();
    }
  });

  it.each([
    ['display_name', { value: 'Updated title', valueType: 'string', description: 'Site display name' }, 'string', '[REDACTED]', '[REDACTED]'],
    ['page_capacity', { value: 12, valueType: 'number' }, 'integer', undefined, 12],
    ['public_banner', { value: false, valueType: 'boolean' }, 'boolean', undefined, false],
    ['legacy_config', { value: 15, valueType: 'number' }, 'integer', '[REDACTED]', 15],
  ])('persists and audits the authorized setting %s with schema-compatible types', async (key, payload, type, before, after) => {
    const fixture = await openSettingsFixture();
    try {
      const response = await fixture.patch(key, payload, editor);
      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ key, value: payload.value, value_type: type });
      expect(fixture.rows.get(key)).toMatchObject({ value: payload.value, value_type: type });
      if ('description' in payload) expect(response.json()).toHaveProperty('description', payload.description);
      expect(fixture.transaction).toHaveBeenCalledOnce();
      expect(fixture.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
      expect(fixture.events).toEqual([expect.objectContaining({
        actor_user_id: 'editor', actor_type: 'user', action: 'system.setting.update', entity_schema: 'system',
        entity_type: 'settings', entity_id: fixture.rows.get(key)?.id, outcome: 'success',
      })]);
      expect(fixture.changes).toEqual([{
        event_id: 'audit-id', field_name: 'value', before_redacted: before, after_redacted: after, redaction_class: 'sensitive',
      }]);
    } finally {
      await fixture.app.close();
    }
  });

  it('rejects invalid values, preserves the separate permissions and keeps the read projection', async () => {
    const fixture = await openSettingsFixture();
    try {
      const input = { value: 'New title', valueType: 'string' };
      expect((await fixture.patch('display_name', input)).statusCode).toBe(401);
      expect((await fixture.patch('display_name', input, reader)).statusCode).toBe(403);
      expect((await fixture.app.inject({ url: resource })).statusCode).toBe(401);
      expect((await fixture.app.inject({ url: resource, headers: editor })).statusCode).toBe(403);
      const read = await fixture.app.inject({ url: resource, headers: reader });
      expect(read.statusCode).toBe(200);
      expect(read.json()).toEqual([{ ...fixture.initial, updated_at: '2026-12-28T00:00:00.000Z' }]);
      expect(fixture.findMany).toHaveBeenCalledWith({
        select: { id: true, key: true, value: true, value_type: true, description: true, updated_at: true },
        orderBy: { key: 'asc' },
      });
      for (const invalid of [
        { value: true, valueType: 'string' },
        { value: { count: 1 }, valueType: 'number' },
        { value: 3.5, valueType: 'number' },
        { value: Number.MAX_SAFE_INTEGER + 1, valueType: 'number' },
        { value: 9, valueType: 'integer' },
        { value: 'token=fixture', valueType: 'string' },
        { ...input, description: 'token=fixture' },
      ]) {
        expect((await fixture.patch('display_name', invalid, editor)).statusCode).toBe(400);
      }
      expect((await fixture.patch('example_password', input, editor)).statusCode).toBe(400);
      expect(fixture.transaction).not.toHaveBeenCalled();
      expect(fixture.rows.get(fixture.initial.key)).toEqual(fixture.initial);
      expect(fixture.events).toEqual([]);
      expect(fixture.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });

  it('discards both setting and audit event when the audit write fails', async () => {
    const fixture = await openSettingsFixture();
    try {
      fixture.controls.failAudit = true;
      const response = await fixture.patch(fixture.initial.key, { value: 'Updated title', valueType: 'string' }, editor);
      expect(response.statusCode).toBe(500);
      expect(fixture.transaction).toHaveBeenCalledOnce();
      expect(fixture.rows.get(fixture.initial.key)).toEqual(fixture.initial);
      expect(fixture.events).toEqual([]);
      expect(fixture.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });

  it.each([
    ['Prisma P2034', new Prisma.PrismaClientKnownRequestError('fixture', { code: 'P2034', clientVersion: 'fixture' }), 409],
    ['adapter serialization conflict', new Prisma.PrismaClientKnownRequestError('fixture', {
      code: 'P2010', clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind: 'TransactionWriteConflict' } } },
    }), 409],
    ['unrelated Prisma error', new Prisma.PrismaClientKnownRequestError('fixture', {
      code: 'P2010', clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind: 'ForeignKeyConstraintViolation' } } },
    }), 500],
    ['unrelated error with a matching code', Object.assign(new Error('fixture'), { code: 'P2034' }), 500],
  ])('handles %s during commit without storing the change or audit', async (_name, error, status) => {
    const fixture = await openSettingsFixture();
    try {
      fixture.controls.commitError = error;
      const input = { value: 'Updated title', valueType: 'string' };
      expect((await fixture.patch(fixture.initial.key, input, editor)).statusCode).toBe(status);
      expect(fixture.transaction).toHaveBeenCalledOnce();
      expect(fixture.rows.get(fixture.initial.key)).toEqual(fixture.initial);
      expect(fixture.events).toEqual([]);
      expect(fixture.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });
});

describe('SystemController feature flag edits', () => {
  const resource = '/v1/system/feature-flags';
  const key = 'fixture_banner';
  const environment = 'test';
  const editor = { cookie: 'session=editor' };
  const reader = { cookie: 'session=reader' };
  const input = { enabled: true, rolloutPercent: 30, config: { placement: 'sidebar' } };

  async function openFlagFixture(expectedEnvironment = environment) {
    const initial = { id: 'flag-id', key, environment: expectedEnvironment, enabled: false, rollout_percent: 10, config: { placement: 'navigation' } };
    const state = { flag: initial, events: [] as object[], changes: [] as object[], failAudit: false, commitError: undefined as Error | undefined };
    const commit = vi.fn((staged: { events: number; changes: number }) => {
      if (staged.events === 1 && staged.changes === 1 && state.commitError) throw state.commitError;
    });
    const findUniqueFlag = vi.fn().mockResolvedValue(initial);
    const upsertFlag = vi.fn(async ({ create }: { create: { environment: string } }) => {
      if (!['local', 'test', 'staging', 'production'].includes(create.environment)) throw new Error('ck_feature_flags_2');
      return { ...initial, environment: create.environment, enabled: true, rollout_percent: 30, config: input.config };
    });
    const current = { id: initial.id, key, environment: expectedEnvironment, enabled: false, rollout_percent: 10 };
    const listed = [current, { ...current, id: 'staging-id', environment: 'staging' }];
    const listFlags = vi.fn(async ({ where }: { where?: { environment: string } }) =>
      listed.filter((row) => !where || row.environment === where.environment));
    const transaction = vi.fn(async (operation: (tx: object) => Promise<unknown>) => {
      const events: object[] = [];
      const changes: object[] = [];
      const result = await operation({
        systemFeatureFlags: { findUnique: findUniqueFlag, upsert: upsertFlag },
        auditEvents: { create: ({ data }: { data: object }) => {
          events.push(data);
          return { id: 'audit-id' };
        } },
        auditEventChanges: { create: ({ data }: { data: { redaction_class: string } }) => {
          if (state.failAudit || !['public', 'personal', 'sensitive', 'secret'].includes(data.redaction_class)) {
            throw new Error('ck_event_changes_1');
          }
          changes.push(data);
        } },
      });
      commit({ events: events.length, changes: changes.length });
      state.flag = result as typeof initial;
      state.events.push(...events);
      state.changes.push(...changes);
      return result;
    });
    const module = await Test.createTestingModule({
      controllers: [SystemController],
      providers: [
        { provide: PrismaService, useValue: { systemFeatureFlags: { findMany: listFlags }, $transaction: transaction } },
        { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
        { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) =>
          (userId === 'reader' && permission === 'system.feature_flags.read') ||
          (userId === 'editor' && permission === 'system.feature_flags.update'),
        } },
      ],
    }).compile();
    const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), { logger: false });
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const patch = (name: string, payload: object, headers?: { cookie: string }) =>
      app.inject({ method: 'PATCH', url: resource + '/' + name, payload, headers });
    return { app, patch, initial, state, transaction, findUniqueFlag, upsertFlag, listFlags, commit };
  }

  it.each([
    ['development', 'local'],
    [undefined, 'local'],
    ['test', 'test'],
    ['production', 'production'],
  ])('scopes flag reads and writes to %s as database environment %s', async (nodeEnvironment, featureEnvironment) => {
    const fixture = await openFlagFixture(featureEnvironment);
    vi.stubEnv('NODE_ENV', nodeEnvironment);
    try {
      const saved = await fixture.patch(key, { ...input, environment: 'staging' }, editor);
      expect(saved.statusCode).toBe(200);
      expect(saved.json()).toMatchObject({ environment: featureEnvironment });
      expect(fixture.upsertFlag).toHaveBeenCalledWith(expect.objectContaining({ where: { key_environment: { key, environment: featureEnvironment } } }));
      const read = await fixture.app.inject({ url: resource + '?environment=staging', headers: reader });
      expect(read.statusCode).toBe(200);
      expect(read.json()).toEqual([{
        id: fixture.initial.id, key, enabled: false, rollout_percent: 10, environment: featureEnvironment,
      }]);
      expect(fixture.listFlags).toHaveBeenCalledWith(expect.objectContaining({ where: { environment: featureEnvironment } }));
    } finally {
      vi.unstubAllEnvs();
      await fixture.app.close();
    }
  });

  it('updates the environment-bound flag and audits only enabled and rollout values', async () => {
    const fixture = await openFlagFixture();
    vi.stubEnv('NODE_ENV', environment);
    try {
      const saved = await fixture.patch(key, { ...input, environment: 'production' }, editor);
      expect(saved.statusCode).toBe(200);
      const fields = { enabled: true, rollout_percent: 30, config: input.config, updated_by: 'editor' };
      const where = { key_environment: { key, environment } };
      expect(fixture.findUniqueFlag).toHaveBeenCalledExactlyOnceWith({
        where, select: { enabled: true, rollout_percent: true },
      });
      expect(fixture.upsertFlag).toHaveBeenCalledExactlyOnceWith({ where, create: { key, environment, ...fields }, update: fields });
      expect(saved.json()).toMatchObject({ environment, enabled: true, rollout_percent: 30 });
      expect(fixture.state.flag).toEqual(saved.json());
      expect(fixture.transaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { isolationLevel: 'Serializable' });
      expect(fixture.state.events).toEqual([expect.objectContaining({
        actor_user_id: 'editor', action: 'system.feature_flag.update', entity_id: fixture.initial.id,
      })]);
      expect(fixture.state.changes).toEqual([{
        event_id: 'audit-id', field_name: 'configuration', redaction_class: 'sensitive',
        before_redacted: { enabled: false, rollout_percent: 10 }, after_redacted: { enabled: true, rolloutPercent: 30 },
      }]);
    } finally {
      vi.unstubAllEnvs();
      await fixture.app.close();
    }
  });

  it('denies guest, reader and prohibited configuration before attempting a flag write', async () => {
    const fixture = await openFlagFixture();
    try {
      expect((await fixture.patch(key, input)).statusCode).toBe(401);
      expect((await fixture.patch(key, input, reader)).statusCode).toBe(403);
      expect((await fixture.patch('fixture_password', input, editor)).statusCode).toBe(400);
      expect((await fixture.patch(key, { ...input, config: { apiKey: 'fixture' } }, editor)).statusCode).toBe(400);
      expect((await fixture.patch(key, { ...input, config: { placement: 'Bearer fixture' } }, editor)).statusCode).toBe(400);
      expect(fixture.transaction).not.toHaveBeenCalled();
      expect(fixture.state.flag).toEqual(fixture.initial);
      expect(fixture.state.events).toEqual([]);
      expect(fixture.state.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });

  it('rolls back the flag and event when the audit change fails', async () => {
    const fixture = await openFlagFixture();
    try {
      fixture.state.failAudit = true;
      expect((await fixture.patch(key, input, editor)).statusCode).toBe(500);
      expect(fixture.upsertFlag).toHaveBeenCalledOnce();
      expect(fixture.state.flag).toEqual(fixture.initial);
      expect(fixture.state.events).toEqual([]);
      expect(fixture.state.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });

  it.each([
    ['P2034', undefined, 409],
    ['P2010', { driverAdapterError: { cause: { kind: 'TransactionWriteConflict' } } }, 409],
    ['P2010', { driverAdapterError: { cause: { kind: 'ForeignKeyConstraintViolation' } } }, 500],
  ])('handles flag commit failure %s (%j) without persisting the staged update and audit', async (code, meta, status) => {
    const fixture = await openFlagFixture();
    try {
      fixture.state.commitError = new Prisma.PrismaClientKnownRequestError('fixture', { code, meta, clientVersion: 'fixture' });
      expect((await fixture.patch(key, input, editor)).statusCode).toBe(status);
      expect(fixture.commit).toHaveBeenCalledExactlyOnceWith({ events: 1, changes: 1 });
      expect(fixture.upsertFlag).toHaveBeenCalledOnce();
      expect(fixture.state.flag).toEqual(fixture.initial);
      expect(fixture.state.events).toEqual([]);
      expect(fixture.state.changes).toEqual([]);
    } finally {
      await fixture.app.close();
    }
  });
});

it('validates language mutations before storage and audits authorized changes', async () => {
  const id = '10000000-0000-4000-8000-000000000096';
  const language = { id, locale: 'en-US', name: 'English', native_name: 'English', active: false };
  const verifyLocale = vi.fn().mockResolvedValue(null);
  const createLanguage = vi.fn().mockResolvedValue(language);
  const updateLanguage = vi.fn().mockResolvedValue({ ...language, active: true });
  const auditEvent = vi.fn().mockResolvedValue({ id: 'fixture-audit' });
  const auditChange = vi.fn();
  const tx = {
    masterLanguages: { findUnique: vi.fn().mockResolvedValue(language), create: createLanguage, update: updateLanguage },
    auditEvents: { create: auditEvent },
    auditEventChanges: { create: auditChange },
  };
  const transaction = vi.fn((operation: (tx: object) => Promise<unknown>) => operation(tx));
  const module = await Test.createTestingModule({
    controllers: [SystemController],
    providers: [
      { provide: PrismaService, useValue: { masterLanguages: { findUnique: verifyLocale }, $transaction: transaction } },
      { provide: AuthService, useValue: { authenticate: (userId: string) => ({ id: userId }) } },
      { provide: AuthorizationService, useValue: { hasPermission: (userId: string, permission: string) => userId === 'editor' && permission === 'system.settings.update' } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  try {
    app.enableVersioning({ type: VersioningType.URI });
    await app.init();
    const resource = '/v1/system/languages';
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Language fixture').setVersion('1').build());
    expect(document.paths[`${resource}/{id}`]?.patch?.parameters).toContainEqual({
      name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' },
    });
    const editor = { cookie: 'session=editor' };
    const reader = { cookie: 'session=reader' };
    const create = { method: 'POST' as const, url: resource, payload: { locale: 'en-US', name: 'English', nativeName: 'English' } };
    const toggle = { method: 'PATCH' as const, url: `${resource}/${id}`, payload: { active: true } };
    for (const request of [create, toggle]) {
      expect((await app.inject(request)).statusCode).toBe(401);
      expect((await app.inject({ ...request, headers: reader })).statusCode).toBe(403);
    }
    expect((await app.inject({ ...toggle, url: `${resource}/invalid-id`, headers: editor })).statusCode).toBe(400);
    expect((await app.inject({ ...toggle, headers: editor, payload: {} })).statusCode).toBe(400);
    expect((await app.inject({ ...create, headers: editor, payload: { ...create.payload, locale: 'invalid locale' } })).statusCode).toBe(400);
    expect(verifyLocale).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();

    const created = await app.inject({ ...create, headers: editor });
    expect(created.statusCode).toBe(201);
    expect(created.json()).toEqual(language);
    expect(createLanguage).toHaveBeenCalledWith({ data: { locale: 'en-US', name: 'English', native_name: 'English', active: false } });
    const updated = await app.inject({ ...toggle, headers: editor });
    expect(updated.statusCode).toBe(200);
    expect(updated.json()).toEqual({ ...language, active: true });
    expect(updateLanguage).toHaveBeenCalledWith({ where: { id }, data: { active: true } });
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(auditEvent).toHaveBeenNthCalledWith(1, { data: expect.objectContaining({ action: 'system.language.create', actor_user_id: 'editor', entity_id: id }) });
    expect(auditEvent).toHaveBeenNthCalledWith(2, { data: expect.objectContaining({ action: 'system.language.update', actor_user_id: 'editor', entity_id: id }) });
    expect(auditChange).toHaveBeenCalledWith({ data: expect.objectContaining({
      event_id: 'fixture-audit', before_redacted: expect.objectContaining({ active: false }), after_redacted: expect.objectContaining({ active: true }),
    }) });
  } finally {
    await app.close();
  }
});
