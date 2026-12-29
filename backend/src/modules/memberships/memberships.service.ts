import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { featureFlagEnvironment } from '../../common/feature-flag-environment.js';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { businessDate, checkInPoints, configuredMinimumBalance, MANUAL_BALANCE_POINTS_POLICY, programIsActive, referralAttributionBlocker } from './membership-policy.js';

const uuid = z.string().uuid();
const code = z.string().trim().min(2).max(64).regex(/^[A-Za-z0-9_-]+$/u).transform((value) => value.toUpperCase());
const dateTime = z.string().datetime().nullable().optional();
const page = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'qualified', 'rejected', 'rewarded']).optional(),
}).strict();
const safeConfiguration = z.record(
  z.string().regex(/^[a-z][a-z0-9_]{0,63}$/u),
  z.union([
    z.string().trim().max(500),
    z.number().finite().transform((value) => value === 0 ? 0 : value),
    z.boolean(),
    z.array(z.string().trim().max(120)).max(30),
  ]),
);
const loyaltyProgramFields = z.object({
  code,
  name: z.string().trim().min(1).max(160),
  status: z.enum(['inactive', 'active', 'suspended']).default('inactive'),
  qualification_enabled: z.boolean().default(false),
  rewards_enabled: z.boolean().default(false),
  starts_at: dateTime,
  ends_at: dateTime,
});
const loyaltyProgramInput = loyaltyProgramFields.strict().superRefine((value, context) => {
  if (value.starts_at && value.ends_at && value.starts_at >= value.ends_at) context.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' });
});
const loyaltyProgramUpdate = loyaltyProgramFields.partial().strict().superRefine((value, context) => {
  if (value.starts_at && value.ends_at && value.starts_at >= value.ends_at) context.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' });
});
const qualificationRules = safeConfiguration.superRefine((value, context) => {
  if (value.policy === MANUAL_BALANCE_POINTS_POLICY && configuredMinimumBalance(value) === undefined) {
    context.addIssue({ code: 'custom', path: ['minimum_points'], message: 'Manual balance qualification requires a decimal BIGINT threshold and no additional rules' });
  }
});
const tierFields = z.object({
  code,
  name: z.string().trim().min(1).max(160),
  rank: z.number().int().min(1).max(1000),
  status: z.enum(['inactive', 'active', 'retired']).default('inactive'),
  qualification_rules: qualificationRules.default({}),
  benefits: safeConfiguration.default({}),
});
const tierInput = tierFields.strict();
const tierUpdate = tierFields.partial().strict();
const tierQualificationInput = z.object({ expected_current_tier_id: uuid.nullable() }).strict();
const referralInput = z.object({ code }).strict();
const checkInProgramFields = z.object({
  code,
  status: z.enum(['inactive', 'active', 'suspended']).default('inactive'),
  reward_enabled: z.boolean().default(false),
  points_award: z.string().regex(/^(0|[1-9]\d{0,17})$/u).default('0'),
  timezone: z.string().trim().min(1).max(100).default('UTC').refine((value) => {
    try { new Intl.DateTimeFormat('en', { timeZone: value }).format(); return true; } catch { return false; }
  }, 'Timezone must be a valid IANA timezone'),
  starts_at: dateTime,
  ends_at: dateTime,
});
const checkInProgramInput = checkInProgramFields.strict().superRefine((value, context) => {
  if (value.starts_at && value.ends_at && value.starts_at >= value.ends_at) context.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' });
  if (!value.reward_enabled && value.points_award !== '0') context.addIssue({ code: 'custom', path: ['points_award'], message: 'Points require rewards to be explicitly enabled' });
});
const checkInProgramUpdate = checkInProgramFields.partial().strict().superRefine((value, context) => {
  if (value.starts_at && value.ends_at && value.starts_at >= value.ends_at) context.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' });
  if (value.reward_enabled === false && value.points_award !== undefined && value.points_award !== '0') context.addIssue({ code: 'custom', path: ['points_award'], message: 'Disabled rewards must use zero points' });
});

const dates = (value: { starts_at?: string | null; ends_at?: string | null }) => ({
  ...(value.starts_at !== undefined ? { starts_at: value.starts_at ? new Date(value.starts_at) : null } : {}),
  ...(value.ends_at !== undefined ? { ends_at: value.ends_at ? new Date(value.ends_at) : null } : {}),
});
function validateUpdatedWindow(
  current: { starts_at: Date | null; ends_at: Date | null },
  patch: { starts_at?: Date | null; ends_at?: Date | null },
) {
  const startsAt = patch.starts_at === undefined ? current.starts_at : patch.starts_at;
  const endsAt = patch.ends_at === undefined ? current.ends_at : patch.ends_at;
  if (startsAt && endsAt && startsAt >= endsAt) throw new BadRequestException('End must follow start');
}
const pointsString = <T extends { balance_points?: bigint; points_delta?: bigint; points_awarded?: bigint; points_award?: bigint }>(value: T) => ({
  ...value,
  ...(value.balance_points !== undefined ? { balance_points: value.balance_points.toString() } : {}),
  ...(value.points_delta !== undefined ? { points_delta: value.points_delta.toString() } : {}),
  ...(value.points_awarded !== undefined ? { points_awarded: value.points_awarded.toString() } : {}),
  ...(value.points_award !== undefined ? { points_award: value.points_award.toString() } : {}),
});

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  private async featureEnabled(key: string): Promise<boolean> {
    const environment = featureFlagEnvironment();
    return Boolean(await this.prisma.systemFeatureFlags.findFirst({
      where: { key, environment, enabled: true, rollout_percent: 100 },
      select: { id: true },
    }));
  }

  private activeWindow(now = new Date()) {
    return {
      status: 'active' as const,
      AND: [
        { OR: [{ starts_at: null }, { starts_at: { lte: now } }] },
        { OR: [{ ends_at: null }, { ends_at: { gt: now } }] },
      ],
    };
  }

  async loyalty(userId: string) {
    const now = new Date();
    const program = await this.prisma.digitalLoyaltyPrograms.findFirst({
      where: this.activeWindow(now),
      orderBy: { created_at: 'asc' },
      select: {
        id: true, code: true, name: true, qualification_enabled: true, rewards_enabled: true, starts_at: true, ends_at: true,
        fromDigitalLoyaltyTiersProgramId: { where: { status: 'active' }, orderBy: { rank: 'asc' }, select: { id: true, code: true, name: true, rank: true, benefits: true } },
      },
    });
    if (!program) return { available: false, reason: 'loyalty_program_inactive', account: null, tiers: [] };
    const account = await this.prisma.digitalLoyaltyAccounts.findUnique({
      where: { program_id_user_id: { program_id: program.id, user_id: userId } },
      select: {
        id: true, balance_points: true, status: true, tier_progress: true, updated_at: true,
        relatedCurrentTierId: { select: { id: true, code: true, name: true, rank: true, benefits: true } },
        fromDigitalLoyaltyTierHistoryAccountId: { orderBy: { changed_at: 'desc' }, take: 25, select: { id: true, reason: true, changed_at: true, relatedOldTierId: { select: { code: true, name: true } }, relatedNewTierId: { select: { code: true, name: true } } } },
        fromDigitalLoyaltyTransactionsAccountId: { orderBy: { created_at: 'desc' }, take: 50, select: { id: true, entry_type: true, points_delta: true, reference_type: true, created_at: true } },
      },
    });
    const { fromDigitalLoyaltyTiersProgramId: tiers, ...programInfo } = program;
    return {
      available: true,
      program: programInfo,
      tiers,
      account: account ? {
        ...account,
        balance_points: account.balance_points.toString(),
        fromDigitalLoyaltyTransactionsAccountId: account.fromDigitalLoyaltyTransactionsAccountId.map(pointsString),
      } : null,
    };
  }

  async referrals(userId: string) {
    const [enabled, referralCode, invited, attributed] = await Promise.all([
      this.featureEnabled('REFERRAL_ENABLED'),
      this.prisma.identityReferralCodes.findUnique({ where: { user_id: userId }, select: { id: true, code: true, status: true, created_at: true } }),
      this.prisma.identityReferrals.findMany({ where: { inviter_user_id: userId }, orderBy: { created_at: 'desc' }, take: 100, select: { id: true, status: true, qualified_at: true, created_at: true } }),
      this.prisma.identityReferrals.findUnique({ where: { invitee_user_id: userId }, select: { id: true, status: true, qualified_at: true, created_at: true, relatedReferralCodeId: { select: { code: true } } } }),
    ]);
    return {
      enabled,
      rewards_enabled: false,
      code: referralCode ? { ...referralCode, share_path: `/auth/register?ref=${encodeURIComponent(referralCode.code)}` } : null,
      invited,
      attributed,
    };
  }

  async referralCode(userId: string, requestId?: string, correlationId?: string) {
    if (!(await this.featureEnabled('REFERRAL_ENABLED'))) throw new ServiceUnavailableException('Referral is disabled');
    const existing = await this.prisma.identityReferralCodes.findUnique({ where: { user_id: userId } });
    if (existing) return { ...existing, share_path: `/auth/register?ref=${encodeURIComponent(existing.code)}` };
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const generated = randomBytes(8).toString('base64url').replace(/[-_]/gu, '').slice(0, 10).toUpperCase();
      if (await this.prisma.identityReferralCodes.findUnique({ where: { code: generated }, select: { id: true } })) continue;
      let created;
      try {
        created = await this.prisma.identityReferralCodes.create({ data: { user_id: userId, code: generated, status: 'active' } });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
        const replay = await this.prisma.identityReferralCodes.findUnique({ where: { user_id: userId } });
        if (replay) return { ...replay, share_path: `/auth/register?ref=${encodeURIComponent(replay.code)}` };
        continue;
      }
      await this.audit.record({ actorUserId: userId, actorType: 'user', action: 'referral.code.create', entitySchema: 'identity', entityType: 'referral_codes', entityId: created.id, outcome: 'success', requestId, correlationId });
      return { ...created, share_path: `/auth/register?ref=${encodeURIComponent(created.code)}` };
    }
    throw new ConflictException('Unable to allocate a referral code');
  }

  async attributeReferral(userId: string, raw: unknown, requestId?: string, correlationId?: string) {
    if (!(await this.featureEnabled('REFERRAL_ENABLED'))) throw new ServiceUnavailableException('Referral is disabled');
    const input = referralInput.parse(raw);
    const referralCode = await this.prisma.identityReferralCodes.findFirst({ where: { code: input.code, status: 'active' }, select: { id: true, user_id: true } });
    if (!referralCode) throw new NotFoundException('Referral code not found');
    const existing = await this.prisma.identityReferrals.findUnique({ where: { invitee_user_id: userId }, select: { id: true } });
    const blocker = referralAttributionBlocker({ inviterUserId: referralCode.user_id, inviteeUserId: userId, alreadyAttributed: Boolean(existing) });
    if (blocker === 'self_referral') throw new BadRequestException('Self-referral is not allowed');
    if (blocker === 'already_attributed') throw new ConflictException('Referral was already attributed');
    let created;
    try {
      created = await this.prisma.identityReferrals.create({ data: { referral_code_id: referralCode.id, inviter_user_id: referralCode.user_id, invitee_user_id: userId, status: 'pending' } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Referral was already attributed');
      }
      throw error;
    }
    await this.audit.record({ actorUserId: userId, actorType: 'user', action: 'referral.attribute', entitySchema: 'identity', entityType: 'referrals', entityId: created.id, outcome: 'success', requestId, correlationId });
    return { id: created.id, status: created.status, rewards_issued: false };
  }

  async checkIns(userId: string) {
    const now = new Date();
    const program = await this.prisma.identityDailyCheckInPrograms.findFirst({ where: this.activeWindow(now), orderBy: { created_at: 'asc' } });
    const history = await this.prisma.identityDailyCheckIns.findMany({ where: { user_id: userId }, orderBy: { checkin_date: 'desc' }, take: 60, select: { id: true, program_id: true, checkin_date: true, points_awarded: true, status: true, created_at: true } });
    if (!program) return { available: false, reason: 'check_in_program_inactive', today: null, history: history.map(pointsString) };
    const today = businessDate(now, program.timezone);
    const current = await this.prisma.identityDailyCheckIns.findUnique({ where: { program_id_user_id_checkin_date: { program_id: program.id, user_id: userId, checkin_date: today } }, select: { id: true, checkin_date: true, points_awarded: true, status: true, created_at: true } });
    return { available: true, program: pointsString({ id: program.id, code: program.code, reward_enabled: program.reward_enabled, points_award: program.points_award, timezone: program.timezone, ends_at: program.ends_at }), today: current ? pointsString(current) : null, history: history.map(pointsString) };
  }

  async checkIn(userId: string, requestId?: string, correlationId?: string) {
    const now = new Date();
    const program = await this.prisma.identityDailyCheckInPrograms.findFirst({ where: this.activeWindow(now), orderBy: { created_at: 'asc' } });
    if (!program) throw new ServiceUnavailableException('Daily check-in is disabled');
    const today = businessDate(now, program.timezone);
    const existing = await this.prisma.identityDailyCheckIns.findUnique({ where: { program_id_user_id_checkin_date: { program_id: program.id, user_id: userId, checkin_date: today } } });
    if (existing) return { ...pointsString(existing), replayed: true };

    const loyaltyProgram = program.reward_enabled && program.points_award > 0n
      ? await this.prisma.digitalLoyaltyPrograms.findFirst({ where: { ...this.activeWindow(now), rewards_enabled: true }, orderBy: { created_at: 'asc' }, select: { id: true } })
      : null;
    const awarded = loyaltyProgram ? checkInPoints({ rewardEnabled: true, configuredPoints: program.points_award }) : 0n;
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const recordWithoutReward = () => tx.identityDailyCheckIns.create({ data: { program_id: program.id, user_id: userId, checkin_date: today, points_awarded: 0n, status: 'recorded' } });
        if (awarded === 0n || !loyaltyProgram) return recordWithoutReward();
        const account = await tx.digitalLoyaltyAccounts.upsert({
          where: { program_id_user_id: { program_id: loyaltyProgram.id, user_id: userId } },
          create: { program_id: loyaltyProgram.id, user_id: userId, balance_points: 0n, status: 'active' },
          update: {},
          select: { id: true },
        });
        const balance = await tx.digitalLoyaltyAccounts.updateMany({
          where: { id: account.id, status: 'active' },
          data: { balance_points: { increment: awarded } },
        });
        if (!balance.count) return recordWithoutReward();
        const transaction = await tx.digitalLoyaltyTransactions.create({ data: { account_id: account.id, entry_type: 'earn', points_delta: awarded, idempotency_key: `check-in:${program.id}:${userId}:${today.toISOString().slice(0, 10)}`, reference_type: 'daily_check_in', reference_id: program.id } });
        return tx.identityDailyCheckIns.create({ data: { program_id: program.id, user_id: userId, checkin_date: today, points_awarded: awarded, loyalty_transaction_id: transaction.id, status: 'awarded' } });
      });
      await this.audit.record({ actorUserId: userId, actorType: 'user', action: 'daily_check_in.record', entitySchema: 'identity', entityType: 'daily_check_ins', entityId: created.id, outcome: 'success', requestId, correlationId });
      return { ...pointsString(created), replayed: false };
    } catch (error) {
      const replay = await this.prisma.identityDailyCheckIns.findUnique({ where: { program_id_user_id_checkin_date: { program_id: program.id, user_id: userId, checkin_date: today } } });
      if (replay) return { ...pointsString(replay), replayed: true };
      throw error;
    }
  }

  async loyaltyPrograms() {
    const programs = await this.prisma.digitalLoyaltyPrograms.findMany({ orderBy: { created_at: 'desc' }, include: { fromDigitalLoyaltyTiersProgramId: { orderBy: { rank: 'asc' } }, _count: { select: { fromDigitalLoyaltyAccountsProgramId: true } } } });
    return programs;
  }

  private async ensureSingleActive(model: 'loyalty' | 'check-in', excludingId?: string) {
    const found = model === 'loyalty'
      ? await this.prisma.digitalLoyaltyPrograms.findFirst({ where: { status: 'active', ...(excludingId ? { id: { not: excludingId } } : {}) }, select: { id: true } })
      : await this.prisma.identityDailyCheckInPrograms.findFirst({ where: { status: 'active', ...(excludingId ? { id: { not: excludingId } } : {}) }, select: { id: true } });
    if (found) throw new ConflictException(`Another ${model} program is already active`);
  }

  async createLoyaltyProgram(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = loyaltyProgramInput.parse(raw);
    if (input.status === 'active') await this.ensureSingleActive('loyalty');
    const created = await this.prisma.digitalLoyaltyPrograms.create({ data: { ...input, ...dates(input) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'loyalty.program.create', entitySchema: 'digital', entityType: 'loyalty_programs', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateLoyaltyProgram(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id); const input = loyaltyProgramUpdate.parse(raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.digitalLoyaltyPrograms.findUnique({ where: { id } }); if (!before) throw new NotFoundException('Loyalty program not found');
    const window = dates(input);
    validateUpdatedWindow(before, window);
    if (input.status === 'active') await this.ensureSingleActive('loyalty', id);
    const updated = await this.prisma.digitalLoyaltyPrograms.update({ where: { id }, data: { ...input, ...window } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'loyalty.program.update', entitySchema: 'digital', entityType: 'loyalty_programs', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'configuration', before: { status: before.status, qualification_enabled: before.qualification_enabled, rewards_enabled: before.rewards_enabled }, after: { status: updated.status, qualification_enabled: updated.qualification_enabled, rewards_enabled: updated.rewards_enabled }, redactionClass: 'public' }] });
    return updated;
  }

  async createTier(programId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(programId); const input = tierInput.parse(raw);
    if (!await this.prisma.digitalLoyaltyPrograms.findUnique({ where: { id: programId }, select: { id: true } })) throw new NotFoundException('Loyalty program not found');
    const created = await this.prisma.digitalLoyaltyTiers.create({ data: { ...input, program_id: programId, qualification_rules: input.qualification_rules as Prisma.InputJsonObject, benefits: input.benefits as Prisma.InputJsonObject } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'loyalty.tier.create', entitySchema: 'digital', entityType: 'loyalty_tiers', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateTier(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = tierUpdate.parse(raw);
    const fields = Object.keys(input) as Array<keyof typeof input>;
    if (!fields.length) throw new BadRequestException('At least one field is required');

    try {
      return await this.prisma.$transaction(async (tx) => {
        const before = await tx.digitalLoyaltyTiers.findUnique({ where: { id } });
        if (!before) throw new NotFoundException('Loyalty tier not found');
        const changed = fields.filter((field) => !isDeepStrictEqual(input[field], before[field]));
        if (!changed.length) return before;

        const updated = await tx.digitalLoyaltyTiers.update({ where: { id }, data: input });
        const changes = changed.map((fieldName) => {
          const sensitive = fieldName === 'qualification_rules' || fieldName === 'benefits';
          return {
            fieldName,
            before: sensitive ? '[REDACTED]' : before[fieldName],
            after: sensitive ? '[REDACTED]' : updated[fieldName],
            redactionClass: sensitive ? 'sensitive' : 'public',
          };
        });
        await this.audit.record({
          actorUserId: actorId, actorType: 'user', action: 'loyalty.tier.update',
          entitySchema: 'digital', entityType: 'loyalty_tiers', entityId: id,
          outcome: 'success', requestId, correlationId, changes,
        }, tx);
        return updated;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Loyalty tier changed concurrently. Retry the update');
      }
      throw error;
    }
  }

  async tierHistory(accountId: string) {
    uuid.parse(accountId);
    return this.prisma.digitalLoyaltyTierHistory.findMany({ where: { account_id: accountId }, orderBy: { changed_at: 'desc' }, take: 200, include: { relatedOldTierId: { select: { code: true, name: true } }, relatedNewTierId: { select: { code: true, name: true } } } });
  }

  async previewTierQualification(accountId: string, tierId: string) {
    return this.readTierQualification(this.prisma, uuid.parse(accountId), uuid.parse(tierId));
  }

  async applyTierQualification(accountId: string, tierId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(accountId);
    uuid.parse(tierId);
    const { expected_current_tier_id } = tierQualificationInput.parse(raw);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
          SELECT account.id
          FROM digital.loyalty_accounts AS account
          JOIN digital.loyalty_programs AS program ON program.id = account.program_id
          JOIN digital.loyalty_tiers AS tier ON tier.program_id = program.id AND tier.id = ${tierId}::uuid
          WHERE account.id = ${accountId}::uuid
          FOR UPDATE OF account FOR SHARE OF program, tier`;
        const qualification = await this.readTierQualification(tx, accountId, tierId);
        if (!qualification.eligible) throw new ConflictException(`Loyalty tier qualification blocked: ${qualification.reason}`);
        if (qualification.currentTierId === tierId) return { ...qualification, changed: false };
        if (qualification.currentTierId !== expected_current_tier_id) throw new ConflictException('Loyalty tier changed. Refresh the qualification preview');

        await tx.digitalLoyaltyAccounts.update({ where: { id: accountId }, data: { current_tier_id: tierId } });
        await tx.digitalLoyaltyTierHistory.create({ data: {
          account_id: accountId, old_tier_id: qualification.currentTierId, new_tier_id: tierId, actor_user_id: actorId,
          reason: 'Manual minimum points qualification',
        } });
        await this.audit.record({
          actorUserId: actorId, actorType: 'user', action: 'loyalty.tier.qualify', entitySchema: 'digital', entityType: 'loyalty_accounts',
          entityId: accountId, outcome: 'success', requestId, correlationId,
          changes: [{ fieldName: 'current_tier_id', before: qualification.currentTierId, after: tierId }],
        }, tx);
        return { ...qualification, currentTierId: tierId, changed: true };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        const driverError = error.meta?.driverAdapterError as { cause?: { kind?: string } } | undefined;
        if (error.code === 'P2034' || (error.code === 'P2010' && driverError?.cause?.kind === 'TransactionWriteConflict')) {
          throw new ConflictException('Loyalty qualification changed concurrently. Refresh the qualification preview');
        }
      }
      throw error;
    }
  }

  private async readTierQualification(client: Pick<PrismaService, 'digitalLoyaltyAccounts' | 'digitalLoyaltyTiers'>, accountId: string, tierId: string) {
    const account = await client.digitalLoyaltyAccounts.findUnique({ where: { id: accountId }, select: {
      program_id: true, status: true, balance_points: true, current_tier_id: true,
      relatedProgramId: { select: { status: true, starts_at: true, ends_at: true, qualification_enabled: true } },
      relatedCurrentTierId: { select: { rank: true, program_id: true } },
    } });
    if (!account) throw new NotFoundException('Loyalty account not found');
    const tier = await client.digitalLoyaltyTiers.findFirst({ where: { id: tierId, program_id: account.program_id }, select: { rank: true, status: true, qualification_rules: true } });
    if (!tier) throw new NotFoundException('Loyalty tier not found in this program');

    const result = { accountId, currentTierId: account.current_tier_id, tierId };
    const blocked = (reason: string) => ({ ...result, eligible: false as const, reason });
    const program = account.relatedProgramId;
    if (!programIsActive({ status: program.status, startsAt: program.starts_at, endsAt: program.ends_at }, new Date())) return blocked('program_inactive');
    if (!program.qualification_enabled) return blocked('qualification_disabled');
    if (account.status !== 'active') return blocked('account_inactive');
    if (tier.status !== 'active') return blocked('tier_inactive');
    const minimum = configuredMinimumBalance(tier.qualification_rules);
    if (minimum === undefined) return blocked('unconfigured_policy');
    if (account.relatedCurrentTierId && account.relatedCurrentTierId.program_id !== account.program_id) return blocked('current_tier_program_mismatch');
    if (account.current_tier_id === tierId) return { ...result, eligible: true as const, reason: 'already_assigned' };
    if (account.relatedCurrentTierId && tier.rank <= account.relatedCurrentTierId.rank) return blocked('downgrade_not_allowed');
    if (account.balance_points < minimum) return blocked('insufficient_points');
    return { ...result, eligible: true as const, reason: 'qualified' };
  }

  async adminReferrals(raw: unknown) {
    const query = page.parse(raw);
    const where = query.status ? { status: query.status } : {};
    const [total, data] = await this.prisma.$transaction([
      this.prisma.identityReferrals.count({ where }),
      this.prisma.identityReferrals.findMany({ where, orderBy: { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, status: true, qualified_at: true, created_at: true, referral_code_id: true } }),
    ]);
    return { data, page: query.page, pageSize: query.pageSize, total, rewards_issued_by_api: false };
  }

  async checkInPrograms() {
    const data = await this.prisma.identityDailyCheckInPrograms.findMany({ orderBy: { created_at: 'desc' }, include: { _count: { select: { fromIdentityDailyCheckInsProgramId: true } } } });
    return data.map(pointsString);
  }

  async createCheckInProgram(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = checkInProgramInput.parse(raw);
    if (input.status === 'active') await this.ensureSingleActive('check-in');
    const { points_award, starts_at, ends_at, ...fields } = input;
    const created = await this.prisma.identityDailyCheckInPrograms.create({ data: { ...fields, points_award: BigInt(points_award), ...dates({ starts_at, ends_at }) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'daily_check_in.program.create', entitySchema: 'identity', entityType: 'daily_checkin_programs', entityId: created.id, outcome: 'success', requestId, correlationId });
    return pointsString(created);
  }

  async updateCheckInProgram(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id); const input = checkInProgramUpdate.parse(raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.identityDailyCheckInPrograms.findUnique({ where: { id } }); if (!before) throw new NotFoundException('Check-in program not found');
    const { points_award, starts_at, ends_at, ...fields } = input;
    const window = dates({ starts_at, ends_at });
    validateUpdatedWindow(before, window);
    const points = points_award === undefined ? before.points_award : BigInt(points_award);
    if ((fields.reward_enabled !== undefined || points_award !== undefined) &&
      (fields.reward_enabled ?? before.reward_enabled) === false && points > 0n) {
      throw new BadRequestException('Disabled rewards must use zero points');
    }
    if (input.status === 'active') await this.ensureSingleActive('check-in', id);
    const updated = await this.prisma.identityDailyCheckInPrograms.update({ where: { id }, data: { ...fields, ...(points_award !== undefined ? { points_award: points } : {}), ...window } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'daily_check_in.program.update', entitySchema: 'identity', entityType: 'daily_checkin_programs', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'configuration', before: { status: before.status, reward_enabled: before.reward_enabled, points_award: before.points_award.toString(), timezone: before.timezone }, after: { status: updated.status, reward_enabled: updated.reward_enabled, points_award: updated.points_award.toString(), timezone: updated.timezone }, redactionClass: 'public' }] });
    return pointsString(updated);
  }
}
