import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

describe('API foundation health endpoint', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { AppModule } = await import('../app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ isHealthy: async () => true })
      .compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(async () => { await app?.close(); vi.unstubAllEnvs(); });
  it('serves a valid health response without a database connection', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'socialone-api' });
    expect(Date.parse(response.body.timestamp)).not.toBeNaN();
  });

  it('serves database health through the shared Prisma provider', async () => {
    const response = await request(app.getHttpServer()).get('/health/database').expect(200);
    expect(response.body).toMatchObject({ status: 'ok', service: 'socialone-api' });
  });
});
