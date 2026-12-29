import { Injectable } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { z } from 'zod';

const marketsSchema = z.array(z.object({
  id: z.string(), code: z.string(), name: z.string(), locale: z.string(),
  currency_code: z.string(), country_code: z.string().nullable(),
}).strict());
export type PublicMarkets = z.infer<typeof marketsSchema>;
type CacheClient = Pick<Redis, 'get' | 'set' | 'incr'>;
const versionKey = 'socialone:public:catalog:markets:version';
const dataKey = (version: string) => `socialone:public:catalog:markets:v1:${version}`;

/** Only public market fields belong in this cache. Admin and user reads bypass it. */
export async function readPublicMarkets(client: CacheClient | undefined, load: () => Promise<PublicMarkets>) {
  if (!client) return load();
  let version: string;
  try {
    version = (await client.get(versionKey)) ?? '0';
    const cached = await client.get(dataKey(version));
    if (cached) {
      try {
        const parsed = marketsSchema.safeParse(JSON.parse(cached));
        if (parsed.success) return parsed.data;
      } catch { /* Replace a malformed entry from the database. */ }
    }
  } catch {
    return load();
  }
  const rows = await load();
  // A concurrent invalidation changes the version, so this old key cannot become current.
  try { await client.set(dataKey(version), JSON.stringify(rows), 'EX', 30); } catch { /* PostgreSQL remains authoritative. */ }
  return rows;
}

@Injectable()
export class PublicCatalogCache implements OnModuleDestroy {
  private client?: Redis;
  private connecting?: Promise<Redis | undefined>;
  private retryAfter = 0;

  constructor(private readonly config: ConfigService) {}

  private connection(): Promise<Redis | undefined> {
    if (this.client?.status === 'ready') return Promise.resolve(this.client);
    if (this.connecting) return this.connecting;
    const url = this.config.get<string>('REDIS_URL');
    if (!url || Date.now() < this.retryAfter) return Promise.resolve(undefined);
    const connecting = (async () => {
      let client: Redis | undefined;
      try {
        client = new Redis(url, { lazyConnect: true, enableOfflineQueue: false,
          maxRetriesPerRequest: 1, connectTimeout: 400, commandTimeout: 400, retryStrategy: () => null });
        client.on('error', () => { /* Cache failures must not expose connection details. */ });
        await client.connect();
        this.client = client;
        return client;
      } catch {
        client?.disconnect();
        this.retryAfter = Date.now() + 5000;
        return undefined;
      }
    })();
    this.connecting = connecting;
    void connecting.finally(() => { if (this.connecting === connecting) this.connecting = undefined; });
    return connecting;
  }

  async markets(load: () => Promise<PublicMarkets>) {
    return readPublicMarkets(await this.connection(), load);
  }

  async invalidateMarkets() {
    const client = await this.connection();
    try { await client?.incr(versionKey); } catch { /* The cached entry also expires after 30 seconds. */ }
  }

  onModuleDestroy() {
    this.client?.disconnect();
  }
}
