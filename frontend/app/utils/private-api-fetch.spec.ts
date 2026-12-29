import { createApiClient } from '@socialone/api-client';
import { describe, expect, it, vi } from 'vitest';
import { assertServerApiRead, createServerApiFetcher } from './private-api-fetch';

const origin = 'https://api.fixture.invalid';
const session = 'A'.repeat(43);
const order = 'f1200000-0000-4000-8000-000000000074';

describe('request-scoped SSR API', () => {
  it.each([
    '/v1/users/me',
    `/v1/commerce/admin/orders/${order}?page=1`,
    `/v1/catalog/products/${encodeURIComponent('ภาพสินค้า')}?q=https%3A%2F%2Ffixture.invalid%252f`,
  ])('sends only the session to %s and forbids redirects', async (path) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
    const markPrivate = vi.fn();
    const api = createApiClient({ baseUrl: origin, fetcher: createServerApiFetcher(origin, session, markPrivate, fetcher), validateRequest: assertServerApiRead });
    await api.getJson(path, {
      headers: { cookie: 'csrf_token=excluded', authorization: 'Bearer excluded' },
      redirect: 'follow',
    });
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(new URL(origin + path), expect.objectContaining({
      redirect: 'error', cache: 'no-store', method: 'GET',
      headers: new Headers({ accept: 'application/json', cookie: `session=${session}` }),
    }));
    expect(markPrivate).toHaveBeenCalledOnce();
  });

  it.each([
    'https://untrusted.fixture.invalid/v1/users/me',
    `${origin}/v1/users/me`,
    '//untrusted.fixture.invalid/v1/users/me',
    '/v1/../outside',
    'v1/%2e%2e/outside',
    'v1/\\outside',
    'v1//outside',
    'v1/%2Foutside',
    'v1/%5coutside',
    'v1/%252e%252e/outside',
  ])('rejects unscoped requests before fetch: %s', async (path) => {
    const fetcher = vi.fn<typeof fetch>();
    const markPrivate = vi.fn();
    const api = createApiClient({ baseUrl: origin, fetcher: createServerApiFetcher(origin, session, markPrivate, fetcher), validateRequest: assertServerApiRead });
    await expect(api.getJson(path)).rejects.toThrow('Server API read is unavailable');
    expect(fetcher).not.toHaveBeenCalled();
    expect(markPrivate).not.toHaveBeenCalled();
  });

  it('rejects non-GET and untrusted HTTP origins', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const api = createApiClient({ baseUrl: origin, fetcher: createServerApiFetcher(origin, session, vi.fn(), fetcher), validateRequest: assertServerApiRead });
    await expect(api.postJson('v1/auth/logout', {})).rejects.toThrow('Server API read is unavailable');
    await expect(createServerApiFetcher('http://untrusted.fixture.invalid', session, vi.fn(), fetcher)('http://untrusted.fixture.invalid/v1/users/me')).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each(['127.0.0.1', '127.0.0.2'])('allows the configured local development API on %s', async (host) => {
    const base = `http://${host}:8000`;
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
    const markPrivate = vi.fn();
    await createServerApiFetcher(base, session, markPrivate, fetcher)(`${base}/v1/users/me`);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(new URL(`${base}/v1/users/me`), expect.objectContaining({
      method: 'GET', redirect: 'error', headers: new Headers({ accept: 'application/json', cookie: `session=${session}` }),
    }));
    expect(markPrivate).toHaveBeenCalledOnce();
  });

  it('drops malformed session values while keeping guest behavior', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}'));
    const markPrivate = vi.fn();
    await createServerApiFetcher(origin, 'bad; csrf_token=injected', markPrivate, fetcher)(`${origin}/v1/users/me`);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(new URL(`${origin}/v1/users/me`), expect.objectContaining({
      headers: new Headers({ accept: 'application/json' }),
    }));
    expect(markPrivate).not.toHaveBeenCalled();
  });
});
