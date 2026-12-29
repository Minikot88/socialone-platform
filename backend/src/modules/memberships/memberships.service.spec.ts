import { BadRequestException, ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { MembershipsService } from './memberships.service.js';

const userId = '00000000-0000-4000-8000-000000000001';
const inviterId = '00000000-0000-4000-8000-000000000002';

function uniqueConflict() {
  return new Prisma.PrismaClientKnownRequestError('Duplicate key', { code: 'P2002', clientVersion: 'fixture' });
}

function subject(models: object) {
  const prisma = { systemFeatureFlags: { findFirst: vi.fn().mockResolvedValue({ id: 'flag' }) }, ...models };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  return { service: new MembershipsService(prisma as unknown as PrismaService, audit as unknown as AuditService), audit };
}

it.each([
  ['development', 'local'],
  [undefined, 'local'],
  ['test', 'test'],
  ['production', 'production'],
])('binds the referral feature flag for %s to the %s environment', async (nodeEnvironment, featureEnvironment) => {
  const findFirst = vi.fn(async ({ where }: { where: { environment: string } }) =>
    where.environment === featureEnvironment ? { id: 'enabled-flag' } : null);
  const { service } = subject({
    systemFeatureFlags: { findFirst },
    identityReferralCodes: { findUnique: vi.fn().mockResolvedValue(null) },
    identityReferrals: { findMany: vi.fn().mockResolvedValue([]), findUnique: vi.fn().mockResolvedValue(null) },
  });
  vi.stubEnv('NODE_ENV', nodeEnvironment);
  try {
    await expect(service.referrals(userId)).resolves.toMatchObject({ enabled: true });
    expect(findFirst).toHaveBeenCalledExactlyOnceWith({
      where: { key: 'REFERRAL_ENABLED', environment: featureEnvironment, enabled: true, rollout_percent: 100 },
      select: { id: true },
    });
  } finally {
    vi.unstubAllEnvs();
  }
});

describe('MembershipsService program administration', () => {
  const programId = '00000000-0000-4000-8000-000000000003';

  it('preserves the stored start date when validating a partial loyalty edit', async () => {
    const before = { status: 'active', starts_at: new Date('2026-12-10T00:00:00Z'), ends_at: null };
    const update = vi.fn().mockResolvedValue({ ...before, ends_at: new Date('2026-12-31T00:00:00Z') });
    const { service, audit } = subject({ digitalLoyaltyPrograms: { findUnique: vi.fn().mockResolvedValue(before), update } });

    await expect(service.updateLoyaltyProgram(programId, { ends_at: '2026-12-01T00:00:00Z' }, userId)).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
    await service.updateLoyaltyProgram(programId, { ends_at: '2026-12-31T00:00:00Z' }, userId);
    expect(update).toHaveBeenCalledExactlyOnceWith({ where: { id: programId }, data: { ends_at: new Date('2026-12-31T00:00:00Z') } });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'loyalty.program.update', actorUserId: userId }));
  });

  it('creates a loyalty program and tier with qualification, rewards and activation disabled by default', async () => {
    const program = { id: programId, code: 'FIXTURE', name: 'Fixture', status: 'inactive', qualification_enabled: false, rewards_enabled: false };
    const tier = { id: programId, program_id: programId, code: 'STARTER', name: 'Starter', rank: 1, status: 'inactive', qualification_rules: {}, benefits: {} };
    const createProgram = vi.fn().mockResolvedValue(program);
    const createTier = vi.fn().mockResolvedValue(tier);
    const { service } = subject({
      digitalLoyaltyPrograms: { create: createProgram, findUnique: vi.fn().mockResolvedValue(program) },
      digitalLoyaltyTiers: { create: createTier },
    });

    await expect(service.createLoyaltyProgram({ code: program.code, name: program.name }, userId)).resolves.toEqual(program);
    await expect(service.createTier(programId, { code: tier.code, name: tier.name, rank: tier.rank }, userId)).resolves.toEqual(tier);
    expect(createProgram).toHaveBeenCalledWith({ data: expect.objectContaining({ status: 'inactive', qualification_enabled: false, rewards_enabled: false }) });
    expect(createTier).toHaveBeenCalledWith({ data: expect.objectContaining({ status: 'inactive', qualification_rules: {}, benefits: {} }) });
  });

  it('records a qualification edit once in the same transaction without persisting rule values in audit', async () => {
    const tier = {
      id: programId, code: 'FIXTURE', name: 'Fixture tier', rank: 1, status: 'inactive',
      qualification_rules: { fixture_limit: 3 }, benefits: { fixture: 'existing' },
    };
    const update = vi.fn(async ({ data }: { data: Partial<typeof tier> }) => Object.assign(tier, data));
    const createAudit = vi.fn().mockResolvedValue({ id: 'audit' });
    const createChanges = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      digitalLoyaltyTiers: { findUnique: vi.fn(async () => ({ ...tier })), update },
      auditEvents: { create: createAudit },
      auditEventChanges: { createMany: createChanges },
    };
    const transaction = vi.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx));
    const prisma = { ...tx, $transaction: transaction } as unknown as PrismaService;
    const service = new MembershipsService(prisma, new AuditService(prisma));

    await expect(service.updateTier(programId, { qualification_rules: { fixture_limit: 7, fixture_mode: true, fixture_zero: 0 } }, userId)).resolves.toMatchObject({
      qualification_rules: { fixture_limit: 7, fixture_mode: true, fixture_zero: 0 }, status: 'inactive', benefits: { fixture: 'existing' },
    });
    await service.updateTier(programId, { qualification_rules: { fixture_zero: -0, fixture_mode: true, fixture_limit: 7 } }, userId);

    expect(transaction).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledExactlyOnceWith({ where: { id: programId }, data: { qualification_rules: { fixture_limit: 7, fixture_mode: true, fixture_zero: 0 } } });
    expect(createAudit).toHaveBeenCalledExactlyOnceWith({ data: expect.objectContaining({
      actor_user_id: userId, actor_type: 'user', action: 'loyalty.tier.update', entity_id: programId,
    }) });
    expect(createChanges).toHaveBeenCalledExactlyOnceWith({ data: [{
      event_id: 'audit', field_name: 'qualification_rules',
      before_redacted: '[REDACTED]', after_redacted: '[REDACTED]', redaction_class: 'sensitive',
    }] });
  });

  it('rejects a tier edit with a failed audit without committing the edit', async () => {
    const existing = { id: programId, status: 'inactive', qualification_rules: { fixture_limit: 3 } };
    let stored = existing;
    const createAudit = vi.fn().mockRejectedValue(new Error('fixture audit failure'));
    const transaction = vi.fn(async (run: (client: object) => Promise<unknown>) => {
      let staged = stored;
      const result = await run({
        digitalLoyaltyTiers: {
          findUnique: async () => staged,
          update: async ({ data }: { data: Partial<typeof existing> }) => (staged = { ...staged, ...data }),
        },
        auditEvents: { create: createAudit },
      });
      stored = staged;
      return result;
    });
    const prisma = {
      digitalLoyaltyTiers: {
        findUnique: async () => stored,
        update: async ({ data }: { data: Partial<typeof existing> }) => (stored = { ...stored, ...data }),
      },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new MembershipsService(prisma, new AuditService(prisma));

    await expect(service.updateTier(programId, { qualification_rules: {} }, userId)).rejects.toThrow('fixture audit failure');
    expect(createAudit).toHaveBeenCalledTimes(1);
    expect(stored).toEqual(existing);
  });

  it('reports a serializable write conflict as a retryable tier edit', async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError('Fixture overlap', { code: 'P2034', clientVersion: 'fixture' });
    const transaction = vi.fn().mockRejectedValue(conflict);
    const { service, audit } = subject({ $transaction: transaction });

    await expect(service.updateTier(programId, { name: 'Renamed' }, userId)).rejects.toBeInstanceOf(ConflictException);
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('prevents a partial check-in update from contradicting the saved rewards setting', async () => {
    const before = { status: 'inactive', reward_enabled: false, points_award: 0n, starts_at: null, ends_at: null };
    const update = vi.fn().mockResolvedValue({ ...before, reward_enabled: true, points_award: 10n });
    const { service, audit } = subject({ identityDailyCheckInPrograms: { findUnique: vi.fn().mockResolvedValue(before), update } });

    await expect(service.updateCheckInProgram(programId, { points_award: '10' }, userId)).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
    await expect(service.updateCheckInProgram(programId, { reward_enabled: true, points_award: '10' }, userId)).resolves.toMatchObject({ points_award: '10' });
    expect(update).toHaveBeenCalledExactlyOnceWith({ where: { id: programId }, data: { reward_enabled: true, points_award: 10n } });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'daily_check_in.program.update' }));
  });

  it('reads only the authenticated member account under the currently active loyalty program', async () => {
    const activeTiers = [{ id: 'tier', code: 'FIXTURE', name: 'Fixture tier' }];
    const findProgram = vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ id: programId, fromDigitalLoyaltyTiersProgramId: activeTiers });
    const findAccount = vi.fn().mockResolvedValue({ balance_points: 50n, fromDigitalLoyaltyTransactionsAccountId: [{ points_delta: 50n }] });
    const { service } = subject({ digitalLoyaltyPrograms: { findFirst: findProgram }, digitalLoyaltyAccounts: { findUnique: findAccount } });
    await expect(service.loyalty(userId)).resolves.toMatchObject({ available: false, account: null, tiers: [] });
    expect(findAccount).not.toHaveBeenCalled();
    await expect(service.loyalty(userId)).resolves.toMatchObject({
      available: true, tiers: activeTiers, account: { balance_points: '50', fromDigitalLoyaltyTransactionsAccountId: [{ points_delta: '50' }] },
    });
    expect(findProgram).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ status: 'active' }),
      select: expect.objectContaining({ fromDigitalLoyaltyTiersProgramId: expect.objectContaining({ where: { status: 'active' } }) }),
    }));
    expect(findAccount).toHaveBeenCalledWith(expect.objectContaining({ where: { program_id_user_id: { program_id: programId, user_id: userId } } }));
  });
});

describe('MembershipsService replay and duplicate handling', () => {
  it('returns the concurrent referral code without writing a second audit event', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'code', code: 'EXISTING', user_id: userId });
    const create = vi.fn().mockRejectedValueOnce(uniqueConflict());
    const { service, audit } = subject({ identityReferralCodes: { findUnique, create } });

    await expect(service.referralCode(userId)).resolves.toMatchObject({ code: 'EXISTING', share_path: '/auth/register?ref=EXISTING' });
    expect(findUnique).toHaveBeenLastCalledWith({ where: { user_id: userId } });
    expect(create).toHaveBeenCalledTimes(1);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('reports a concurrent duplicate referral attribution as a conflict', async () => {
    const create = vi.fn().mockRejectedValueOnce(uniqueConflict());
    const { service, audit } = subject({
      identityReferralCodes: { findFirst: vi.fn().mockResolvedValue({ id: 'code', user_id: inviterId }) },
      identityReferrals: { findUnique: vi.fn().mockResolvedValue(null), create },
    });

    await expect(service.attributeReferral(userId, { code: 'REFERENCE' })).rejects.toBeInstanceOf(ConflictException);
    expect(create).toHaveBeenCalledTimes(1);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('blocks disabled and self-referral operations before creating a referral', async () => {
    const flag = vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ id: 'flag' });
    const findCode = vi.fn().mockResolvedValue({ id: 'own-code', user_id: userId });
    const create = vi.fn();
    const { service, audit } = subject({
      systemFeatureFlags: { findFirst: flag },
      identityReferralCodes: { findFirst: findCode },
      identityReferrals: { findUnique: vi.fn().mockResolvedValue(null), create },
    });
    await expect(service.attributeReferral(userId, { code: 'REFERENCE' })).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(findCode).not.toHaveBeenCalled();
    await expect(service.attributeReferral(userId, { code: 'REFERENCE' })).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('attributes an active code once and audits the invitee without issuing a reward', async () => {
    const findUnique = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'attributed' });
    const create = vi.fn().mockResolvedValue({ id: 'attributed', status: 'pending' });
    const { service, audit } = subject({
      identityReferralCodes: { findFirst: vi.fn().mockResolvedValue({ id: 'code', user_id: inviterId }) },
      identityReferrals: { findUnique, create },
    });
    await expect(service.attributeReferral(userId, { code: 'REFERENCE' }, 'request', 'correlation'))
      .resolves.toEqual({ id: 'attributed', status: 'pending', rewards_issued: false });
    await expect(service.attributeReferral(userId, { code: 'REFERENCE' })).rejects.toBeInstanceOf(ConflictException);
    expect(findUnique).toHaveBeenLastCalledWith({ where: { invitee_user_id: userId }, select: { id: true } });
    expect(create).toHaveBeenCalledExactlyOnceWith({ data: { referral_code_id: 'code', inviter_user_id: inviterId, invitee_user_id: userId, status: 'pending' } });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      actorUserId: userId, entityId: 'attributed', action: 'referral.attribute', requestId: 'request', correlationId: 'correlation',
    }));
  });

  it('replays a recorded check-in without starting a second points transaction', async () => {
    const transaction = vi.fn();
    const { service, audit } = subject({
      identityDailyCheckInPrograms: { findFirst: vi.fn().mockResolvedValue({ id: 'program', timezone: 'Asia/Bangkok' }) },
      identityDailyCheckIns: { findUnique: vi.fn().mockResolvedValue({ id: 'recorded', points_awarded: 0n }) },
      $transaction: transaction,
    });

    await expect(service.checkIn(userId)).resolves.toMatchObject({ id: 'recorded', points_awarded: '0', replayed: true });
    expect(transaction).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('records check-in with zero points when the existing loyalty account is suspended', async () => {
    const tx = {
      digitalLoyaltyAccounts: {
        upsert: vi.fn().mockResolvedValue({ id: 'suspended-account' }),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      digitalLoyaltyTransactions: { create: vi.fn() },
      identityDailyCheckIns: { create: vi.fn().mockResolvedValue({ id: 'recorded', points_awarded: 0n, status: 'recorded' }) },
    };
    const { service } = subject({
      identityDailyCheckInPrograms: { findFirst: vi.fn().mockResolvedValue({ id: 'check-in', timezone: 'Asia/Bangkok', reward_enabled: true, points_award: 10n }) },
      identityDailyCheckIns: { findUnique: vi.fn().mockResolvedValue(null) },
      digitalLoyaltyPrograms: { findFirst: vi.fn().mockResolvedValue({ id: 'loyalty' }) },
      $transaction: vi.fn(async (callback: (db: typeof tx) => Promise<unknown>) => callback(tx)),
    });

    await expect(service.checkIn(userId)).resolves.toMatchObject({ points_awarded: '0', status: 'recorded', replayed: false });
    expect(tx.digitalLoyaltyAccounts.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: {} }));
    expect(tx.digitalLoyaltyAccounts.updateMany).toHaveBeenCalledWith({ where: { id: 'suspended-account', status: 'active' }, data: { balance_points: { increment: 10n } } });
    expect(tx.digitalLoyaltyTransactions.create).not.toHaveBeenCalled();
  });

  it('records one check-in per Bangkok business day and only awards entitled points', async () => {
    const records = new Map<string, { id: string; points_awarded: bigint; status: string }>();
    const checkIns = {
      findUnique: vi.fn(async ({ where }: { where: { program_id_user_id_checkin_date: { checkin_date: Date } } }) =>
        records.get(where.program_id_user_id_checkin_date.checkin_date.toISOString()) ?? null),
      create: vi.fn(async ({ data }: { data: { checkin_date: Date; points_awarded: bigint; status: string } }) => {
        const key = data.checkin_date.toISOString();
        const record = { id: key, points_awarded: data.points_awarded, status: data.status };
        records.set(key, record);
        return record;
      }),
    };
    const program = { id: 'check-in', timezone: 'Asia/Bangkok', reward_enabled: false, points_award: 10n };
    const findLoyaltyProgram = vi.fn().mockResolvedValue({ id: 'loyalty' });
    const tx = {
      identityDailyCheckIns: checkIns,
      digitalLoyaltyAccounts: { upsert: vi.fn().mockResolvedValue({ id: 'account' }), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      digitalLoyaltyTransactions: { create: vi.fn().mockResolvedValue({ id: 'reward' }) },
    };
    const { service, audit } = subject({
      identityDailyCheckInPrograms: { findFirst: vi.fn().mockResolvedValue(program) },
      identityDailyCheckIns: checkIns,
      digitalLoyaltyPrograms: { findFirst: findLoyaltyProgram },
      $transaction: vi.fn(async (callback: (fixture: typeof tx) => Promise<unknown>) => callback(tx)),
    });

    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T16:59:59Z'));
      await expect(service.checkIn(userId)).resolves.toMatchObject({ status: 'recorded', points_awarded: '0', replayed: false });
      expect(findLoyaltyProgram).not.toHaveBeenCalled();
      await expect(service.checkIn(userId)).resolves.toMatchObject({ points_awarded: '0', replayed: true });

      program.reward_enabled = true;
      vi.setSystemTime(new Date('2026-01-01T17:00:00Z'));
      await expect(service.checkIn(userId)).resolves.toMatchObject({ status: 'awarded', points_awarded: '10', replayed: false });
      await expect(service.checkIn(userId)).resolves.toMatchObject({ points_awarded: '10', replayed: true });
      expect(Array.from(records.keys())).toEqual(['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z']);
      expect(tx.digitalLoyaltyTransactions.create).toHaveBeenCalledExactlyOnceWith({
        data: expect.objectContaining({ points_delta: 10n, idempotency_key: `check-in:check-in:${userId}:2026-01-02` }),
      });
      expect(audit.record).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
