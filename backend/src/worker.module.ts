import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { environmentSchema } from './config/environment.schema.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';

// Worker runtime stays separate; queue processors are deferred until separately authorized.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: (config) => environmentSchema.parse(config) }),
    DatabaseModule,
  ],
})
export class WorkerModule {}
