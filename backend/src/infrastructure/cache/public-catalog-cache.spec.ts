import { describe, expect, it, vi } from 'vitest';
import { readPublicMarkets } from './public-catalog-cache.js';

const rows = [{ id: 'market', code: 'TH', name: 'Thailand', locale: 'th-TH', currency_code: 'THB', country_code: 'TH' }];
function memoryCache() {
  const values = new Map<string, string>();
  const client = {
    get: vi.fn(async (key: string) => values.get(key) ?? null),
    set: vi.fn(async (key: string, value: string) => { values.set(key, value); return 'OK'; }),
    incr: vi.fn(async (key: string) => { const value = Number(values.get(key) ?? 0) + 1; values.set(key, String(value)); return value; }),
  };
  return { values, client, typed: client as never };
}

describe('public market cache', () => {
  it('loads PostgreSQL on miss, serves hits, and ignores old entries after invalidation', async () => {
    const { client, typed } = memoryCache();
    const load = vi.fn(async () => rows);
    expect(await readPublicMarkets(typed, load)).toEqual(rows);
    expect(await readPublicMarkets(typed, load)).toEqual(rows);
    expect(load).toHaveBeenCalledTimes(1);
    expect(client.set).toHaveBeenCalledWith(expect.any(String), JSON.stringify(rows), 'EX', 30);
    await client.incr('socialone:public:catalog:markets:version');
    await readPublicMarkets(typed, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('cannot repopulate the current version with a read that started before invalidation', async () => {
    const { client, typed } = memoryCache();
    const load = vi.fn(async () => {
      await client.incr('socialone:public:catalog:markets:version');
      return rows;
    });
    await readPublicMarkets(typed, load);
    const newer = vi.fn(async () => []);
    expect(await readPublicMarkets(typed, newer)).toEqual([]);
    expect(newer).toHaveBeenCalledOnce();
  });

  it('falls back to PostgreSQL on Redis failure or invalid cached data', async () => {
    const { client, typed, values } = memoryCache();
    const load = vi.fn(async () => rows);
    values.set('socialone:public:catalog:markets:v1:0', '{"private":"invalid"}');
    expect(await readPublicMarkets(typed, load)).toEqual(rows);
    client.get.mockRejectedValueOnce(new Error('offline'));
    expect(await readPublicMarkets(typed, load)).toEqual(rows);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
