import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import type { AuditService } from '../audit/audit.service.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { configuredMinimumBalance } from './membership-policy.js';
import { MembershipsService } from './memberships.service.js';

const accountId = '00000000-0000-4000-8000-000000000001';
const tierId = '00000000-0000-4000-8000-000000000002';
const currentId = '00000000-0000-4000-8000-000000000003';
const actorId = '00000000-0000-4000-8000-000000000004';
const programId = '00000000-0000-4000-8000-000000000005';
const rule = { policy: 'manual_balance_points_v1', minimum_points: '9007199254740993' };
const currentTier = { id: currentId, program_id: programId, rank: 1 };
const program = { status: 'active', qualification_enabled: true, starts_at: null as Date | null, ends_at: null as Date | null };
const activeAccount = { status: 'active', program_id: programId, balance_points: 9007199254740993n, current_tier_id: currentId as string | null, relatedProgramId: program, relatedCurrentTierId: currentTier as typeof currentTier | null };
const activeTier = { id: tierId, program_id: programId, status: 'active', rank: 2, qualification_rules: rule as unknown };

function fixture(overrides: { account?: Partial<typeof activeAccount>; tier?: Partial<typeof activeTier>; auditFailure?: Error } = {}) {
  let account = { ...activeAccount, ...overrides.account };
  const tier = { ...activeTier, ...overrides.tier };
  let history: Array<Record<string, unknown>> = [];
  const $queryRaw = vi.fn();
  const update = vi.fn(async ({ data }: { data: { current_tier_id: string } }) => {
    account = { ...account, ...data, relatedCurrentTierId: tier };
    return account;
  });
  const create = vi.fn(async ({ data }: { data: Record<string, unknown> }) => { history.push(data); });
  const tx = {
    $queryRaw,
    digitalLoyaltyAccounts: { findUnique: vi.fn(async () => account), update },
    digitalLoyaltyTiers: { findFirst: vi.fn(async ({ where }: { where: { id: string; program_id: string } }) => where.id === tier.id && where.program_id === tier.program_id ? tier : null) },
    digitalLoyaltyTierHistory: { create },
  };
  const $transaction = vi.fn(async (execute: (arg: typeof tx) => unknown) => {
    const previous = account;
    const previousHistory = [...history];
    try { return await execute(tx); }
    catch (error) { account = previous; history = previousHistory; throw error; }
  });
  const audit = { record: vi.fn(async () => { if (overrides.auditFailure) throw overrides.auditFailure; }) };
  const service = new MembershipsService({ ...tx, $transaction } as unknown as PrismaService, audit as unknown as AuditService);
  return { service, tx, audit, history: () => history, state: () => account };
}

describe('configured loyalty minimum points', () => {
  it('has no fallback and preserves exact BIGINT thresholds', () => {
    expect(configuredMinimumBalance(rule)).toBe(9007199254740993n);
    expect(configuredMinimumBalance({ ...rule, minimum_points: '0' })).toBe(0n);
    for (const invalid of [{}, { ...rule, minimum_points: 1 }, { ...rule, minimum_points: '-1' }, { ...rule, minimum_points: '9223372036854775808' }, { ...rule, unsupported_condition: true }]) {
      expect(configuredMinimumBalance(invalid)).toBeUndefined();
    }
  });
});

describe('explicit one-account loyalty qualification', () => {
  it('previews eligibility without locking or modifying the account', async () => {
    const { service, tx, audit } = fixture();

    await expect(service.previewTierQualification(accountId, tierId)).resolves.toMatchObject({ eligible: true, reason: 'qualified', currentTierId: currentId, tierId });
    expect(tx.$queryRaw).not.toHaveBeenCalled();
    expect(tx.digitalLoyaltyAccounts.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it.each([
    { reason: 'qualification_disabled', account: { relatedProgramId: { ...program, qualification_enabled: false } } },
    { reason: 'program_inactive', account: { relatedProgramId: { ...program, ends_at: new Date(0) } } },
    { reason: 'account_inactive', account: { status: 'suspended' } },
    { reason: 'tier_inactive', tier: { status: 'retired' } },
    { reason: 'unconfigured_policy', tier: { qualification_rules: { minimum_points: '10' } } },
    { reason: 'insufficient_points', account: { balance_points: 9007199254740992n } },
    { reason: 'downgrade_not_allowed', tier: { rank: 1 } },
  ])('previews and rejects $reason without assigning a tier', async ({ reason, ...overrides }) => {
    const { service, tx } = fixture(overrides);

    await expect(service.previewTierQualification(accountId, tierId)).resolves.toMatchObject({ eligible: false, reason });
    await expect(service.applyTierQualification(accountId, tierId, { expected_current_tier_id: currentId }, actorId)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.digitalLoyaltyAccounts.update).not.toHaveBeenCalled();
    expect(tx.digitalLoyaltyTierHistory.create).not.toHaveBeenCalled();
  });

  it('does not resolve a tier in a different program', async () => {
    const { service } = fixture({ tier: { program_id: 'different-program' } });

    await expect(service.previewTierQualification(accountId, tierId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps a raw transaction conflict and preserves unrelated raw database errors', async () => {
    const { service, tx } = fixture();
    const error = (kind: string) => new Prisma.PrismaClientKnownRequestError('Fixture raw error', {
      code: 'P2010', clientVersion: 'fixture', meta: { driverAdapterError: { cause: { kind } } },
    });
    const otherError = error('TableDoesNotExist');
    tx.$queryRaw.mockRejectedValueOnce(error('TransactionWriteConflict')).mockRejectedValueOnce(otherError);

    await expect(service.applyTierQualification(accountId, tierId, { expected_current_tier_id: currentId }, actorId)).rejects.toBeInstanceOf(ConflictException);
    await expect(service.applyTierQualification(accountId, tierId, { expected_current_tier_id: currentId }, actorId)).rejects.toBe(otherError);
    expect(tx.digitalLoyaltyAccounts.update).not.toHaveBeenCalled();
  });

  it('assigns after an explicit request, records the actor and replays without another change', async () => {
    const { service, tx, audit, history, state } = fixture({ account: { current_tier_id: null, relatedCurrentTierId: null } });
    const input = { expected_current_tier_id: null };

    await expect(service.applyTierQualification(accountId, tierId, input, actorId)).resolves.toMatchObject({ tierId, currentTierId: tierId, changed: true });
    await expect(service.applyTierQualification(accountId, tierId, input, actorId)).resolves.toMatchObject({ tierId, currentTierId: tierId, changed: false });
    expect(state().balance_points).toBe(activeAccount.balance_points);
    expect(tx.$queryRaw.mock.calls[0]?.[0].join('')).toContain('FOR UPDATE OF account FOR SHARE OF program, tier');
    expect(tx.digitalLoyaltyAccounts.update).toHaveBeenCalledExactlyOnceWith({ where: { id: accountId }, data: { current_tier_id: tierId } });
    expect(history()).toEqual([expect.objectContaining({ account_id: accountId, old_tier_id: null, new_tier_id: tierId, actor_user_id: actorId })]);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ actorUserId: actorId, actorType: 'user', action: 'loyalty.tier.qualify', entityId: accountId }), tx);
  });

  it('rejects stale expected tier and rolls back assignment and history if audit fails', async () => {
    const failure = new Error('Fixture audit persistence failed');
    const { service, tx, history, state } = fixture({ auditFailure: failure });

    await expect(service.applyTierQualification(accountId, tierId, { expected_current_tier_id: null }, actorId)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.digitalLoyaltyAccounts.update).not.toHaveBeenCalled();
    await expect(service.applyTierQualification(accountId, tierId, { expected_current_tier_id: currentId }, actorId)).rejects.toBe(failure);
    expect(state().current_tier_id).toBe(currentId);
    expect(history()).toEqual([]);
  });
});
