import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';
import { ProviderReadError, providerJson, type ProviderReadTransport } from './provider-contracts.js';

const decimalValue = z.union([z.string().regex(/^\d+(?:\.\d+)?$/u), z.number().finite().nonnegative()]);
const serviceSchema = z.object({ service: z.union([z.string().min(1), z.number().int().nonnegative()]), name: z.string().min(1), type: z.string().min(1), category: z.string().min(1), rate: decimalValue, min: decimalValue, max: decimalValue, refill: z.boolean().optional(), cancel: z.boolean().optional() }).passthrough();
const servicesSchema = z.array(serviceSchema);
const balanceSchema = z.object({ balance: decimalValue, currency: z.string().regex(/^[A-Z]{3}$/u) }).passthrough();
const recordSchema = z.record(z.string(), z.unknown());
const idSchema = z.string().trim().min(1).max(128).refine((id) => !/[\r\n,]/u.test(id));

export type Ads4uService = z.infer<typeof serviceSchema>;
export type Ads4uBalance = z.infer<typeof balanceSchema>;

export class Ads4uReadClient {
  constructor(private readonly config: ConfigService, private readonly request: ProviderReadTransport = fetch) {}

  private async requestRead<T>(action: 'services' | 'balance' | 'status' | 'refill_status', fields: Record<string, string>, parse: (value: unknown) => T, permission = false): Promise<T> {
    if (!this.config.get<boolean>('ADS4U_API_ENABLED')) throw new ProviderReadError('disabled');
    if (permission && !this.config.get<boolean>('ADS4U_COMMERCIAL_API_USE_APPROVED') && !this.config.get<boolean>('ADS4U_INTERNAL_CATALOG_READ_ENABLED')) throw new ProviderReadError('commercial_use_unapproved');
    if (['status', 'refill_status'].includes(action) && !this.config.get<boolean>('ADS4U_STATUS_READ_ENABLED')) throw new ProviderReadError('restricted_read_disabled');
    const key = this.config.get<string>('ADS4U_API_KEY');
    if (!key) throw new ProviderReadError('credential_missing');
    const url = new URL(this.config.get<string>('ADS4U_API_BASE_URL', 'https://ads4u.co/api/v2'));
    const body = new URLSearchParams({ key, action, ...fields });
    return providerJson(this.request, url, { method: 'POST', redirect: 'error', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body }, parse);
  }

  services(): Promise<Ads4uService[]> {
    return this.requestRead('services', {}, (response) => servicesSchema.parse(response), true);
  }

  balance(): Promise<Ads4uBalance> {
    return this.requestRead('balance', {}, (response) => balanceSchema.parse(response));
  }

  status(orderId: string): Promise<Record<string, unknown>> {
    return this.requestRead('status', { order: idSchema.parse(orderId) }, (response) => recordSchema.parse(response));
  }

  statuses(orderIds: string[]): Promise<Record<string, unknown>> {
    const ids = this.validIds(orderIds);
    return this.requestRead('status', { orders: ids.join(',') }, (response) => recordSchema.parse(response));
  }

  refillStatus(refillId: string): Promise<Record<string, unknown>> {
    return this.requestRead('refill_status', { refill: idSchema.parse(refillId) }, (response) => recordSchema.parse(response));
  }

  refillStatuses(refillIds: string[]): Promise<unknown[]> {
    const ids = this.validIds(refillIds);
    return this.requestRead('refill_status', { refills: ids.join(',') }, (response) => z.array(z.unknown()).parse(response));
  }

  private validIds(ids: string[]): string[] {
    if (ids.length < 1 || ids.length > 100) throw new ProviderReadError('invalid_response');
    const parsed = ids.map((id) => idSchema.parse(id));
    if (new Set(parsed).size !== parsed.length) throw new ProviderReadError('invalid_response');
    return parsed;
  }
}
