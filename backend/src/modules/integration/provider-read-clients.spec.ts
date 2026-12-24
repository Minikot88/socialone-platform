import { describe, expect, it, vi } from 'vitest';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { LEGACY_PROVIDER_POLICY, ProviderReadError, PROVIDER_ROUTING } from './provider-contracts.js';
import { RexzyReadClient } from './rexzy-read-client.js';

function config(values: Record<string, unknown>) { return { get: (key: string, fallback?: unknown) => values[key] ?? fallback } as never; }
function response(body: unknown) { return { ok: true, status: 200, json: async () => body } as Response; }

describe('provider read-only clients', () => {
  it('keeps one central primary routing map with legacy automatic fallback disabled', () => {
    expect(PROVIDER_ROUTING.gameTopup).toBe('rexzy');
    expect(PROVIDER_ROUTING.mobileTopup).toBe('rexzy');
    expect(PROVIDER_ROUTING.socialServices).toBe('ads4u');
    expect(LEGACY_PROVIDER_POLICY['24term'].fallback).toBe(false);
    expect(LEGACY_PROVIDER_POLICY['24social'].fallback).toBe(false);
  });

  it('fails closed without Rexzy credentials and uses only documented GET routes', async () => {
    const request = vi.fn();
    const disabled = new RexzyReadClient(config({ REXZY_API_ENABLED: false, REXZY_API_KEY: 'secret' }), request);
    await expect(disabled.products('game-topup')).rejects.toBeInstanceOf(ProviderReadError);
    expect(request).not.toHaveBeenCalled();

    const readRequest = vi.fn().mockResolvedValue(response({ success: true, data: { items: [{ company_id: '001', name: 'Example', choices_count: 2 }], currency: 'THB' } }));
    const client = new RexzyReadClient(config({ REXZY_API_ENABLED: true, REXZY_API_KEY: 'hidden', REXZY_API_BASE_URL: 'https://rexzy.app/api/v1' }), readRequest);
    await expect(client.products('game-topup')).resolves.toMatchObject({ items: [{ company_id: '001' }] });
    expect(readRequest).toHaveBeenCalledWith(expect.objectContaining({ href: 'https://rexzy.app/api/v1/game-topup/products' }), expect.objectContaining({ method: 'GET', headers: expect.objectContaining({ authorization: 'Bearer hidden' }) }));
  });

  it('does not call ADS4U without explicit commercial API-use approval', async () => {
    const request = vi.fn();
    const client = new Ads4uReadClient(config({ ADS4U_API_ENABLED: true, ADS4U_COMMERCIAL_API_USE_APPROVED: false, ADS4U_API_KEY: 'hidden', ADS4U_API_BASE_URL: 'https://ads4u.co/api/v2' }), request);
    await expect(client.services()).rejects.toMatchObject({ code: 'commercial_use_unapproved' });
    expect(request).not.toHaveBeenCalled();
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
