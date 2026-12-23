import { Module } from '@nestjs/common';

// Worker runtime stays separate; queue processors are deferred until separately authorized.
@Module({})
export class WorkerModule {}
