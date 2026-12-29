import { setTimeout as delay } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, UnrecoverableError, Worker } from 'bullmq';
import type { Job, RepeatOptions } from 'bullmq';
import type { AppEnvironment } from '../config/environment.schema.js';

export const SCHEDULED_READS = Symbol('SCHEDULED_READS');
export const SCHEDULED_READ_QUEUE = 'scheduled-reads';
export const LOCAL_WORKER_HEALTH = 'local-worker-health';
export const REXZY_GAME_BALANCE = 'rexzy-game-balance';
const manualHealthCheck = 'manual-local-worker-health';

export interface ScheduledRead {
  key: string;
  repeat: RepeatOptions;
  timeoutMs: number;
  run(signal: AbortSignal): Promise<void>;
}

export class RetryableScheduledReadError extends Error {}

function loopbackConnection(value: string | undefined) {
  const url = URL.parse(value ?? '');
  if (url?.protocol !== 'redis:' || url.hostname !== '127.0.0.1' ||
    !['', '/', '/0'].includes(url.pathname) || url.search || url.hash || url.port === '0') {
    throw new Error('Scheduled reads require a loopback Redis URL on database zero');
  }
  try {
    return {
      host: '127.0.0.1',
      port: Number(url.port || '6379'),
      username: url.username ? decodeURIComponent(url.username) : undefined,
      password: url.password ? decodeURIComponent(url.password) : undefined,
      connectTimeout: 1500,
    };
  } catch {
    throw new Error('The scheduled-read Redis URL has invalid credentials encoding');
  }
}

function boundedQueueConnection(connection: ReturnType<typeof loopbackConnection>) {
  return {
    ...connection,
    maxRetriesPerRequest: 1,
    commandTimeout: 2500,
    retryStrategy: (attempt: number) => attempt <= 2 ? 200 : null,
  };
}

export async function requestLocalWorkerHealth(environment: AppEnvironment): Promise<void> {
  if (!environment.WORKER_SCHEDULED_READS_ENABLED || environment.NODE_ENV === 'production') {
    throw new Error('Local worker health requires an enabled scheduled-read worker');
  }
  const queue = new Queue(SCHEDULED_READ_QUEUE, {
    prefix: environment.WORKER_SCHEDULED_READS_PREFIX,
    connection: boundedQueueConnection(loopbackConnection(environment.REDIS_URL)),
    defaultJobOptions: { attempts: 2, backoff: { type: 'fixed', delay: 1000 } },
    skipMetasUpdate: true,
  });
  queue.on('error', () => undefined);
  const deadline = new AbortController();
  const check = async () => {
    await queue.waitUntilReady();
    deadline.signal.throwIfAborted();
    const job = await queue.add(LOCAL_WORKER_HEALTH, {}, { deduplication: { id: manualHealthCheck } });
    for (;;) {
      deadline.signal.throwIfAborted();
      const state = await job.getState();
      if (state === 'completed') return;
      if (state === 'failed' || state === 'unknown') throw new Error('Local worker health job unavailable');
      await delay(100, undefined, { signal: deadline.signal });
    }
  };
  try {
    await Promise.race([check(), delay(10_000, undefined, { signal: deadline.signal }).then(() => {
      throw new Error('Local worker health deadline exceeded');
    })]);
  } catch {
    throw new Error('Local worker health check failed');
  } finally {
    deadline.abort();
    await queue.close();
  }
}

@Injectable()
export class ScheduledReadWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ScheduledReadWorker.name);
  private readonly shutdown = new AbortController();
  private worker?: Worker<unknown, string>;
  private providerQueue?: Queue;

  constructor(
    @Inject(ConfigService) private readonly config: ConfigService<AppEnvironment, true>,
    @Inject(SCHEDULED_READS) private readonly reads: readonly ScheduledRead[],
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.get('WORKER_SCHEDULED_READS_ENABLED', { infer: true })) return;
    if (this.config.get('NODE_ENV', { infer: true }) === 'production') {
      throw new Error('Scheduled reads are restricted to local development and test');
    }
    const connection = loopbackConnection(this.config.get('REDIS_URL', { infer: true }));
    if (!this.reads.length) return;

    const definitions = new Map(this.reads.map((read) => [read.key, read]));
    if (definitions.size !== this.reads.length || this.reads.some(({ key, timeoutMs }) =>
      !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(key) || !Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 30_000)) {
      throw new Error('Scheduled reads require unique keys and a bounded deadline');
    }

    const prefix = this.config.get('WORKER_SCHEDULED_READS_PREFIX', { infer: true });
    const providerEnabled = definitions.has(REXZY_GAME_BALANCE);
    const producerConnection = boundedQueueConnection(connection);
    const queue = new Queue(SCHEDULED_READ_QUEUE, {
      prefix,
      connection: providerEnabled ? { ...producerConnection, retryStrategy: (attempt) => Math.min(200 * attempt, 3000) } : producerConnection,
      defaultJobOptions: { attempts: 2, backoff: { type: 'fixed', delay: 1000 } },
    });
    queue.on('error', () => this.logger.warn('Scheduled-read queue startup connection failed'));
    const readiness = new AbortController();
    const readinessDeadline = delay(5000, undefined, { signal: readiness.signal }).then(() => {
      throw new Error('Redis readiness deadline exceeded');
    });
    try {
      await Promise.race([queue.waitUntilReady(), readinessDeadline]);
      const worker = new Worker<unknown, string>(SCHEDULED_READ_QUEUE,
        (job, _token, signal) => this.processRead(definitions, job, signal), {
          prefix,
          connection: { ...connection, retryStrategy: (attempt) => Math.min(200 * attempt, 3000) },
          autorun: false,
          concurrency: 1,
          maxStartedAttempts: 2,
          maxStalledCount: 1,
          removeOnComplete: { age: 86_400, count: 100 },
          removeOnFail: { age: 604_800, count: 100 },
        });
      this.worker = worker;
      let unavailable = false;
      worker.on('error', () => {
        if (!unavailable) this.logger.warn('Scheduled-read worker encountered a queue error');
        unavailable = true;
      });
      worker.on('ready', () => { unavailable = false; });

      await Promise.race([worker.waitUntilReady(), readinessDeadline]);
      readiness.abort();
      await queue.setGlobalConcurrency(1);
      if (!providerEnabled) await queue.removeJobScheduler(REXZY_GAME_BALANCE);
      for (const read of this.reads) await queue.upsertJobScheduler(read.key, read.repeat, { name: read.key, data: {} });
      if (providerEnabled) this.providerQueue = queue;
      else await queue.close();
      void worker.run().catch(() => this.logger.error('Scheduled-read worker exited unexpectedly'));
    } catch {
      await Promise.allSettled([this.onModuleDestroy(), queue.close()]);
      throw new Error('Scheduled-read queue bootstrap failed');
    } finally {
      readiness.abort();
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.shutdown.abort();
    await Promise.all([this.worker?.close(true), this.providerQueue?.close()]);
  }

  private async isCurrentProviderSchedule(read: ScheduledRead, job: Job<unknown, string>): Promise<boolean> {
    if (!this.providerQueue || !job.id) return false;
    const [scheduler, storedJob] = await Promise.all([
      this.providerQueue.getJobScheduler(read.key),
      this.providerQueue.getJob(job.id),
    ]);
    return scheduler?.name === read.key && scheduler.every === read.repeat.every && scheduler.next !== undefined &&
      storedJob?.nextRepeatableJobId === `repeat:${read.key}:${scheduler.next}`;
  }

  private async processRead(definitions: ReadonlyMap<string, ScheduledRead>, job: Job<unknown, string>, signal?: AbortSignal): Promise<string> {
    const read = definitions.get(job.name);
    const isManualHealth = job.name === LOCAL_WORKER_HEALTH && job.repeatJobKey === undefined &&
      job.deduplicationId === manualHealthCheck;
    if (!read || (job.repeatJobKey !== read.key && !isManualHealth) || !job.data || typeof job.data !== 'object' ||
      Array.isArray(job.data) || Object.keys(job.data).length) {
      throw new UnrecoverableError('Scheduled read is not authorized');
    }
    if (read.key === REXZY_GAME_BALANCE && !(await this.isCurrentProviderSchedule(read, job))) {
      throw new UnrecoverableError('Scheduled read is not authorized');
    }

    const deadline = AbortSignal.timeout(read.timeoutMs);
    const shutdownSignals = [deadline, this.shutdown.signal];
    const execution = AbortSignal.any(signal ? [...shutdownSignals, signal] : shutdownSignals);
    let retryable: boolean;
    try {
      execution.throwIfAborted();
      await read.run(execution);
      execution.throwIfAborted();
      return 'completed';
    } catch (error) {
      retryable = error instanceof RetryableScheduledReadError;
    }
    if (this.shutdown.signal.aborted || signal?.aborted) throw new Error('Scheduled read interrupted');
    if (deadline.aborted) throw new Error('Scheduled read deadline exceeded');
    if (retryable) throw new Error('Scheduled read transient failure');
    throw new UnrecoverableError('Scheduled read failed');
  }
}
