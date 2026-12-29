import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { NestFactory } from '@nestjs/core';
import { environmentSchema } from './config/environment.schema.js';
import { requestLocalWorkerHealth } from './workers/scheduled-read.worker.js';

const args = process.argv.slice(2);
const healthCheck = args.length === 1 && args[0] === '--health-check';
if (args.length && !healthCheck) throw new Error('Usage: node dist/worker.js [--health-check]');

if (healthCheck) {
  if (existsSync('.env')) loadEnvFile();
  const parsed = environmentSchema.safeParse(process.env);
  if (!parsed.success) throw new Error('Invalid local worker configuration');
  await requestLocalWorkerHealth(parsed.data);
  console.log('Local worker health passed');
} else {
  const { WorkerModule } = await import('./worker.module.js');
  const worker = await NestFactory.createApplicationContext(WorkerModule, { logger: ['error', 'warn', 'log'] });
  worker.enableShutdownHooks();
}
