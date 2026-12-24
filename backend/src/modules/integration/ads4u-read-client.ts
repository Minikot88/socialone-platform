import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';
import { ProviderReadError, providerJson, type ProviderReadTransport } from './provider-contracts.js';

const serviceSchema = z.object({ service: z.union([z.string(), z.number()]), name: z.string().min(1), type: z.string().min(1), category: z.string().min(1), rate: z.union([z.string(), z.number()]), min: z.union([z.string(), z.number()]), max: z.union([z.string(), z.number()]), refill: z.boolean().optional(), cancel: z.boolean().optional() }).passthrough();
const servicesSchema = z.array(serviceSchema);
export type Ads4uService = z.infer<typeof serviceSchema>;

export class Ads4uReadClient {
  constructor(private readonly config: ConfigService, private readonly request: ProviderReadTransport = fetch) {}

  async services(): Promise<Ads4uService[]> {
    if (!this.config.get<boolean>('ADS4U_API_ENABLED')) throw new ProviderReadError('disabled');
    if (!this.config.get<boolean>('ADS4U_COMMERCIAL_API_USE_APPROVED')) throw new ProviderReadError('commercial_use_unapproved');
    const key = this.config.get<string>('ADS4U_API_KEY');
    if (!key) throw new ProviderReadError('credential_missing');
    const url = new URL(this.config.get<string>('ADS4U_API_BASE_URL', 'https://ads4u.co/api/v2'));
    const body = new URLSearchParams({ key, action: 'services' });
    return providerJson(this.request, url, { method: 'POST', redirect: 'error', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body }, (response) => servicesSchema.parse(response));
  }
}
