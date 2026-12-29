import { BadRequestException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { Ads4uReadClient } from './ads4u-read-client.js';
import { ByshopReadClient } from './byshop-read-client.js';
import { ProviderReadError, PROVIDER_READ_ERROR_CODES, PROVIDER_ROUTING } from './provider-contracts.js';
import { RexzyReadClient } from './rexzy-read-client.js';
import { providerCatalogReadiness } from './provider-catalog-readiness.js';
import { ads4uDraftSourceFingerprint, normalizeAds4uService, normalizeProviderCategory, normalizeProviderCategoryLabel, normalizeRexzyInputRequirements, projectStoredCatalogMetadata, rexzyImageReferenceState } from './provider-category-normalization.js';

type ProviderCode = 'rexzy' | 'ads4u' | 'byshop' | '24term' | '24social';
type Page = { page: number; pageSize: number };
const skipTake = (page: Page) => ({ skip: (page.page - 1) * page.pageSize, take: page.pageSize });
const balanceReadFlag = { rexzy: 'REXZY_API_ENABLED', ads4u: 'ADS4U_API_ENABLED', byshop: 'BYSHOP_API_ENABLED' } as const;
const syncRunErrorCodes = new Set<string>([
  ...PROVIDER_READ_ERROR_CODES,
  'database_transaction_timeout', 'database_constraint_failed', 'invalid_provider_response',
  'P2028', 'Error', 'ProviderReadError', 'ZodError',
  'catalog_sync_failed', 'catalog_sync_failed_error', 'sync_failed',
  // The catalog importer emits these fixed failure stages. Other strings remain redacted.
  'catalog_sync_failed_transaction_start',
  'catalog_sync_failed_advisory_lock',
  'catalog_sync_failed_load_existing',
  'catalog_sync_failed_classify_snapshot',
  'catalog_sync_failed_insert_products',
  'catalog_sync_failed_update_products',
  'catalog_sync_failed_refresh_unchanged',
  'catalog_sync_failed_mark_unavailable',
  'catalog_sync_failed_record_sync_items',
  'catalog_sync_failed_provider_details',
  'catalog_sync_failed_finalize_run',
]);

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
    const [rows, total] = await Promise.all([
      this.prisma.integrationProviderSyncRuns.findMany({
        where,
        ...skipTake(page),
        orderBy: [{ started_at: 'desc' }, { id: 'desc' }],
        select: {
          id: true, sync_type: true, status: true, complete_snapshot: true, items_seen: true,
          error_code: true, started_at: true, finished_at: true,
          relatedProviderAccountId: { select: { account_code: true, environment: true } },
        },
      }),
      this.prisma.integrationProviderSyncRuns.count({ where }),
    ]);
    const data = rows.map(({ error_code, ...row }) => ({
      ...row,
      completed_at: row.finished_at,
      error_code: error_code === null || syncRunErrorCodes.has(error_code) ? error_code : 'sync_failed',
    }));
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
    const [data, total] = await Promise.all([
      this.prisma.integrationProviderMappings.findMany({
        where,
        ...skipTake(page),
        orderBy: [{ updated_at: 'desc' }, { id: 'desc' }],
        select: {
          id: true, verification_state: true, region_match: true, input_match: true, active: true, reviewed_at: true,
          relatedInternalVariantId: {
            select: {
              id: true, name: true, status: true,
              relatedProductId: {
                select: {
                  id: true, status: true, published_at: true,
                  relatedMarketId: { select: { code: true, active: true } },
                },
              },
            },
          },
          relatedProviderVariantId: {
            select: {
              id: true, external_variant_id: true, name: true, availability: true,
              relatedProviderProductId: {
                select: {
                  external_product_id: true, name: true, sync_state: true,
                  relatedProviderAccountId: { select: { account_code: true, environment: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.integrationProviderMappings.count({ where }),
    ]);
    return { data, total, ...page };
  }

  async catalogReadiness(code: 'rexzy' | 'ads4u' | 'byshop') {
    // The report must describe one consistent snapshot of the development read-only account.
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const accounts = await tx.integrationProviderAccounts.findMany({
        where: {
          environment: 'production', account_code: 'development-read-only',
          read_enabled: true, live_order_enabled: false, relatedProviderId: { code },
        },
        take: 2,
        select: { id: true },
      });
      if (accounts.length !== 1) throw new NotFoundException('Read-only provider account is unavailable or ambiguous');
      return { provider: code, ...await providerCatalogReadiness(tx, accounts[0]!.id) };
    }, { isolationLevel: 'RepeatableRead', timeout: 30_000 });
  }

  async balances(code: ProviderCode, page: Page) {
    const where = { relatedProviderAccountId: { relatedProviderId: { code } } };
    const [data, total] = await Promise.all([this.prisma.integrationProviderBalanceSnapshots.findMany({ where, ...skipTake(page), orderBy: { observed_at: 'desc' }, select: { balance_numeric: true, currency_code: true, observed_at: true, relatedProviderAccountId: { select: { account_code: true, environment: true } } } }), this.prisma.integrationProviderBalanceSnapshots.count({ where })]);
    const liveReadEnabled = code === 'rexzy' || code === 'ads4u' || code === 'byshop'
      ? this.config.get<boolean>(balanceReadFlag[code]) === true
      : false;
    return { data: data.map((item) => ({ ...item, balance_numeric: item.balance_numeric.toString() })), total, ...page, live_read_enabled: liveReadEnabled };
  }

  async storedCategories(code: 'ads4u' | 'byshop') {
    // Return only the grouped source label and counts. Do not transfer provider payloads for this filter.
    const entries = await this.prisma.$queryRaw<Array<{ source_label: string; stored: number; unavailable: number }>>`
      SELECT product.source_payload_redacted ->> 'category' AS source_label, count(*)::int AS stored,
        count(*) FILTER (WHERE product.sync_state = 'unavailable')::int AS unavailable
      FROM integration.provider_products AS product
      JOIN integration.provider_accounts AS account ON account.id = product.provider_account_id
      JOIN integration.providers AS provider ON provider.id = account.provider_id
      WHERE provider.code = ${code}
        AND jsonb_typeof(product.source_payload_redacted -> 'category') = 'string'
      GROUP BY 1 ORDER BY 1`;
    const items = entries.flatMap(({ source_label, stored, unavailable }) => {
      if (source_label.length > 240 || /(?:bearer\s+|(?:api[_ -]?key|password|access[_ -]?token|secret)\s*[:=]\s*\S+)/iu.test(source_label)) return [];
      const label = normalizeProviderCategoryLabel(source_label);
      return label ? [{ value: source_label, label, stored, unavailable }] : [];
    });
    return { provider: code, source: 'stored_read_only' as const, data: items };
  }

  async catalogPreview(code: 'rexzy' | 'ads4u' | 'byshop', system: 'game-topup' | 'mobile-topup' | 'cash-card' = 'game-topup', page: Page = { page: 1, pageSize: 10 }, search?: string, category?: string, compact = false) {
    if (category !== undefined && code === 'rexzy') throw new BadRequestException('Filter Rexzy by system');
    if (compact && code !== 'rexzy') throw new BadRequestException('Compact preview is available for Rexzy only');
    // PostgreSQL LIKE metacharacters are literal in the operator's search.
    const term = search?.trim().slice(0, 120).replace(/[\\%_]/gu, '\\$&');
    const where = {
      relatedProviderAccountId: { relatedProviderId: { code } },
      ...(code === 'rexzy' ? { source_payload_redacted: { path: ['system'], equals: system } } : {}),
      ...(category !== undefined ? { source_payload_redacted: { path: ['category'], equals: category } } : {}),
      ...(term ? { OR: [
        { name: { contains: term, mode: 'insensitive' as const } },
        { external_product_id: { contains: term, mode: 'insensitive' as const } },
      ] } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.integrationProviderProducts.findMany({
        relationLoadStrategy: 'join',
        where, ...skipTake(page), orderBy: [{ external_product_id: 'asc' }, { id: 'asc' }],
        select: {
          id: true, external_product_id: true, name: true, sync_state: true, updated_at: true,
          source_payload_redacted: true,
          _count: { select: { fromIntegrationProviderVariantsProviderProductId: true } },
          fromIntegrationProviderVariantsProviderProductId: {
            ...(compact ? { where: { id: { in: [] } } } : {}),
            orderBy: { external_variant_id: 'asc' },
            select: {
              external_variant_id: true, name: true, availability: true, ...(code === 'rexzy' ? { input_contract: true } : {}),
              fromIntegrationProviderMappingsProviderVariantId: {
                  select: { id: true, verification_state: true, region_match: true, input_match: true, active: true, relatedInternalVariantId: {
                  select: { id: true, relatedProductId: { select: { id: true, status: true, row_version: true } } },
                } },
              },
              fromIntegrationProviderPricesProviderVariantId: {
                take: 1, orderBy: { observed_at: 'desc' },
                select: { cost_numeric: true, currency_code: true, pricing_basis: true, observed_at: true, fresh_until: true },
              },
            },
          },
        },
      }),
      this.prisma.integrationProviderProducts.count({ where }),
    ]);
    const items = rows.map((row) => {
      const payload = row.source_payload_redacted;
      const fields = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
      const scalar = (key: string) => {
        const value = fields[key];
        return typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number' ? value : null;
      };
      return {
        id: row.id, external_product_id: row.external_product_id, name: row.name, sync_state: row.sync_state, updated_at: row.updated_at,
        ...(compact ? { variant_count: row._count.fromIntegrationProviderVariantsProviderProductId } : {}),
        category: scalar('category'), service_type: scalar('service_type'),
        catalog_metadata: projectStoredCatalogMetadata(payload),
        category_suggestion: normalizeProviderCategory(code, row.external_product_id, payload),
        ...(code === 'rexzy' ? { image_reference_state: rexzyImageReferenceState(payload) } : {}),
        ...(code === 'ads4u' ? { service_metadata: normalizeAds4uService(row.external_product_id, payload),
          source_fingerprint: ads4uDraftSourceFingerprint(row) } : {}),
        minimum: scalar('minimum'), maximum: scalar('maximum'),
        refill_supported: scalar('refill'), cancel_supported: scalar('cancel'),
        variants: row.fromIntegrationProviderVariantsProviderProductId.map((variant) => ({
          external_variant_id: variant.external_variant_id, name: variant.name, availability: variant.availability,
          ...(code === 'rexzy' ? { input_requirements: normalizeRexzyInputRequirements(variant.input_contract) } : {}),
          catalog_links: variant.fromIntegrationProviderMappingsProviderVariantId?.map(link => ({
            mapping_id: link.id, product_id: link.relatedInternalVariantId.relatedProductId.id, variant_id: link.relatedInternalVariantId.id,
            status: link.relatedInternalVariantId.relatedProductId.status, product_version: link.relatedInternalVariantId.relatedProductId.row_version,
            verification_state: link.verification_state,
            region_match: link.region_match, input_match: link.input_match, active: link.active,
          })) ?? [],
          prices: variant.fromIntegrationProviderPricesProviderVariantId.map((price) => ({
            ...price, cost_numeric: price.cost_numeric.toString(),
          })),
        })),
      };
    });
    return { provider: code, source: 'stored_read_only' as const, ...(code === 'rexzy' ? { system } : {}),
      preview_page: page.page, preview_page_size: page.pageSize, product_count: total, items, data_written: false as const };
  }

  async rexzyPreviewVariants(productId: string, page: Page) {
    const product = await this.prisma.integrationProviderProducts.findFirst({
      where: { id: productId, relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Stored Rexzy product not found');
    const where = { provider_product_id: product.id };
    const [rows, total] = await Promise.all([
      this.prisma.integrationProviderVariants.findMany({
        relationLoadStrategy: 'join', where, ...skipTake(page),
        orderBy: [{ external_variant_id: 'asc' }, { id: 'asc' }],
        select: {
          external_variant_id: true, name: true, availability: true, input_contract: true,
          fromIntegrationProviderMappingsProviderVariantId: {
            select: { id: true, verification_state: true, region_match: true, input_match: true, active: true,
              relatedInternalVariantId: { select: { id: true, relatedProductId: { select: { id: true, status: true, row_version: true } } } } },
          },
          fromIntegrationProviderPricesProviderVariantId: {
            take: 1, orderBy: { observed_at: 'desc' },
            select: { cost_numeric: true, currency_code: true, pricing_basis: true, observed_at: true, fresh_until: true },
          },
        },
      }),
      this.prisma.integrationProviderVariants.count({ where }),
    ]);
    const data = rows.map(variant => ({
      external_variant_id: variant.external_variant_id, name: variant.name, availability: variant.availability,
      input_requirements: normalizeRexzyInputRequirements(variant.input_contract),
      catalog_links: variant.fromIntegrationProviderMappingsProviderVariantId.map(link => ({
        mapping_id: link.id, product_id: link.relatedInternalVariantId.relatedProductId.id,
        variant_id: link.relatedInternalVariantId.id, status: link.relatedInternalVariantId.relatedProductId.status,
        product_version: link.relatedInternalVariantId.relatedProductId.row_version,
        verification_state: link.verification_state, region_match: link.region_match, input_match: link.input_match, active: link.active,
      })),
      prices: variant.fromIntegrationProviderPricesProviderVariantId.map(price => ({ ...price, cost_numeric: price.cost_numeric.toString() })),
    }));
    return { product_id: product.id, data, total, ...page };
  }

  async liveBalance(code: 'rexzy' | 'ads4u' | 'byshop') {
    try {
      if (code === 'byshop') {
        const { money } = await this.byshop.balance();
        return { provider: code, data: { money }, data_written: false };
      }
      const { balance, currency } = await (code === 'rexzy' ? this.rexzy.balance('game-topup') : this.ads4u.balance());
      return { provider: code, data: { balance, currency }, data_written: false };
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
