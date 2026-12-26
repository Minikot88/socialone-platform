import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';
import { ProviderReadError, providerJson, type ProviderReadTransport } from './provider-contracts.js';

const decimal = z.union([z.string().regex(/^\d+(?:\.\d+)?$/u), z.number().finite().nonnegative()]).transform(String);
const identifier = z.union([z.string().min(1), z.number().int().nonnegative()]).transform(String);
const productSchema = z.object({
  id: identifier,
  name: z.string().min(1),
  price: decimal,
  img: z.string().optional().nullable(),
  product_info: z.string().optional().nullable(),
  stock: z.union([z.string(), z.number(), z.boolean()]).transform(String),
  status: z.union([z.string(), z.number(), z.boolean()]).transform(String),
  category: z.union([z.string(), z.number()]).transform(String),
}).passthrough();
const productListSchema = z.array(productSchema);
const balanceSchema = z.object({ status: z.union([z.string(), z.boolean()]).transform(String), money: decimal }).passthrough();
const historyRecordSchema = z.object({
  id: identifier.optional(),
  price: decimal.optional(),
  time: z.union([z.string(), z.number().finite()]).optional().catch(undefined),
});

export type ByshopProduct = z.infer<typeof productSchema>;
export type ByshopBalance = z.infer<typeof balanceSchema>;
export type ByshopHistoryRecord = z.infer<typeof historyRecordSchema>;

const availableStock = new Set(['true', 'available', 'active', 'พร้อม', 'พร้อมจำหน่าย', 'มีสินค้า', 'in stock', 'in_stock']);
const availableStatus = new Set(['1', ...availableStock]);

export function hasByshopStock(product: Pick<ByshopProduct, 'id' | 'stock' | 'status'>): boolean {
  const stock = product.stock.trim().toLowerCase();
  const status = product.status.trim().toLowerCase();
  const inStock = /^\d+(?:\.\d+)?$/u.test(stock) ? /[1-9]/u.test(stock) : availableStock.has(stock);
  return product.id !== '100' && inStock && availableStatus.has(status);
}

function unwrap(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const root = value as Record<string, unknown>;
  return root.data ?? root.products ?? root.product ?? root.history ?? root;
}

function redactHistory(value: unknown): ByshopHistoryRecord[] {
  const unwrapped = unwrap(value);
  const rows = Array.isArray(unwrapped) ? unwrapped : [unwrapped];
  return rows.map((row) => historyRecordSchema.parse(row));
}

export class ByshopReadClient {
  constructor(private readonly config: ConfigService, private readonly request: ProviderReadTransport = fetch) {}

  private endpoint(path: 'money' | 'product' | 'history') {
    if (!this.config.get<boolean>('BYSHOP_API_ENABLED')) throw new ProviderReadError('disabled');
    const key = this.config.get<string>('BYSHOP_APIKEY');
    if (!key) throw new ProviderReadError('credential_missing');
    const base = new URL(this.config.get<string>('BYSHOP_API_BASE_URL', 'https://byshop.me/api'));
    if (base.origin !== 'https://byshop.me' || base.pathname.replace(/\/$/u, '') !== '/api' || base.username || base.password || base.search || base.hash) throw new ProviderReadError('tls_failure');
    return { url: new URL(path, `${base.toString().replace(/\/$/u, '')}/`), key };
  }

  private post<T>(path: 'money' | 'history', fields: Record<string, string>, parse: (value: unknown) => T): Promise<T> {
    const { url, key } = this.endpoint(path);
    return providerJson(this.request, url, { method: 'POST', redirect: 'error', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ keyapi: key, ...fields }) }, parse, { timeoutMs: 15_000, maxAttempts: 2, maxDelayMs: 2000 });
  }

  balance(): Promise<ByshopBalance> {
    return this.post('money', {}, (value) => balanceSchema.parse(unwrap(value)));
  }

  products(query: { id?: string; category?: string } = {}): Promise<ByshopProduct[]> {
    const { url } = this.endpoint('product');
    if (query.id) url.searchParams.set('id', z.string().trim().min(1).max(128).parse(query.id));
    if (query.category) url.searchParams.set('category', z.string().trim().min(1).max(200).parse(query.category));
    return providerJson(this.request, url, { method: 'GET', redirect: 'error', headers: { accept: 'application/json' } }, (value) => {
      const unwrapped = unwrap(value);
      return productListSchema.parse(Array.isArray(unwrapped) ? unwrapped : [unwrapped]);
    }, { timeoutMs: 20_000, maxAttempts: 2, maxDelayMs: 2000 });
  }

  history(query: { usernameCustomer?: string; orderId?: string } = {}): Promise<ByshopHistoryRecord[]> {
    if (!this.config.get<boolean>('BYSHOP_HISTORY_READ_ENABLED')) throw new ProviderReadError('restricted_read_disabled');
    const fields: Record<string, string> = {};
    if (query.usernameCustomer) fields.username_customer = z.string().trim().min(1).max(200).parse(query.usernameCustomer);
    if (query.orderId) fields.orderid = z.string().trim().min(1).max(128).parse(query.orderId);
    return this.post('history', fields, redactHistory);
  }
}
