import { Module } from '@nestjs/common';
import { setImmediate } from 'node:timers/promises';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { environmentSchema } from './config/environment.schema.js';
import type { AppEnvironment } from './config/environment.schema.js';
import { RexzyReadClient } from './modules/integration/rexzy-read-client.js';
import { LOCAL_WORKER_HEALTH, REXZY_GAME_BALANCE, SCHEDULED_READS, ScheduledReadWorker } from './workers/scheduled-read.worker.js';
import type { ScheduledRead } from './workers/scheduled-read.worker.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: (config) => environmentSchema.parse(config) }),
  ],
  providers: [
    { provide: RexzyReadClient, inject: [ConfigService], useFactory: (config: ConfigService) => new RexzyReadClient(config) },
    {
      provide: SCHEDULED_READS,
      inject: [ConfigService, RexzyReadClient],
      useFactory: (config: ConfigService<AppEnvironment, true>, rexzy: RexzyReadClient): readonly ScheduledRead[] => {
        const reads: ScheduledRead[] = [{
          key: LOCAL_WORKER_HEALTH,
          repeat: { every: config.get('WORKER_LOCAL_HEALTH_INTERVAL_SECONDS', { infer: true }) * 1000 },
          timeoutMs: 2000,
          async run(signal) {
            await setImmediate(undefined, { signal });
          },
        }];
        if (config.get('WORKER_REXZY_BALANCE_ENABLED', { infer: true })) {
          reads.push({
            key: REXZY_GAME_BALANCE,
            repeat: { every: config.get('WORKER_REXZY_BALANCE_INTERVAL_SECONDS', { infer: true }) * 1000 },
            timeoutMs: 30_000,
            async run(signal) {
              await rexzy.balance('game-topup', signal);
            },
          });
        }
        return reads;
      },
    },
    ScheduledReadWorker,
  ],
})
export class WorkerModule {}
