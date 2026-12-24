import { describe, expect, it, vi } from 'vitest';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ADS4U_OPERATION_CONTRACTS, LEGACY_PROVIDER_POLICY, ProviderReadError, PROVIDER_ROUTING, REXZY_ENDPOINT_CONTRACTS } from './provider-contracts.js';
import { RexzyReadClient } from './rexzy-read-client.js';

function config(values: Record<string, unknown>) { return { get: (key: string, fallback?: unknown) => values[key] ?? fallback } as never; }
function response(body: unknown) { return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } }); }

describe('provider read-only clients', () => {
  it('keeps one central primary routing map with legacy automatic fallback disabled', () => {
    expect(PROVIDER_ROUTING.gameTopup).toBe('rexzy');
    expect(PROVIDER_ROUTING.mobileTopup).toBe('rexzy');
    expect(PROVIDER_ROUTING.socialServices).toBe('ads4u');
    expect(LEGACY_PROVIDER_POLICY['24term'].fallback).toBe(false);
    expect(LEGACY_PROVIDER_POLICY['24social'].fallback).toBe(false);
  });

  it('documents all provider operations while keeping every transaction route disabled', () => {
    expect(REXZY_ENDPOINT_CONTRACTS).toHaveLength(24);
    expect(REXZY_ENDPOINT_CONTRACTS.filter((item) => item.method === 'GET')).toHaveLength(18);
    expect(REXZY_ENDPOINT_CONTRACTS.filter((item) => item.method === 'POST')).toHaveLength(6);
    expect(REXZY_ENDPOINT_CONTRACTS.filter((item) => item.mode === 'TRANSACTION_DISABLED')).toHaveLength(6);
    expect(ADS4U_OPERATION_CONTRACTS).toHaveLength(10);
    expect(ADS4U_OPERATION_CONTRACTS.filter((item) => item.mode === 'TRANSACTION_DISABLED').map((item) => item.action)).toEqual(['add', 'refill:single', 'refill:multiple', 'cancel']);
  });

  it('fails closed without Rexzy credentials and uses only documented GET routes', async () => {
    const request = vi.fn();
    const disabled = new RexzyReadClient(config({ REXZY_API_ENABLED: false, REXZY_API_KEY: 'secret' }), request);
    await expect(disabled.products('game-topup')).rejects.toBeInstanceOf(ProviderReadError);
    expect(request).not.toHaveBeenCalled();

    const readRequest = vi.fn().mockResolvedValue(response({ success: true, data: { items: [{ company_id: '001', name: 'Example', choices_count: 2 }], currency: 'THB' } }));
    const client = new RexzyReadClient(config({ REXZY_API_ENABLED: true, REXZY_API_KEY: 'hidden', REXZY_API_BASE_URL: 'https://rexzy.app/api/v1', REXZY_REQUESTS_PER_MINUTE: 60 }), readRequest);
    await expect(client.products('game-topup')).resolves.toMatchObject({ items: [{ company_id: '001' }] });
    expect(readRequest).toHaveBeenCalledWith(expect.objectContaining({ href: 'https://rexzy.app/api/v1/game-topup/products' }), expect.objectContaining({ method: 'GET', headers: expect.objectContaining({ authorization: 'Bearer hidden' }) }));
  });

  it('preserves raw JSON decimal tokens before JavaScript can round provider prices', async () => {
    const readRequest = vi.fn().mockResolvedValue(new Response('{"success":true,"data":{"company_id":"001","name":"Example","choices":[{"amount":0.10000000000000001,"price":12.34000000000000001}]}}', { status: 200 }));
    const client = new RexzyReadClient(config({ REXZY_API_ENABLED: true, REXZY_API_KEY: 'hidden', REXZY_API_BASE_URL: 'https://rexzy.app/api/v1', REXZY_REQUESTS_PER_MINUTE: 60 }), readRequest);
    await expect(client.product('game-topup', '001')).resolves.toMatchObject({ choices: [{ amount: '0.10000000000000001', price: '12.34000000000000001' }] });
  });

  it('does not call ADS4U without explicit commercial API-use approval', async () => {
    const request = vi.fn();
    const client = new Ads4uReadClient(config({ ADS4U_API_ENABLED: true, ADS4U_COMMERCIAL_API_USE_APPROVED: false, ADS4U_API_KEY: 'hidden', ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2' }), request);
    await expect(client.services()).rejects.toMatchObject({ code: 'commercial_use_unapproved' });
    expect(request).not.toHaveBeenCalled();
  });

  it('allows owner-scoped internal ADS4U catalog reads without enabling commercial publication', async () => {
    const request = vi.fn().mockResolvedValue(response([{ service: 9, name: 'Internal review', type: 'Default', category: 'Review', rate: '1.25', min: '1', max: '500' }]));
    const client = new Ads4uReadClient(config({ ADS4U_API_ENABLED: true, ADS4U_INTERNAL_CATALOG_READ_ENABLED: true, ADS4U_COMMERCIAL_API_USE_APPROVED: false, ADS4U_API_KEY: 'hidden', ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2' }), request);
    await expect(client.services()).resolves.toMatchObject([{ service: 9, rate: '1.25' }]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('allows read-only ADS4U balance without catalog permission and blocks restricted order reads by default', async () => {
    const request = vi.fn().mockResolvedValue(response({ balance: '120.50', currency: 'THB' }));
    const client = new Ads4uReadClient(config({ ADS4U_API_ENABLED: true, ADS4U_STATUS_READ_ENABLED: false, ADS4U_COMMERCIAL_API_USE_APPROVED: false, ADS4U_API_KEY: 'hidden', ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2' }), request);
    await expect(client.balance()).resolves.toMatchObject({ balance: '120.50', currency: 'THB' });
    await expect(client.status('42')).rejects.toMatchObject({ code: 'restricted_read_disabled' });
    expect(request).toHaveBeenCalledTimes(1);
    const body = request.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.get('action')).toBe('balance');
  });

  it('keeps provider mutation actions out of the ADS4U runtime client', () => {
    const client = new Ads4uReadClient(config({}));
    expect(client).not.toHaveProperty('add');
    expect(client).not.toHaveProperty('refill');
    expect(client).not.toHaveProperty('cancel');
  });

  it('reads only the documented ADS4U services action after approval', async () => {
    const request = vi.fn().mockResolvedValue(response([{ service: 7, name: 'Example', type: 'Default', category: 'Social', rate: '0.90', min: '10', max: '1000', refill: false, cancel: false }]));
    const client = new Ads4uReadClient(config({ ADS4U_API_ENABLED: true, ADS4U_COMMERCIAL_API_USE_APPROVED: true, ADS4U_API_KEY: 'hidden', ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2' }), request);
    await expect(client.services()).resolves.toMatchObject([{ service: 7, rate: '0.90' }]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ href: 'https://ads4u.co/api/v2' }), expect.objectContaining({ method: 'POST', body: expect.any(URLSearchParams) }));
    const body = request.mock.calls[0]?.[1]?.body as URLSearchParams;
    expect(body.get('action')).toBe('services');
    expect(body.has('key')).toBe(true);
  });
});
