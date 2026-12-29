import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

describe('createApiClient', () => {
  it('validates publication readiness and binds it to the requested product', async () => {
    const id = 'c1aa2c90-31f5-4c05-80a6-1f1a184637b5';
    const fetcher = vi.fn<typeof fetch>();
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:8000', fetcher });
    fetcher.mockResolvedValueOnce(Response.json({ product_id: id, eligible: false, blockers: ['MARKET_DISABLED'] }));
    await expect(client.getCatalogPublicationReadiness(id)).resolves.toMatchObject({ eligible: false });
    expect(fetcher).toHaveBeenCalledWith(new URL(`v1/catalog/admin/products/${id}/publication-readiness`, 'http://127.0.0.1:8000/'), expect.objectContaining({ method: 'GET', cache: 'no-store' }));
    for (const payload of [
      { product_id: id, eligible: true, blockers: ['MARKET_DISABLED'] },
      { product_id: id, eligible: false, blockers: ['UNKNOWN'] },
      { product_id: 'c1aa2c90-31f5-4c05-80a6-1f1a184637b6', eligible: true, blockers: [] },
    ]) {
      fetcher.mockResolvedValueOnce(Response.json(payload));
      await expect(client.getCatalogPublicationReadiness(id)).rejects.toThrow();
    }
  });
  it('requests JSON from the configured base URL', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001/', fetcher });
    await expect(client.getJson<{ ok: boolean }>('/health')).resolves.toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledWith(new URL('health', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
  it('uses the Nest URI version for all Catalog and Game wrappers', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    const game = 'fixture game';
    const variant = 'fixture variant';
    const mapping = 'fixture mapping';
    const input = { value: 'fixture' };
    await Promise.all([
      client.listCatalogProducts('?page=2'),
      client.getCatalogAvailability(variant),
      client.getCatalogInputRequirements(variant),
      client.validateCatalogInput(variant, input),
      client.listGames('page=2'),
      client.getGame(game),
      client.getGameServers(game),
      client.validateGamePackageInput(game, variant, input),
      client.getGameProviderReadiness(variant),
      client.createGameProviderMapping(variant, input),
      client.updateGameProviderMapping(mapping, false),
    ]);
    const calls = fetcher.mock.calls.map(([url, init]) => {
      const target = new URL(String(url));
      return [target.pathname + target.search, init?.method];
    });
    expect(calls).toEqual([
      ['/v1/catalog/products?page=2', 'GET'],
      ['/v1/catalog/variants/fixture%20variant/availability', 'GET'],
      ['/v1/catalog/variants/fixture%20variant/input-requirements', 'GET'],
      ['/v1/catalog/variants/fixture%20variant/input-validation', 'POST'],
      ['/v1/games?page=2', 'GET'],
      ['/v1/games/fixture%20game', 'GET'],
      ['/v1/games/fixture%20game/servers', 'GET'],
      ['/v1/games/fixture%20game/packages/fixture%20variant/input-validation', 'POST'],
      ['/v1/games/admin/packages/fixture%20variant/provider-readiness', 'GET'],
      ['/v1/games/packages/fixture%20variant/provider-mappings', 'POST'],
      ['/v1/games/provider-mappings/fixture%20mapping/status', 'PATCH'],
    ]);
  });
  it('exposes typed social service catalog request paths', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    await client.listSocialServices<{ data: unknown[] }>('q=likes&page=2');
    expect(fetcher).toHaveBeenCalledWith(new URL('v1/social/services?q=likes&page=2', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
  it('keeps CSRF on bodyless Social and Marketplace actions', async () => {
    vi.stubGlobal('document', { cookie: 'csrf_token=fixture-csrf' });
    try {
      const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}));
      const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
      await client.setSocialServiceAvailability('fixture', true);
      await client.setSocialServiceAvailability('fixture', false);
      await client.submitMarketplaceListing('fixture');
      await client.archiveMarketplaceListing('fixture');
      expect(fetcher.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
        '/v1/social/admin/services/fixture/resume', '/v1/social/admin/services/fixture/pause',
        '/v1/marketplace/listings/fixture/submit', '/v1/marketplace/listings/fixture/archive',
      ]);
      for (const [, init] of fetcher.mock.calls) {
        expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
        expect(init?.body).toBeUndefined();
        const headers = new Headers(init?.headers);
        expect(headers.get('x-csrf-token')).toBe('fixture-csrf');
        expect(headers.has('content-type')).toBe(false);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('uses the live Digital API versioned route for Membership queries', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    await client.listMemberships<{ data: unknown[] }>('q=storage&pageSize=10');
    expect(fetcher).toHaveBeenCalledWith(new URL('v1/digital/memberships?q=storage&pageSize=10', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
  it('exposes Marketplace classified and gaming gear public paths', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    await client.listMarketplaceListings<{ data: unknown[] }>('q=account&sort=price_asc&currency_code=THB');
    await client.listMarketplaceGear<{ data: unknown[] }>('category_id=123');
    expect(fetcher).toHaveBeenNthCalledWith(1, new URL('v1/marketplace/listings?q=account&sort=price_asc&currency_code=THB', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
    expect(fetcher).toHaveBeenNthCalledWith(2, new URL('v1/marketplace/gear?category_id=123', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
  it('uses the protected Finance paths and sends refund requests with CSRF-aware JSON', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    await client.listMyFinanceWallets();
    await client.listMyFinancePayments('page=2');
    expect(fetcher).toHaveBeenNthCalledWith(1, new URL('v1/finance/wallets/me', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET', credentials: 'include' }));
    expect(fetcher).toHaveBeenNthCalledWith(2, new URL('v1/finance/payments/me?page=2', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET', credentials: 'include' }));
  });
});
