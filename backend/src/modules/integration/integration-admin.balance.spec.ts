import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { AuthService } from '../auth/auth.service.js';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ByshopReadClient } from './byshop-read-client.js';
import { IntegrationAdminController } from './integration-admin.controller.js';
import { IntegrationAdminService } from './integration-admin.service.js';
import { RexzyReadClient } from './rexzy-read-client.js';

afterEach(() => vi.restoreAllMocks());

it('keeps authorized provider balances private and projects only recognized balance fields', async () => {
  const privateMetadata = { upstream_note: 'fixture provider private metadata' };
  const readRexzy = vi.spyOn(RexzyReadClient.prototype, 'balance').mockResolvedValue({
    balance: '19.12500001', currency: 'THB', ...privateMetadata,
  });
  const readAds4u = vi.spyOn(Ads4uReadClient.prototype, 'balance').mockResolvedValue({
    balance: '3.45', currency: 'USD', ...privateMetadata,
  });
  const readByshop = vi.spyOn(ByshopReadClient.prototype, 'balance').mockResolvedValue({
    status: 'success', money: '9007199254740993.14', ...privateMetadata,
  });
  const snapshots = { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) };
  const config = new ConfigService({ REXZY_API_ENABLED: true, ADS4U_API_ENABLED: true, BYSHOP_API_ENABLED: false });
  const service = new IntegrationAdminService(
    { integrationProviderBalanceSnapshots: snapshots } as unknown as PrismaService,
    config,
  );
  const module = await Test.createTestingModule({
    controllers: [IntegrationAdminController],
    providers: [
      { provide: IntegrationAdminService, useValue: service },
      { provide: AuthService, useValue: { authenticate: (role: string) => ({ id: role }) } },
      { provide: AuthorizationService, useValue: {
        hasPermission: (role: string, permission: string) => role === 'finance' ||
          (role === 'catalog-only' && permission === 'catalog.manage') ||
          (role === 'finance-only' && permission === 'finance.payments.read'),
      } },
    ],
  }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.enableVersioning({ type: VersioningType.URI });
  try {
    await app.init();
    const root = '/v1/admin/providers';
    expect((await app.inject({ url: `${root}/rexzy/live-balance` })).statusCode).toBe(401);
    expect((await app.inject({ url: `${root}/rexzy/live-balance`, headers: { cookie: 'session=member' } })).statusCode).toBe(403);
    for (const role of ['catalog-only', 'finance-only']) {
      const headers = { cookie: `session=${role}` };
      for (const route of ['balances', 'live-balance']) {
        expect((await app.inject({ url: `${root}/rexzy/${route}`, headers })).statusCode).toBe(403);
      }
    }
    expect(readRexzy).not.toHaveBeenCalled();

    const headers = { cookie: 'session=finance' };
    const history = await app.inject({ url: `${root}/rexzy/balances?page=1&pageSize=25`, headers });
    expect(history.statusCode).toBe(200);
    expect(history.headers['cache-control']).toBe('private, no-store');
    expect(history.json()).toMatchObject({ data: [], live_read_enabled: true });
    for (const provider of ['byshop', '24term']) {
      const disabledHistory = await app.inject({ url: `${root}/${provider}/balances`, headers });
      expect(disabledHistory.statusCode).toBe(200);
      expect(disabledHistory.headers['cache-control']).toBe('private, no-store');
      expect(disabledHistory.json()).toMatchObject({ data: [], live_read_enabled: false });
    }
    expect(readByshop).not.toHaveBeenCalled();
    config.set('BYSHOP_API_ENABLED', true);
    for (const [provider, data] of [
      ['rexzy', { balance: '19.12500001', currency: 'THB' }],
      ['ads4u', { balance: '3.45', currency: 'USD' }],
      ['byshop', { money: '9007199254740993.14' }],
    ] as const) {
      const live = await app.inject({ url: `${root}/${provider}/live-balance`, headers });
      expect(live.statusCode).toBe(200);
      expect(live.headers['cache-control']).toBe('private, no-store');
      expect(live.json()).toEqual({ provider, data, data_written: false });
    }
    expect(readRexzy).toHaveBeenCalledExactlyOnceWith('game-topup');
    expect(readAds4u).toHaveBeenCalledTimes(1);
    expect(readByshop).toHaveBeenCalledTimes(1);
    expect(snapshots.findMany).toHaveBeenCalledTimes(3);
  } finally {
    await app.close();
  }
});
