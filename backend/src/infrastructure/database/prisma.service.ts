import { readFileSync } from 'node:fs';
import { Injectable } from '@nestjs/common';
import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { environmentSchema } from '../../config/environment.schema.js';

function createAdapter() {
  const environment = environmentSchema.parse(process.env);
  const endpoint = new URL(environment.DATABASE_URL);
  const ssl = environment.DATABASE_SSL_MODE === 'verify-full'
    ? {
        ca: readFileSync(environment.DATABASE_CA_CERT_PATH!, 'utf8'),
        rejectUnauthorized: true,
        servername: endpoint.hostname,
      }
    : false;

  return new PrismaPg({
    connectionString: environment.DATABASE_URL,
    ssl,
    max: environment.DATABASE_POOL_MAX,
    connectionTimeoutMillis: environment.DATABASE_CONNECTION_TIMEOUT_MS,
    query_timeout: environment.DATABASE_QUERY_TIMEOUT_MS,
    statement_timeout: environment.DATABASE_QUERY_TIMEOUT_MS,
    application_name: 'socialone-api',
  });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: createAdapter() });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch {
      throw new Error('Database connection failed; connection details redacted');
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  async isHealthy(): Promise<boolean> {
    try {
      const result = await this.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
      return result[0]?.ok === 1;
    } catch {
      return false;
    }
  }
}
