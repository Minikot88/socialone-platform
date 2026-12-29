import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';
import { ProviderReadError, providerJson, type ProviderReadTransport, type ReadProviderSystem } from './provider-contracts.js';
import { createRexzyTransport } from './rexzy-transport.js';

const envelope = z.object({ success: z.literal(true), data: z.unknown(), request_id: z.string().optional() });
const balanceSchema = z.object({ balance: z.union([z.string(), z.number()]), currency: z.string().length(3) }).passthrough();
const slipBalanceSchema = z.object({ balance: z.union([z.string(), z.number()]), fee_per_slip: z.union([z.string(), z.number()]), currency: z.string().length(3) }).passthrough();
const productSchema = z.object({ company_id: z.string().min(1), name: z.string().min(1), image_url: z.string().url().nullable().optional(), choices: z.array(z.object({ description: z.string().optional(), amount: z.union([z.string(), z.number()]), price: z.union([z.string(), z.number()]) }).passthrough()).optional() }).passthrough();
const productListSchema = z.object({ items: z.array(z.object({ company_id: z.string().min(1), name: z.string().min(1), image_url: z.string().url().nullable().optional(), choices_count: z.number().int().nonnegative().optional() }).passthrough()), currency: z.string().length(3).optional() }).passthrough();
const historyPage = z.object({ page: z.number().int().min(1).default(1), perPage: z.number().int().min(1).max(100).default(20) });
const orderHistoryQuery = historyPage.extend({ status: z.enum(['pending', 'processing', 'success', 'failed']).optional() });

export type RexzyProduct = z.infer<typeof productSchema>;
export type RexzyProductList = z.infer<typeof productListSchema>;

export class RexzyReadClient {
  private nextRequestAt = 0;
  private requestQueue: Promise<unknown> = Promise.resolve();
  private readonly request: ProviderReadTransport;

  constructor(private readonly config: ConfigService, request?: ProviderReadTransport) {
    this.request = request ?? createRexzyTransport(this.config.get<boolean>('REXZY_PROXY_ENABLED') ? this.config.get<string>('REXZY_PROXY_URL') : undefined);
  }

  private endpoint(path: string) {
    if (!this.config.get<boolean>('REXZY_API_ENABLED')) throw new ProviderReadError('disabled');
    const key = this.config.get<string>('REXZY_API_KEY');
    if (!key) throw new ProviderReadError('credential_missing');
    const base = new URL(this.config.get<string>('REXZY_API_BASE_URL', 'https://rexzy.app/api/v1'));
    return { url: new URL(path.replace(/^\//u, ''), `${base.toString().replace(/\/$/u, '')}/`), key };
  }

  private async get<T>(path: string, parse: (value: unknown) => T, signal?: AbortSignal): Promise<T> {
    const { url, key } = this.endpoint(path);
    const auth = this.config.get<string>('REXZY_API_AUTH', 'bearer');
    if (auth !== 'bearer') throw new ProviderReadError('invalid_response');
    const minimumInterval = Math.ceil(60_000 / this.config.get<number>('REXZY_REQUESTS_PER_MINUTE', 30));
    const task = this.requestQueue.then(async () => {
      const throttledRequest: ProviderReadTransport = async (requestUrl, init) => {
        const wait = Math.max(0, this.nextRequestAt - Date.now());
        if (wait) await delay(wait, undefined, { signal: init.signal ?? undefined });
        init.signal?.throwIfAborted();
        this.nextRequestAt = Date.now() + minimumInterval;
        return this.request(requestUrl, init);
      };
      return providerJson(throttledRequest, url, { method: 'GET', redirect: 'error', headers: { accept: 'application/json', authorization: `Bearer ${key}` }, signal }, (body) => {
      const result = envelope.safeParse(body);
      if (!result.success) throw new ProviderReadError('invalid_response');
      return parse(result.data.data);
      }, {
        timeoutMs: this.config.get<number>('REXZY_REQUEST_TIMEOUT_MS', 15_000),
        maxAttempts: this.config.get<number>('REXZY_READ_MAX_ATTEMPTS', 3),
        baseDelayMs: this.config.get<number>('REXZY_READ_RETRY_BASE_DELAY_MS', 500),
        maxDelayMs: this.config.get<number>('REXZY_READ_RETRY_MAX_DELAY_MS', 5000),
      });
    });
    this.requestQueue = task.then(() => undefined, () => undefined);
    return task as Promise<T>;
  }

  balance(system: ReadProviderSystem, signal?: AbortSignal) { return this.get(`/${system}/balance`, (body) => balanceSchema.parse(body), signal); }
  slipBalance() { return this.get('/slip/balance', (body) => slipBalanceSchema.parse(body)); }
  products(system: ReadProviderSystem) { return this.get(`/${system}/products`, (body) => productListSchema.parse(body)); }
  product(system: ReadProviderSystem, companyId: string) { return this.get(`/${system}/products/${encodeURIComponent(companyId)}`, (body) => productSchema.parse(body)); }
  private assertHistoryReadEnabled() {
    if (!this.config.get<boolean>('REXZY_HISTORY_READ_ENABLED')) throw new ProviderReadError('restricted_read_disabled');
  }

  order(system: ReadProviderSystem, orderId: string) {
    this.assertHistoryReadEnabled();
    return this.get(`/${system}/orders/${encodeURIComponent(orderId)}`, (body) => z.record(z.string(), z.unknown()).parse(body));
  }

  orders(system: ReadProviderSystem, query: { status?: string; page?: number; perPage?: number } = {}) {
    this.assertHistoryReadEnabled();
    const paging = orderHistoryQuery.parse(query);
    const path = `/${system}/orders`;
    const { url, key } = this.endpoint(path);
    if (paging.status) url.searchParams.set('status', paging.status);
    url.searchParams.set('page', String(paging.page));
    url.searchParams.set('per_page', String(paging.perPage));
    return this.getWithExistingEndpoint(url, key, (body) => envelope.parse(body).data);
  }

  slipHistory(query: z.input<typeof historyPage> = {}) {
    this.assertHistoryReadEnabled();
    const paging = historyPage.parse(query);
    const { url, key } = this.endpoint('/slip/history');
    url.searchParams.set('page', String(paging.page));
    url.searchParams.set('per_page', String(paging.perPage));
    return this.getWithExistingEndpoint(url, key, (body) => z.record(z.string(), z.unknown()).parse(body));
  }

  slipHistoryItem(id: string) {
    this.assertHistoryReadEnabled();
    return this.get(`/slip/history/${encodeURIComponent(id)}`, (body) => z.record(z.string(), z.unknown()).parse(body));
  }

  private getWithExistingEndpoint<T>(url: URL, key: string, parse: (value: unknown) => T): Promise<T> {
    const auth = this.config.get<string>('REXZY_API_AUTH', 'bearer');
    if (auth !== 'bearer') throw new ProviderReadError('invalid_response');
    const minimumInterval = Math.ceil(60_000 / this.config.get<number>('REXZY_REQUESTS_PER_MINUTE', 30));
    const task = this.requestQueue.then(async () => {
      const throttledRequest: ProviderReadTransport = async (requestUrl, init) => {
        const wait = Math.max(0, this.nextRequestAt - Date.now());
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        this.nextRequestAt = Date.now() + minimumInterval;
        return this.request(requestUrl, init);
      };
      return providerJson(throttledRequest, url, { method: 'GET', redirect: 'error', headers: { accept: 'application/json', authorization: `Bearer ${key}` } }, (body) => {
        const result = envelope.safeParse(body);
        if (!result.success) throw new ProviderReadError('invalid_response');
        return parse(result.data.data);
      }, {
        timeoutMs: this.config.get<number>('REXZY_REQUEST_TIMEOUT_MS', 15_000),
        maxAttempts: this.config.get<number>('REXZY_READ_MAX_ATTEMPTS', 3),
        baseDelayMs: this.config.get<number>('REXZY_READ_RETRY_BASE_DELAY_MS', 500),
        maxDelayMs: this.config.get<number>('REXZY_READ_RETRY_MAX_DELAY_MS', 5000),
      });
    });
    this.requestQueue = task.then(() => undefined, () => undefined);
    return task as Promise<T>;
  }
}
