import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

describe('API foundation health endpoint', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DATABASE_URL', 'postgresql://masteradmin:test-only@127.0.0.1:5432/socialone_db');
    vi.stubEnv('DATABASE_SSL_MODE', 'disable');
    vi.stubEnv('MFA_ENCRYPTION_KEY', 'A'.repeat(43));
    vi.stubEnv('REXZY_PROXY_ENABLED', 'true');
    vi.stubEnv('REXZY_PROXY_URL', 'socks5h://127.0.0.1:1080');
    const { AppModule } = await import('../app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ isHealthy: async () => true })
      .compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(async () => { await app?.close(); vi.unstubAllEnvs(); });
  it('serves a valid health response without a database connection', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/health' });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toMatchObject({ status: 'ok', service: 'socialone-api' });
    expect(Date.parse(body.timestamp)).not.toBeNaN();
  });

  it('serves database health through the shared Prisma provider', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/health/database' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', service: 'socialone-api' });
  });

  it('validates login input before reaching the authentication service', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'POST', url: '/v1/auth/login', payload: { email: 'not-an-email', password: '' } });
    expect(response.statusCode).toBe(400);
  });

  it('bounds master-data pagination at the API boundary', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/master-data/countries?page=0&pageSize=500' });
    expect(response.statusCode).toBe(400);
  });

  it('does not enable registration email delivery without SMTP configuration', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'POST', url: '/v1/auth/register', payload: { username: 'new-user', email: 'user@example.test', password: 'long-enough-password', displayName: 'New User' } });
    expect(response.statusCode).toBe(503);
  });

  it('denies admin access without an authenticated session', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/admin/users' });
    expect(response.statusCode).toBe(401);
  });

  it('denies Game Top-up administration without an authenticated session', async () => {
    const response = await app.getHttpAdapter().getInstance().inject({ method: 'GET', url: '/v1/games/admin' });
    expect(response.statusCode).toBe(401);
  });
});
