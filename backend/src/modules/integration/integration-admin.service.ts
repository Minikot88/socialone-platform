import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ProviderReadError, PROVIDER_ROUTING } from './provider-contracts.js';
import { RexzyReadClient } from './rexzy-read-client.js';

type ProviderCode = 'rexzy' | 'ads4u' | '24term' | '24social';
type Page = { page: number; pageSize: number };
const skipTake = (page: Page) => ({ skip: (page.page - 1) * page.pageSize, take: page.pageSize });

@Injectable()
export class IntegrationAdminService {
  private readonly rexzy: RexzyReadClient;
  private readonly ads4u: Ads4uReadClient;

  constructor(private readonly prisma: PrismaService, config: ConfigService) {
    this.rexzy = new RexzyReadClient(config);
    this.ads4u = new Ads4uReadClient(config);
  }

  async registry() {
    const providers = await this.prisma.integrationProviders.findMany({ orderBy: { code: 'asc' }, select: { code: true, name: true, adapter_key: true, status: true, trust_level: true, fromIntegrationProviderAccountsProviderId: { select: { account_code: true, environment: true, read_enabled: true, live_order_enabled: true, status: true, fromIntegrationProviderCredentialsProviderAccountId: { select: { status: true } } } } } });
    const configured = (key: string) => Boolean(process.env[key]);
    return { primary_routes: PROVIDER_ROUTING, live_purchase_enabled: false, providers: providers.map((provider) => ({ ...provider, accounts: provider.fromIntegrationProviderAccountsProviderId.map((account) => ({ account_code: account.account_code, environment: account.environment, read_enabled: account.read_enabled, live_order_enabled: account.live_order_enabled, status: account.status, credential_records: account.fromIntegrationProviderCredentialsProviderAccountId.length })) })), local_credentials: { rexzy: configured('REXZY_API_KEY'), ads4u: configured('ADS4U_API_KEY') && process.env.ADS4U_COMMERCIAL_API_USE_APPROVED === 'true' }, api_clients_enabled: { rexzy: process.env.REXZY_API_ENABLED === 'true', ads4u: process.env.ADS4U_API_ENABLED === 'true' }, legacy_policy: { '24term': 'inactive_no_fallback', '24social': 'inactive_no_fallback' } };
  }

  async syncRuns(code: ProviderCode, page: Page) {
    const where = { relatedProviderAccountId: { relatedProviderId: { code } } };
    const [data, total] = await Promise.all([this.prisma.integrationProviderSyncRuns.findMany({ where, ...skipTake(page), orderBy: { started_at: 'desc' }, select: { id: true, sync_type: true, status: true, complete_snapshot: true, items_seen: true, error_code: true, started_at: true, finished_at: true, relatedProviderAccountId: { select: { account_code: true, environment: true } } } }), this.prisma.integrationProviderSyncRuns.count({ where })]);
    return { data, total, ...page };
  }

  async health(code: ProviderCode) {
    return this.prisma.integrationProviderHealth.findMany({ where: { relatedProviderAccountId: { relatedProviderId: { code } } }, orderBy: { updated_at: 'desc' }, take: 100, select: { state: true, last_success_at: true, latency_ms: true, error_code: true, updated_at: true, relatedProviderAccountId: { select: { account_code: true, environment: true } } } });
  }

  async products(code: ProviderCode, page: Page) {
    const where = { relatedProviderAccountId: { relatedProviderId: { code } } };
    const [data, total] = await Promise.all([this.prisma.integrationProviderProducts.findMany({ where, ...skipTake(page), orderBy: { updated_at: 'desc' }, select: { id: true, external_product_id: true, name: true, sync_state: true, source_updated_at: true, updated_at: true, fromIntegrationProviderVariantsProviderProductId: { select: { id: true, external_variant_id: true, name: true, availability: true, fromIntegrationProviderPricesProviderVariantId: { take: 1, orderBy: { observed_at: 'desc' }, select: { cost_numeric: true, currency_code: true, pricing_basis: true, observed_at: true, fresh_until: true } } } } } }), this.prisma.integrationProviderProducts.count({ where })]);
    return { data, total, ...page };
  }

  async mappings(code: ProviderCode, page: Page) {
    const where = { relatedProviderVariantId: { relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code } } } } };
    const [data, total] = await Promise.all([this.prisma.integrationProviderMappings.findMany({ where, ...skipTake(page), orderBy: { updated_at: 'desc' }, select: { id: true, verification_state: true, region_match: true, input_match: true, active: true, reviewed_at: true, relatedInternalVariantId: { select: { id: true, name: true } }, relatedProviderVariantId: { select: { external_variant_id: true, name: true, relatedProviderProductId: { select: { external_product_id: true, name: true } } } } } }), this.prisma.integrationProviderMappings.count({ where })]);
    return { data, total, ...page };
  }

  async balances(code: ProviderCode, page: Page) {
    const where = { relatedProviderAccountId: { relatedProviderId: { code } } };
    const [data, total] = await Promise.all([this.prisma.integrationProviderBalanceSnapshots.findMany({ where, ...skipTake(page), orderBy: { observed_at: 'desc' }, select: { balance_numeric: true, currency_code: true, observed_at: true, relatedProviderAccountId: { select: { account_code: true, environment: true } } } }), this.prisma.integrationProviderBalanceSnapshots.count({ where })]);
    return { data: data.map((item) => ({ ...item, balance_numeric: item.balance_numeric.toString() })), total, ...page };
  }

  async catalogPreview(code: 'rexzy' | 'ads4u', system: 'game-topup' | 'mobile-topup' | 'cash-card' = 'game-topup') {
    try {
      if (code === 'rexzy') {
        const catalog = await this.rexzy.products(system);
        return { provider: code, system, count: catalog.items.length, currency_hint: catalog.currency ?? null, sample: catalog.items.slice(0, 5).map((item) => ({ external_product_id: item.company_id, name: item.name, choices_count: item.choices_count ?? null })), data_written: false };
      }
      const services = await this.ads4u.services();
      return { provider: code, count: services.length, category_count: new Set(services.map((service) => service.category)).size, sample: services.slice(0, 5).map((service) => ({ external_id: String(service.service), name: service.name, category: service.category, rate: String(service.rate), rate_unit: 'not_verified' })), data_written: false };
    } catch (error) {
      if (error instanceof ProviderReadError) throw new ServiceUnavailableException(`Provider read is unavailable (${error.code})`);
      throw new ServiceUnavailableException('Provider read is unavailable');
    }
  }

  validateCode(code: string): ProviderCode {
    if (['rexzy', 'ads4u', '24term', '24social'].includes(code)) return code as ProviderCode;
    throw new NotFoundException('Provider not found');
  }
}
