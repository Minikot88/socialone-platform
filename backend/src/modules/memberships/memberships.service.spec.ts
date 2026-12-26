import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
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
});
