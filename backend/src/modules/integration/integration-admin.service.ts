import { Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ByshopReadClient } from './byshop-read-client.js';
import { ProviderReadError, PROVIDER_ROUTING } from './provider-contracts.js';
import { RexzyReadClient } from './rexzy-read-client.js';

type ProviderCode = 'rexzy' | 'ads4u' | 'byshop' | '24term' | '24social';
type Page = { page: number; pageSize: number };
const skipTake = (page: Page) => ({ skip: (page.page - 1) * page.pageSize, take: page.pageSize });

@Injectable()
export class IntegrationAdminService {
  private readonly rexzy: RexzyReadClient;
  private readonly ads4u: Ads4uReadClient;
  private readonly byshop: ByshopReadClient;

  constructor(private readonly prisma: PrismaService, @Inject(ConfigService) private readonly config: ConfigService) {
    this.rexzy = new RexzyReadClient(config);
    this.ads4u = new Ads4uReadClient(config);
    this.byshop = new ByshopReadClient(config);
  }

  async registry() {
    const providers = await this.prisma.integrationProviders.findMany({ orderBy: { code: 'asc' }, select: { code: true, name: true, adapter_key: true, status: true, trust_level: true, fromIntegrationProviderAccountsProviderId: { select: { account_code: true, environment: true, read_enabled: true, live_order_enabled: true, status: true, fromIntegrationProviderCredentialsProviderAccountId: { select: { status: true } } } } } });
    const configured = (key: string) => Boolean(this.config.get<string>(key));
    const registeredIp = this.config.get<string>('REXZY_REGISTERED_IP') ?? null;
    return { primary_routes: PROVIDER_ROUTING, live_purchase_enabled: false, providers: providers.map((provider) => ({ ...provider, accounts: provider.fromIntegrationProviderAccountsProviderId.map((account) => ({ account_code: account.account_code, environment: account.environment, read_enabled: account.read_enabled, live_order_enabled: account.live_order_enabled, status: account.status, credential_records: account.fromIntegrationProviderCredentialsProviderAccountId.length })) })), local_credentials: { rexzy: configured('REXZY_API_KEY'), ads4u: configured('ADS4U_API_KEY'), byshop: configured('BYSHOP_APIKEY') }, api_clients_enabled: { rexzy: this.config.get<boolean>('REXZY_API_ENABLED') === true, ads4u: this.config.get<boolean>('ADS4U_API_ENABLED') === true, byshop: this.config.get<boolean>('BYSHOP_API_ENABLED') === true }, ads4u_catalog_commercial_use_approved: this.config.get<boolean>('ADS4U_COMMERCIAL_API_USE_APPROVED') === true, network_readiness: { provider: 'rexzy', registered_ip: registeredIp, detected_egress_ip: null, state: registeredIp ? 'OWNER_REGISTERED_IP_CONFIGURED_PROVIDER_VALIDATION_PENDING' : 'OWNER_MUST_REGISTER_EGRESS_IP', source: 'manual_owner_configuration_only' }, legacy_policy: { '24term': 'inactive_no_fallback', '24social': 'inactive_no_fallback' } };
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

  async catalogPreview(code: 'rexzy' | 'ads4u' | 'byshop', system: 'game-topup' | 'mobile-topup' | 'cash-card' = 'game-topup', page: Page = { page: 1, pageSize: 10 }) {
    try {
      if (code === 'rexzy') {
        const catalog = await this.rexzy.products(system);
        const items = [];
        const pageItems = catalog.items.slice((page.page - 1) * page.pageSize, page.page * page.pageSize);
        for (const item of pageItems) {
          const detail = await this.rexzy.product(system, item.company_id);
          const choices = detail.choices ?? [];
          const amounts = choices.map((choice) => String(choice.amount));
          items.push({ external_product_id: item.company_id, name: detail.name, image_url: detail.image_url ?? null, choices_count: choices.length, choices: choices.map((choice) => ({ amount: String(choice.amount), provider_cost: String(choice.price), description: choice.description ?? null })), amount_unique: new Set(amounts).size === amounts.length });
        }
        return { provider: code, system, product_count: catalog.items.length, preview_page: page.page, preview_page_size: page.pageSize, detail_count: items.length, package_count_in_preview: items.reduce((total, item) => total + item.choices_count, 0), currency: catalog.currency ?? null, currency_verified: Boolean(catalog.currency), items, mapping_status: 'NOT_MAPPED', import_preview: { calculated: false, reason: 'Provider registry persistence and target diff require an owner-approved database change preview' }, data_written: false };
      }
      if (code === 'byshop') {
        const products = await this.byshop.products();
        const pageItems = products.slice((page.page - 1) * page.pageSize, page.page * page.pageSize);
        return { provider: code, connection: 'direct_https', product_count: products.length, category_count: new Set(products.map((item) => item.category)).size, preview_page: page.page, preview_page_size: page.pageSize, items: pageItems.map((item) => ({ external_product_id: item.id, name: item.name, category: item.category, reseller_cost: item.price, stock: item.stock, status: item.status })), publication_state: 'internal_draft', data_written: false };
      }
      const services = await this.ads4u.services();
      const pageItems = services.slice((page.page - 1) * page.pageSize, page.page * page.pageSize);
      return { provider: code, product_count: services.length, service_count: services.length, category_count: new Set(services.map((item) => item.category)).size, preview_page: page.page, preview_page_size: page.pageSize, rate_currency: null, rate_currency_verified: false, rate_unit: 'not_verified', items: pageItems.map((item) => ({ external_product_id: String(item.service), name: item.name, service_type: item.type, category: item.category, provider_rate: String(item.rate), minimum: String(item.min), maximum: String(item.max), refill_supported: item.refill ?? null, cancel_supported: item.cancel ?? null, required_inputs: 'not_verified' })), data_written: false };
    } catch (error) {
      if (error instanceof ProviderReadError) throw new ServiceUnavailableException(`Provider read is unavailable (${error.code})`);
      throw new ServiceUnavailableException('Provider read is unavailable');
    }
  }

  async liveBalance(code: 'rexzy' | 'ads4u' | 'byshop') {
    try {
      if (code === 'rexzy') return { provider: code, data: await this.rexzy.balance('game-topup'), data_written: false };
      if (code === 'byshop') return { provider: code, data: await this.byshop.balance(), data_written: false };
      return { provider: code, data: await this.ads4u.balance(), data_written: false };
    } catch (error) {
      if (error instanceof ProviderReadError) throw new ServiceUnavailableException(`Provider read is unavailable (${error.code})`);
      throw new ServiceUnavailableException('Provider read is unavailable');
    }
  }

  validateCode(code: string): ProviderCode {
    if (['rexzy', 'ads4u', 'byshop', '24term', '24social'].includes(code)) return code as ProviderCode;
    throw new NotFoundException('Provider not found');
  }
}
