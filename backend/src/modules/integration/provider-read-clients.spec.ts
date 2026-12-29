import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ByshopReadClient, hasByshopStock } from './byshop-read-client.js';
import { IntegrationAdminService } from './integration-admin.service.js';
import { ADS4U_OPERATION_CONTRACTS, BYSHOP_ENDPOINT_CONTRACTS, LEGACY_PROVIDER_POLICY, providerJson, ProviderReadError, PROVIDER_ROUTING, REXZY_ENDPOINT_CONTRACTS } from './provider-contracts.js';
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
    expect(BYSHOP_ENDPOINT_CONTRACTS.filter((item) => item.mode === 'TRANSACTION_DISABLED')).toHaveLength(3);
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

  it('retries a transient Rexzy read timeout with bounded backoff and returns the recovered response', async () => {
    const request = vi.fn()
      .mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'))
      .mockResolvedValueOnce(response({ success: true, data: { value: 'ok' } }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    const result = await providerJson(request, new URL('https://rexzy.app/api/v1/game-topup/products'), { method: 'GET' }, (body) => z.object({ value: z.string() }).parse((body as { data: unknown }).data), { timeoutMs: 1500, maxAttempts: 2, baseDelayMs: 100, maxDelayMs: 500, random: () => 0, sleep });
    expect(result).toEqual({ value: 'ok' });
    expect(request).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(50);
    expect(request.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('honors a bounded Retry-After for rate-limited provider reads', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response('{"error":"busy"}', { status: 429, headers: { 'retry-after': '2' } }))
      .mockResolvedValueOnce(response({ success: true, data: 'ok' }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(providerJson(request, new URL('https://rexzy.app/api/v1/game-topup/products'), { method: 'GET' }, (body) => (body as { data: string }).data, { maxAttempts: 2, maxDelayMs: 3000, sleep })).resolves.toBe('ok');
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it('cancels a scheduled balance request without retrying after its caller aborts', async () => {
    const abort = new AbortController();
    const request = vi.fn(async (_url: URL, init: RequestInit) => {
      abort.abort();
      init.signal?.throwIfAborted();
      throw new Error('The transport did not receive the caller cancellation');
    });
    const client = new RexzyReadClient(config({ REXZY_API_ENABLED: true, REXZY_API_KEY: 'fixture' }), request);
    await expect(client.balance('game-topup', abort.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0]?.[1].signal?.aborted).toBe(true);
  });

  it('skips a cancelled balance waiting behind another read', async () => {
    const abort = new AbortController();
    const request = vi.fn(async () => response({ success: true, data: { balance: '0', currency: 'THB' } }));
    const client = new RexzyReadClient(config({ REXZY_API_ENABLED: true, REXZY_API_KEY: 'fixture' }), request);
    const first = client.balance('game-topup');
    const queued = client.balance('game-topup', abort.signal);
    abort.abort();
    await expect(queued).rejects.toBe(abort.signal.reason);
    await expect(first).resolves.toEqual({ balance: '0', currency: 'THB' });
    expect(request).toHaveBeenCalledOnce();
  });

  it('does not retry invalid client responses or retry-after values outside the configured bound', async () => {
    const clientError = vi.fn().mockResolvedValue(new Response('bad request', { status: 400 }));
    await expect(providerJson(clientError, new URL('https://rexzy.app/api/v1/game-topup/products'), { method: 'GET' }, (body) => body, { maxAttempts: 3 })).rejects.toMatchObject({ code: 'http_error' });
    expect(clientError).toHaveBeenCalledTimes(1);
    const limited = vi.fn().mockResolvedValue(new Response('busy', { status: 429, headers: { 'retry-after': '10' } }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(providerJson(limited, new URL('https://rexzy.app/api/v1/game-topup/products'), { method: 'GET' }, (body) => body, { maxAttempts: 3, maxDelayMs: 1000, sleep })).rejects.toMatchObject({ code: 'rate_limited' });
    expect(limited).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('stops a persistent upstream outage at the retry limit and omits provider payloads', async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({ message: 'fixture-private-provider-message' }), { status: 503 }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(providerJson(request, new URL('https://rexzy.app/api/v1/game-topup/products'), { method: 'GET' }, (value) => value, {
      timeoutMs: 250, maxAttempts: 3, baseDelayMs: 100, maxDelayMs: 120, random: () => 0, sleep,
    })).rejects.toMatchObject({ code: 'upstream_unavailable', message: 'Provider read request unavailable' });
    expect(request).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[50], [60]]);
  });

  it('returns a coded admin error without forwarding provider bodies, headers or transport details', async () => {
    const request = vi.fn(async (url: URL) => {
      const privateMarker = 'fixture-private-provider-marker';
      if (url.hostname === 'ads4u.co') throw new Error(privateMarker);
      return new Response(JSON.stringify({ error: { code: 'INVALID_API_KEY', message: privateMarker } }), {
        status: 401, headers: { 'x-request-id': privateMarker },
      });
    });
    vi.stubGlobal('fetch', request);
    try {
      const service = new IntegrationAdminService({} as never, config({
        REXZY_API_ENABLED: true,
        REXZY_API_KEY: 'fixture',
        REXZY_API_BASE_URL: 'https://rexzy.app/api/v1',
        ADS4U_API_ENABLED: true,
        ADS4U_API_KEY: 'fixture',
        ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2',
        BYSHOP_API_ENABLED: true,
        BYSHOP_APIKEY: 'fixture',
        BYSHOP_API_BASE_URL: 'https://byshop.me/api',
      }));
      await expect(service.liveBalance('rexzy')).rejects.toMatchObject({
        message: 'Provider read is unavailable (proxy_unavailable)',
        response: { statusCode: 503, message: 'Provider read is unavailable (proxy_unavailable)' },
      });
      expect(request).not.toHaveBeenCalled();
      await expect(service.liveBalance('ads4u')).rejects.toMatchObject({
        message: 'Provider read is unavailable (network_failure)',
        response: { statusCode: 503, message: 'Provider read is unavailable (network_failure)' },
      });
      await expect(service.liveBalance('byshop')).rejects.toMatchObject({
        message: 'Provider read is unavailable (credential_invalid)',
        response: { statusCode: 503, message: 'Provider read is unavailable (credential_invalid)' },
      });
      expect(request).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
    }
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

  it('uses direct HTTPS for BYShop reads, redacts delivery credentials, and exposes no mutation methods', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(response({ status: 'success', money: '10.50' }))
      .mockResolvedValueOnce(response([{ id: '7', name: 'Membership', price: '5.25', img: '', product_info: 'details', stock: '2', status: '1', category: 'Streaming' }]))
      .mockResolvedValueOnce(response([{ id: 'order-1', name: 'Membership', price: '5.25', email: 'secret@example.com', password: 'secret', username: 'secret-user', username_customer: 'customer-ref', report: { password: 'nested-secret' }, status_fix: { email: 'secret@example.com' }, time: 'now' }]));
    const client = new ByshopReadClient(config({ BYSHOP_API_ENABLED: true, BYSHOP_HISTORY_READ_ENABLED: true, BYSHOP_APIKEY: 'hidden', BYSHOP_API_BASE_URL: 'https://byshop.me/api' }), request);
    await expect(client.balance()).resolves.toMatchObject({ money: '10.50' });
    await expect(client.products()).resolves.toMatchObject([{ id: '7', price: '5.25' }]);
    const history = await client.history({ orderId: 'order-1' });
    expect(history).toEqual([{ id: 'order-1', price: '5.25', time: 'now' }]);
    expect(client).not.toHaveProperty('buy');
    expect(client).not.toHaveProperty('report');
    expect(client).not.toHaveProperty('activateLicense');
    expect(request.mock.calls.every(([url]) => (url as URL).protocol === 'https:' && (url as URL).hostname === 'byshop.me')).toBe(true);
  });

  it('keeps a numeric BYShop balance exact until it is exposed as a decimal string', async () => {
    const request = vi.fn().mockResolvedValue(new Response('{"status":"success","money":9007199254740993.25}'));
    const client = new ByshopReadClient(config({ BYSHOP_API_ENABLED: true, BYSHOP_APIKEY: 'fixture' }), request);
    await expect(client.balance()).resolves.toMatchObject({ money: '9007199254740993.25' });
  });

  it.each(['https://byshop.me:8443/api', 'https://byshop.me/api?override=1'])('rejects an unapproved BYShop base %s', (baseUrl) => {
    const request = vi.fn();
    const client = new ByshopReadClient(config({ BYSHOP_API_ENABLED: true, BYSHOP_APIKEY: 'hidden', BYSHOP_API_BASE_URL: baseUrl }), request);
    expect(() => client.balance()).toThrow(ProviderReadError);
    expect(request).not.toHaveBeenCalled();
  });

  it('stages availability only for recognized in-stock products and excludes the test ID', () => {
    expect(hasByshopStock({ id: '7', stock: '2', status: 'พร้อมจำหน่าย' })).toBe(true);
    expect(hasByshopStock({ id: '7', stock: 'unavailable', status: '1' })).toBe(false);
    expect(hasByshopStock({ id: '7', stock: 'ไม่มีสินค้า', status: '1' })).toBe(false);
    expect(hasByshopStock({ id: '7', stock: '3', status: 'unknown' })).toBe(false);
    expect(hasByshopStock({ id: '100', stock: '3', status: '1' })).toBe(false);
  });
});
