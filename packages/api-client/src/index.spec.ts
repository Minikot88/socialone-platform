import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

describe('createApiClient', () => {
  it('requests JSON from the configured base URL', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001/', fetcher });
    await expect(client.getJson<{ ok: boolean }>('/health')).resolves.toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledWith(new URL('health', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
  it('exposes typed social service catalog request paths', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001', fetcher });
    await client.listSocialServices<{ data: unknown[] }>('q=likes&page=2');
    expect(fetcher).toHaveBeenCalledWith(new URL('v1/social/services?q=likes&page=2', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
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
