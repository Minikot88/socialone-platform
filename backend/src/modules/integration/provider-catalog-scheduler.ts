import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Prisma, SystemScheduledJobs } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

const jobType = 'provider_catalog_snapshot';
const leaseMs = 20 * 60_000;
const defaultInterval = 43_200;
const interval = z.number().int().min(3600).max(604_800).multipleOf(60);
const revision = z.string().uuid();
const nonnegative = z.number().int().nonnegative();
export const scheduledCatalogProviders = ['rexzy', 'ads4u'] as const;
export type ScheduledCatalogProvider = typeof scheduledCatalogProviders[number];
type Provider = ScheduledCatalogProvider | 'byshop';

export const catalogSyncEdit = z.object({ expected_revision: revision.nullable(), enabled: z.boolean(), interval_seconds: interval }).strict();
export const catalogSyncRequest = z.object({ expected_revision: revision.nullable(), data_type: z.literal('catalog') }).strict();
const executionResult = z.object({
  requests: nonnegative.nullable(), changed_records: nonnegative.nullable(), failed_records: nonnegative.nullable(),
  status: z.enum(['succeeded', 'failed']), error_code: z.string().regex(/^[a-zA-Z0-9_]{1,80}$/u).nullable(),
}).strict();
export type CatalogSyncResult = z.infer<typeof executionResult>;
const jobPayload = z.object({
  revision, interval_seconds: interval, manual: z.boolean(),
  lease: z.object({ id: revision, until: z.string().datetime() }).strict().nullable(),
  last_result: executionResult.nullable(),
}).strict();
type Payload = z.infer<typeof jobPayload>;
type Actor = { user: { id: string }; requestId?: string; correlationId?: string };

const jobKey = (provider: ScheduledCatalogProvider) => `provider-catalog-${provider}`;
const scheduleValue = (seconds: number) => `interval-seconds:${seconds}`;

export function catalogSyncPolicy(provider: Provider) {
  if (provider === 'byshop') return null;
  const data_types = provider === 'rexzy'
    ? ['products', 'categories', 'packages', 'costs', 'media_references', 'input_contracts']
    : ['services', 'categories', 'rates', 'service_options'];
  return { data_type: 'catalog' as const, interval_seconds: defaultInterval, data_types };
}

export function calculateCatalogSchedule(now: Date, enabled: boolean, seconds: number) {
  return enabled ? new Date(now.getTime() + seconds * 1000) : null;
}

export function catalogSyncClaimable(now: Date, due: Date | null, leaseUntil: Date | null) {
  return due !== null && due <= now && (leaseUntil === null || leaseUntil <= now);
}

function payloadFor(row: SystemScheduledJobs): Payload {
  const parsed = jobPayload.safeParse(row.payload);
  if (row.job_type !== jobType || !parsed.success || row.schedule !== scheduleValue(parsed.data.interval_seconds)) {
    throw new ConflictException('Stored catalog schedule could not be verified');
  }
  return parsed.data;
}

const expected = (row: SystemScheduledJobs, payload: Payload) => ({
  id: row.id, job_type: jobType, payload: { path: ['revision'], equals: payload.revision },
});

@Injectable()
export class ProviderCatalogScheduler {
  constructor(private readonly db: PrismaService, private readonly config: ConfigService, private readonly audit: AuditService) {}

  private controlEnabled() {
    return this.config.get<string>('NODE_ENV') === 'development' && this.config.get<boolean>('CATALOG_SYNC_CONTROL_ENABLED') === true;
  }

  async status(provider: Provider) {
    const policy = catalogSyncPolicy(provider);
    if (provider === 'byshop') return { provider, control_enabled: false, policy, schedule: null, last_successful_sync: null };
    const [row, lastSuccess] = await Promise.all([
      this.db.systemScheduledJobs.findUnique({ where: { job_key: jobKey(provider) } }),
      this.db.integrationProviderSyncRuns.findFirst({
        where: { sync_type: 'catalog', status: 'succeeded', complete_snapshot: true, relatedProviderAccountId: {
          account_code: 'development-read-only', environment: 'production', read_enabled: true,
          live_order_enabled: false, relatedProviderId: { code: provider },
        } },
        orderBy: [{ finished_at: 'desc' }, { id: 'desc' }], select: { id: true, finished_at: true, items_seen: true },
      }),
    ]);
    return { provider, control_enabled: this.controlEnabled(), policy, schedule: this.project(row), last_successful_sync: lastSuccess };
  }

  private project(row: SystemScheduledJobs | null) {
    const payload = row ? payloadFor(row) : null;
    const leased = payload?.lease ? new Date(payload.lease.until) > new Date() : false;
    const state = leased ? 'running' : payload?.lease ? 'interrupted' : payload?.manual ? 'queued' : 'idle';
    return { revision: payload?.revision ?? null, enabled: row?.enabled ?? false,
      interval_seconds: payload?.interval_seconds ?? defaultInterval,
      next_scheduled_sync: row?.enabled && !payload?.manual && !payload?.lease ? row.next_run_at : null,
      lease_expires_at: payload?.lease?.until ?? null,
      state, last_run_at: row?.last_run_at ?? null, last_result: payload?.last_result ?? null };
  }

  async change(provider: Provider, input: z.infer<typeof catalogSyncEdit> | z.infer<typeof catalogSyncRequest>, actor: Actor) {
    if (provider === 'byshop' || !this.controlEnabled()) throw new ServiceUnavailableException('Provider catalog sync controls are disabled');
    const manual = 'data_type' in input;
    return this.db.$transaction(async tx => {
      const row = await tx.systemScheduledJobs.findUnique({ where: { job_key: jobKey(provider) } });
      const prior = row ? payloadFor(row) : null;
      if ((prior?.revision ?? null) !== input.expected_revision) throw new ConflictException('Catalog schedule changed. Reload and retry.');
      const now = new Date();
      if (prior?.lease && new Date(prior.lease.until) > now) throw new ConflictException('Catalog sync is running');
      if (prior?.manual && !prior.lease && manual) return this.project(row);
      const enabled = manual ? row?.enabled ?? false : input.enabled;
      const seconds = manual ? prior?.interval_seconds ?? defaultInterval : input.interval_seconds;
      const payload: Payload = { revision: randomUUID(), interval_seconds: seconds, manual, lease: null, last_result: prior?.last_result ?? null };
      const data = { enabled, schedule: scheduleValue(seconds), next_run_at: manual ? now : calculateCatalogSchedule(now, enabled, seconds), payload };
      if (row && prior) await this.replace(tx, row, prior, data);
      else {
        const created = await tx.systemScheduledJobs.createMany({ data: { job_key: jobKey(provider), job_type: jobType, ...data }, skipDuplicates: true });
        if (created.count !== 1) throw new ConflictException('Catalog schedule changed. Reload and retry.');
      }
      const current = await tx.systemScheduledJobs.findUniqueOrThrow({ where: { job_key: jobKey(provider) } });
      await this.audit.record({ actorUserId: actor.user.id, actorType: 'user', entityType: 'scheduled_jobs', entitySchema: 'system',
        entityId: current.id, outcome: 'success', action: manual ? 'provider.catalog_sync.request' : 'provider.catalog_sync.configure',
        requestId: actor.requestId, correlationId: actor.correlationId,
        changes: [{ fieldName: 'schedule', before: this.project(row), after: this.project(current) }] }, tx);
      return this.project(current);
    });
  }

  async claim(provider: ScheduledCatalogProvider, now = new Date()) {
    const row = await this.db.systemScheduledJobs.findUnique({ where: { job_key: jobKey(provider) } });
    if (!row) return null;
    const prior = payloadFor(row);
    if ((!row.enabled && !prior.manual) || !catalogSyncClaimable(now, row.next_run_at, prior.lease && new Date(prior.lease.until))) return null;
    const lease = { id: randomUUID(), until: new Date(now.getTime() + leaseMs).toISOString() };
    const claimed = await this.db.systemScheduledJobs.updateMany({ where: expected(row, prior),
      data: { payload: { ...prior, lease, revision: randomUUID() } } });
    return claimed.count === 1 ? lease.id : null;
  }

  async finish(provider: ScheduledCatalogProvider, leaseId: string, result: CatalogSyncResult, now = new Date()) {
    const row = await this.db.systemScheduledJobs.findUnique({ where: { job_key: jobKey(provider) } });
    if (!row) throw new ConflictException('Catalog sync lease was lost');
    const prior = payloadFor(row);
    if (prior.lease?.id !== leaseId) throw new ConflictException('Catalog sync lease was lost');
    await this.replace(this.db, row, prior, {
      payload: { ...prior, lease: null, manual: false, revision: randomUUID(), last_result: executionResult.parse(result) },
      last_run_at: now, next_run_at: calculateCatalogSchedule(now, row.enabled, prior.interval_seconds),
    });
  }

  private async replace(tx: Prisma.TransactionClient, row: SystemScheduledJobs, prior: Payload, data: Prisma.SystemScheduledJobsUpdateManyMutationInput) {
    const changed = await tx.systemScheduledJobs.updateMany({ where: expected(row, prior), data });
    if (changed.count !== 1) throw new ConflictException('Catalog schedule changed. Reload and retry.');
  }
}
