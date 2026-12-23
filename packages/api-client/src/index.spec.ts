import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

describe('createApiClient', () => {
  it('requests JSON from the configured base URL', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const client = createApiClient({ baseUrl: 'http://127.0.0.1:3001/', fetcher });
    await expect(client.getJson<{ ok: boolean }>('/health')).resolves.toEqual({ ok: true });
    expect(fetcher).toHaveBeenCalledWith(new URL('health', 'http://127.0.0.1:3001/'), expect.objectContaining({ method: 'GET' }));
  });
});
