import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';
import { ProviderReadError, providerJson, type ProviderReadTransport, type ReadProviderSystem } from './provider-contracts.js';

const envelope = z.object({ success: z.literal(true), data: z.unknown(), request_id: z.string().optional() });
const balanceSchema = z.object({ balance: z.union([z.string(), z.number()]), currency: z.string().length(3) }).passthrough();
const productSchema = z.object({ company_id: z.string().min(1), name: z.string().min(1), image_url: z.string().url().nullable().optional(), choices: z.array(z.object({ description: z.string().optional(), amount: z.union([z.string(), z.number()]), price: z.union([z.string(), z.number()]) }).passthrough()).optional() }).passthrough();
const productListSchema = z.object({ items: z.array(z.object({ company_id: z.string().min(1), name: z.string().min(1), image_url: z.string().url().nullable().optional(), choices_count: z.number().int().nonnegative().optional() }).passthrough()), currency: z.string().length(3).optional() }).passthrough();

export type RexzyProduct = z.infer<typeof productSchema>;
export type RexzyProductList = z.infer<typeof productListSchema>;

export class RexzyReadClient {
  constructor(private readonly config: ConfigService, private readonly request: ProviderReadTransport = fetch) {}

  private endpoint(path: string) {
    if (!this.config.get<boolean>('REXZY_API_ENABLED')) throw new ProviderReadError('disabled');
    const key = this.config.get<string>('REXZY_API_KEY');
    if (!key) throw new ProviderReadError('credential_missing');
    const base = new URL(this.config.get<string>('REXZY_API_BASE_URL', 'https://rexzy.app/api/v1'));
    return { url: new URL(path.replace(/^\//u, ''), `${base.toString().replace(/\/$/u, '')}/`), key };
  }

  private async get<T>(path: string, parse: (value: unknown) => T): Promise<T> {
    const { url, key } = this.endpoint(path);
    return providerJson(this.request, url, { method: 'GET', redirect: 'error', headers: { accept: 'application/json', authorization: `Bearer ${key}` } }, (body) => {
      const result = envelope.safeParse(body);
      if (!result.success) throw new ProviderReadError('invalid_response');
      return parse(result.data.data);
    });
  }

  balance(system: ReadProviderSystem) { return this.get(`/${system}/balance`, (body) => balanceSchema.parse(body)); }
  products(system: ReadProviderSystem) { return this.get(`/${system}/products`, (body) => productListSchema.parse(body)); }
  product(system: ReadProviderSystem, companyId: string) { return this.get(`/${system}/products/${encodeURIComponent(companyId)}`, (body) => productSchema.parse(body)); }
  order(system: ReadProviderSystem, orderId: string) { return this.get(`/${system}/orders/${encodeURIComponent(orderId)}`, (body) => z.record(z.string(), z.unknown()).parse(body)); }
  orders(system: ReadProviderSystem, query: { status?: string; page?: number; perPage?: number } = {}) {
    const path = `/${system}/orders`;
    const { url, key } = this.endpoint(path);
    if (query.status) url.searchParams.set('status', query.status);
    if (query.page) url.searchParams.set('page', String(query.page));
    if (query.perPage) url.searchParams.set('per_page', String(query.perPage));
    return providerJson(this.request, url, { method: 'GET', redirect: 'error', headers: { accept: 'application/json', authorization: `Bearer ${key}` } }, (body) => envelope.parse(body).data);
  }
}
