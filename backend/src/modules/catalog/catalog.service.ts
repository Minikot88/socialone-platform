import { bundledArtworkWhere, projectProductImages, publicArtworkAssetSelect, publicArtworkAssetWhere, publicProductImageQuery, shippedArtworkUrl } from '../../common/public-artwork.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException, Optional, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { catalogProductQuerySchema } from '@socialone/contracts';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { isTransactionWriteConflict } from '../finance/finance-transaction-conflict.js';
import { validateConfiguredInput } from './input-validation.js';
import { applyPricingRule, isVariantAvailable, resolvePricingRule } from './pricing.js';
import { publicProductWhere } from './catalog-public-policy.js';
import type { publicationBlockers } from './publication-readiness.openapi.js';
import { normalizeRexzyInputRequirements } from '../integration/provider-category-normalization.js';
import { PublicCatalogCache } from '../../infrastructure/cache/public-catalog-cache.js';

const uuid = z.string().uuid();
export const pricingPreviewBaseMinorPattern = /^\d{1,18}$/u;
const productInput = z.object({ canonical_id: z.string().min(1).max(120), market_id: uuid, brand_id: uuid.optional(), product_type: z.enum(['game', 'social_service', 'gear', 'membership', 'mobile', 'prepaid']), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().min(1).max(240), description: z.string().max(10000).optional(), status: z.enum(['draft', 'published', 'archived']).default('draft') }).strict();
const draftProductUpdate = productInput.pick({ slug: true, name: true }).extend({
  description: z.string().max(10000).nullable(),
  row_version: z.number().int().min(1).max(2147483647),
  original: z.strictObject({ name: z.string(), slug: z.string(), description: z.string().nullable() }),
}).strict();
const variantInput = z.object({ sku: z.string().min(1).max(120), name: z.string().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']), status: z.enum(['active', 'inactive', 'retired']).default('active'), sort_order: z.number().int().min(0).default(0) }).strict();
export function isVariantStatusUpdate(raw: unknown): boolean {
  return raw !== null && typeof raw === 'object' && ('status' in raw || 'expected_status' in raw || 'expected_product_version' in raw);
}

const guardedVariantStatus = z.object({
  status: z.enum(['active', 'inactive', 'retired']),
  expected_status: z.enum(['active', 'inactive', 'retired']),
  expected_product_version: z.number().int().min(1).max(2147483646),
}).strict().refine(input => input.status !== input.expected_status, 'Status must change');
const adminPublicationInput = z.strictObject({
  status: z.enum(['published', 'draft']),
  row_version: z.number().int().min(1).max(2147483646),
});
const productImageInput = z.strictObject({
  asset_id: uuid,
  alt_text: z.string().trim().max(500).optional(),
  sort_order: z.number().int().min(0).max(2147483647).default(0),
  is_primary: z.boolean().default(false),
});
const priceInput = z.object({ currency_code: z.string().regex(/^[A-Z]{3}$/), retail_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), effective_from: z.string().datetime(), effective_until: z.string().datetime().optional() }).strict();
const initialPriceInput = z.object({
  product_id: uuid, variant_id: uuid, row_version: z.number().int().positive().max(2147483646),
  rule_id: uuid, rule_type: z.enum(['fixed_price', 'markup_rate', 'markup_fixed']),
  currency_code: priceInput.shape.currency_code, minor_unit: z.number().int().min(0).max(4),
  retail_minor: z.string().regex(/^(0|[1-9]\d{0,15})$/).refine(value => Number.isSafeInteger(Number(value))),
}).strict();
const pageInput = catalogProductQuerySchema;
const pricingRuleInput = z.object({ global_scope: z.boolean().default(false), provider_id: uuid.optional(), category_id: uuid.optional(), market_id: uuid.optional(), product_id: uuid.optional(), variant_id: uuid.optional(), currency_code: z.string().regex(/^[A-Z]{3}$/), rule_type: z.enum(['markup_rate', 'markup_fixed', 'fixed_price']), rate: z.string().regex(/^\d{1,3}(\.\d{1,8})?$/).optional(), fixed_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(), minimum_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).default(0), priority: z.number().int().min(0).max(10000).default(100), active: z.boolean().default(false) }).strict().superRefine((rule, ctx) => { if (Number(rule.global_scope) + Number(Boolean(rule.provider_id)) + Number(Boolean(rule.category_id)) + Number(Boolean(rule.market_id)) + Number(Boolean(rule.product_id)) + Number(Boolean(rule.variant_id)) !== 1) ctx.addIssue({ code: 'custom', message: 'Exactly one pricing scope is required' }); if (rule.rule_type === 'markup_rate' && rule.rate === undefined) ctx.addIssue({ code: 'custom', path: ['rate'], message: 'Percentage rules require a rate' }); if (rule.rule_type !== 'markup_rate' && rule.fixed_minor === undefined) ctx.addIssue({ code: 'custom', path: ['fixed_minor'], message: 'Fixed rules require fixed_minor' }); });
const inputSchema = z.object({ fields: z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50) }).strict().refine(
  input => new Set(input.fields.map(field => field.field_key)).size === input.fields.length,
  'Input field keys must be unique',
);
const marketInput = z.object({ code: z.string().regex(/^[A-Z0-9_-]{2,20}$/), name: z.string().min(2).max(120), locale: z.string().min(2).max(20), currency_code: z.string().regex(/^[A-Z]{3}$/), country_code: z.string().regex(/^[A-Z]{2}$/).optional(), active: z.boolean().default(true) }).strict();
const marketFields = { id: true, code: true, name: true, locale: true, currency_code: true, country_code: true, active: true, updated_at: true } as const;
const marketChange = marketInput.omit({ active: true }).partial().extend({
  active: z.boolean().optional(), expected_updated_at: z.string().datetime(),
}).strict();
const isGeneralStock = (item: { fromDigitalDeliveryCodesInventoryItemId: unknown }) => !item.fromDigitalDeliveryCodesInventoryItemId;
const validMembershipDelivery = (method: string | undefined) => method === 'code' || method === 'account' || method === 'manual';
const publicVariantWhere = { status: 'active', relatedProductId: publicProductWhere } satisfies Prisma.CatalogProductVariantsWhereInput;
const previewPaging = z.strictObject({ page: z.coerce.number().int().min(1).max(1_000_000).default(1) });
const previewQuery = previewPaging.extend({
  q: z.string().trim().max(120).optional(),
  productType: productInput.shape.product_type.optional(),
});
// Preview only rules understood by the input validator. Never return arbitrary JSON.
const previewInputRules = z.object({
  min: z.number().finite().optional(), max: z.number().finite().optional(),
  pattern: z.string().max(128).optional(), options: z.array(z.string().max(240)).max(100).optional(),
}).strip();
function projectPreviewInputRules(value: unknown) {
  const parsed = previewInputRules.safeParse(value);
  return parsed.success ? parsed.data : null;
}
const previewProductSelect = {
  id: true, name: true, product_type: true, status: true,
  relatedMarketId: { select: { name: true, code: true, active: true, currency_code: true } },
  fromCatalogProductCategoriesProductId: {
    orderBy: [{ relatedCategoryId: { name: 'asc' } }, { category_id: 'asc' }],
    take: 20, select: { relatedCategoryId: { select: { id: true, name: true, active: true } } },
  },
  fromCatalogProductImagesProductId: { ...publicProductImageQuery, take: 8 },
  _count: { select: { fromCatalogProductVariantsProductId: true } },
} as const satisfies Prisma.CatalogProductsSelect;

function previewCard(row: Prisma.CatalogProductsGetPayload<{ select: typeof previewProductSelect }>) {
  const images = projectProductImages(row.fromCatalogProductImagesProductId)
    .filter(image => image.artwork_url)
    .map(({ artwork_url, alt_text, is_primary }) => ({ artwork_url, alt_text, is_primary }));
  return {
    id: row.id, name: row.name, product_type: row.product_type, status: row.status,
    market: row.relatedMarketId, variant_count: row._count.fromCatalogProductVariantsProductId,
    categories: row.fromCatalogProductCategoriesProductId.map(link => link.relatedCategoryId),
    images,
  };
}

function readinessSelect(now: Date) {
  return {
    product_type: true, relatedMarketId: { select: { active: true, currency_code: true } },
    fromSocialServiceDetailsProductId: { select: { compliance_review: true } },
    fromCatalogProductCategoriesProductId: { where: { relatedCategoryId: { active: true } }, select: { category_id: true }, take: 1 },
    fromCatalogProductVariantsProductId: { where: { status: 'active' }, select: {
      id: true, fulfillment_mode: true,
      fromDigitalMembershipDetailsVariantId: { select: { delivery_method: true } },
      fromCatalogPricesVariantId: { where: { effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true }, },
      fromCatalogInventoryItemsVariantId: { where: { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: now } }] }, select: {
        id: true, fromDigitalDeliveryCodesInventoryItemId: { select: { id: true, allocated_order_item_id: true, redeemed_at: true } },
      } },
      fromIntegrationProviderMappingsInternalVariantId: { select: { active: true, verification_state: true, region_match: true, input_match: true,
        relatedProviderVariantId: { select: { availability: true, relatedProviderProductId: { select: { sync_state: true, relatedProviderAccountId: { select: { status: true, relatedProviderId: { select: { code: true, status: true } } } } } } } },
      } },
    } },
  } satisfies Prisma.CatalogProductsSelect;
}
type ReadinessProduct = Prisma.CatalogProductsGetPayload<{ select: ReturnType<typeof readinessSelect> }>;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, @Optional() private readonly config?: ConfigService, @Optional() private readonly cache?: PublicCatalogCache) {}

  async list(raw: unknown) {
    const query = pageInput.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { ...publicProductWhere, relatedMarketId: { active: true, ...(query.market ? { code: query.market } : {}) }, ...(query.brand ? { brand_id: query.brand } : {}), ...(query.productType ? { product_type: query.productType } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}), ...(query.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: query.category } } } : {}) };
    const skip = (query.page - 1) * query.pageSize;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, skip, take: query.pageSize, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, description: true, status: true, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: publicProductImageQuery, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromDigitalMembershipDetailsVariantId: { select: { delivery_method: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } }, _count: { select: { fromCatalogInventoryItemsVariantId: true } }, fromCatalogInventoryItemsVariantId: { where: { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] }, select: { id: true, fromDigitalDeliveryCodesInventoryItemId: { select: { allocated_order_item_id: true, redeemed_at: true } } } } } } } }),
    ]);
    return { data: data.map((product) => ({ ...product, fromCatalogProductImagesProductId: projectProductImages(product.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: product.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, stock_available: product.product_type === 'membership' && !validMembershipDelivery(variant.fromDigitalMembershipDetailsVariantId?.delivery_method) ? 0 : product.product_type === 'prepaid' || (product.product_type === 'membership' && variant.fromDigitalMembershipDetailsVariantId?.delivery_method === 'code') ? variant.fromCatalogInventoryItemsVariantId.filter(item => item.fromDigitalDeliveryCodesInventoryItemId && !item.fromDigitalDeliveryCodesInventoryItemId.allocated_order_item_id && !item.fromDigitalDeliveryCodesInventoryItemId.redeemed_at).length : variant._count.fromCatalogInventoryItemsVariantId ? variant.fromCatalogInventoryItemsVariantId.filter(isGeneralStock).length : null, _count: undefined, fromCatalogInventoryItemsVariantId: undefined, fromDigitalMembershipDetailsVariantId: undefined, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) })), page: query.page, pageSize: query.pageSize, total };
  }

  async markets() {
    const load = () => this.prisma.catalogMarkets.findMany({ where: { active: true }, orderBy: { code: 'asc' }, select: { id: true, code: true, name: true, locale: true, currency_code: true, country_code: true } });
    return this.cache ? this.cache.markets(load) : load();
  }

  async adminMarkets() {
    const markets = await this.prisma.catalogMarkets.findMany({
      orderBy: { code: 'asc' }, select: {
        ...marketFields,
        _count: { select: { fromCatalogProductsMarketId: { where: { status: 'published' } } } },
      },
    });
    return markets.map(({ _count, ...row }) => ({ ...row, published_count: _count.fromCatalogProductsMarketId }));
  }

  private async writeMarket<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
      return await this.prisma.$transaction(operation, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (isTransactionWriteConflict(error) || (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2003'].includes(error.code))) {
        throw new ConflictException('Market conflict. Reload and verify the code and references');
      }
      throw error;
    }
  }

  private async requireMarketReferences(tx: Prisma.TransactionClient, data: { locale: string; currency_code: string; country_code?: string | null }) {
    const language = await tx.masterLanguages.findUnique({ where: { locale: data.locale }, select: { active: true } });
    const currency = await tx.masterCurrencies.findUnique({ where: { code: data.currency_code }, select: { active: true } });
    const country = data.country_code ? await tx.masterCountries.findUnique({ where: { code: data.country_code }, select: { active: true } }) : null;
    if (!language?.active || !currency?.active || (data.country_code && !country?.active)) {
      throw new ConflictException('Market requires active reference data');
    }
  }

  async createMarket(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = marketInput.parse(raw);
    const market = await this.writeMarket(async tx => {
      if (input.active) await this.requireMarketReferences(tx, input);
      const result = await tx.catalogMarkets.create({ data: input, select: marketFields });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.market.create', entitySchema: 'catalog', entityType: 'markets', entityId: result.id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
    await this.cache?.invalidateMarkets();
    return market;
  }

  async updateMarket(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { expected_updated_at, ...input } = marketChange.parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const market = await this.writeMarket(async tx => {
      const current = await tx.catalogMarkets.findUnique({ where: { id }, select: marketFields });
      if (!current) throw new NotFoundException('Market not found');
      if (current.updated_at.toISOString() !== expected_updated_at) throw new ConflictException('Market changed. Reload before editing');
      const next = { ...current, ...input };
      const scopeChanged = next.code !== current.code || next.locale !== current.locale ||
        next.currency_code !== current.currency_code || next.country_code !== current.country_code;
      if (scopeChanged && await tx.catalogProducts.findFirst({ where: { market_id: id }, select: { id: true } })) {
        throw new ConflictException('Cannot change the scope of a market with existing products');
      }
      if (next.active) {
        await this.requireMarketReferences(tx, next);
        // A hidden listing must pass the full publication workflow before it can reappear.
        if (!current.active && await tx.catalogProducts.findFirst({ where: { market_id: id, status: 'published' }, select: { id: true } })) {
          throw new ConflictException('Withdraw published products before reopening the market');
        }
      }
      const updated_at = new Date(Math.max(Date.now(), current.updated_at.getTime() + 1));
      const result = await tx.catalogMarkets.update({ where: { id }, data: { ...input, updated_at }, select: marketFields });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.market.update', entitySchema: 'catalog', entityType: 'markets', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
    await this.cache?.invalidateMarkets();
    return market;
  }

  async adminProduct(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findUnique({ where: { id }, include: { fromCatalogProductVariantsProductId: { orderBy: { sort_order: 'asc' } }, fromCatalogProductCategoriesProductId: true, fromCatalogProductImagesProductId: true, fromCatalogProductTagsProductId: true } });
    if (!result) throw new NotFoundException('Product not found');
    const assets = await this.prisma.mediaAssets.findMany({
      where: bundledArtworkWhere, select: { ...publicArtworkAssetSelect, alt_text: true }, orderBy: { id: 'asc' },
    });
    const artwork_options = assets.flatMap(asset => {
      const artwork_url = shippedArtworkUrl(asset);
      return artwork_url ? [{ asset_id: asset.id, artwork_url, alt_text: asset.alt_text }] : [];
    });
    return { ...result, artwork_options };
  }

  async adminProducts(raw: unknown) {
    const query = pageInput.extend({ readiness: z.enum(['true', 'false']).optional() }).parse(raw);
    if (query.readiness === 'true' && query.pageSize > 25) throw new BadRequestException('Readiness pages are limited to 25 products');
    const where: Prisma.CatalogProductsWhereInput = {
      ...(query.market ? { relatedMarketId: { code: query.market } } : {}),
      ...(query.brand ? { brand_id: query.brand } : {}),
      ...(query.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: query.category } } } : {}),
      ...(query.productType ? { product_type: query.productType } : {}),
      ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } },
        { canonical_id: { contains: query.q, mode: 'insensitive' } }, { slug: { contains: query.q, mode: 'insensitive' } }] } : {}),
    };
    return this.prisma.$transaction(async tx => {
      const total = await tx.catalogProducts.count({ where });
      const data = await tx.catalogProducts.findMany({
        where, orderBy: [query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize, take: query.pageSize,
        select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true,
          name: true, status: true, published_at: true, row_version: true, created_at: true },
      });
      const page = { data, page: query.page, pageSize: query.pageSize, total };
      if (query.readiness !== 'true') return page;
      const ids = data.filter(item => item.status === 'draft').map(item => item.id);
      const now = new Date();
      const drafts = ids.length ? await tx.catalogProducts.findMany({
        where: { id: { in: ids }, status: 'draft' }, select: { id: true, ...readinessSelect(now) },
      }) : [];
      const results = new Map<string, Awaited<ReturnType<CatalogService['publicationReadiness']>>>();
      for (const product of drafts) {
        results.set(product.id, await this.evaluateReadiness(tx, product.id, product, now));
      }
      return { ...page, data: data.map(item => ({ ...item, readiness: results.get(item.id) ?? null })) };
    }, { isolationLevel: 'RepeatableRead', timeout: 30_000 });
  }

  async developmentPreview(raw: unknown) {
    const { page, q, productType } = previewQuery.parse(raw);
    const pageSize = 12;
    const term = q?.replace(/[\\%_]/gu, '\\$&');
    const where: Prisma.CatalogProductsWhereInput = {
      status: { in: ['draft', 'published'] },
      ...(productType ? { product_type: productType } : {}),
      ...(term ? { name: { contains: term, mode: 'insensitive' } } : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.catalogProducts.findMany({
        where, select: previewProductSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize, take: pageSize,
      }),
      this.prisma.catalogProducts.count({ where }),
    ], { isolationLevel: 'RepeatableRead' });
    return { data: data.map(previewCard), total, page, pageSize };
  }

  async developmentPreviewDetail(id: string, raw: unknown) {
    uuid.parse(id);
    const { page } = previewPaging.parse(raw);
    const pageSize = 12;
    const now = new Date();
    return this.prisma.$transaction(async tx => {
      const product = await tx.catalogProducts.findFirst({
        where: { id, status: { in: ['draft', 'published'] } },
        select: {
          ...previewProductSelect, description: true,
          fromGameGameDetailsProductId: { select: {
            game_code: true, region_policy: true, relatedPublisherBrandId: { select: { name: true } },
            fromGameGameServersGameId: {
              orderBy: [{ region_code: 'asc' }, { server_code: 'asc' }], take: 25,
              select: { region_code: true, server_code: true, label: true, active: true, verified_at: true },
            },
          } },
          fromCatalogProductVariantsProductId: {
            orderBy: [{ sort_order: 'asc' }, { id: 'asc' }], skip: (page - 1) * pageSize, take: pageSize,
            select: {
              id: true, sku: true, name: true, status: true, quantity: true, fulfillment_mode: true,
              fromGameVariantDetailsVariantId: { select: { game_currency: true, quantity: true, region_code: true } },
              fromIntegrationProviderMappingsInternalVariantId: {
                orderBy: { id: 'asc' }, take: 10, select: {
                  verification_state: true, active: true, region_match: true, input_match: true,
                  relatedProviderVariantId: { select: { external_variant_id: true, availability: true, input_contract: true,
                    relatedProviderProductId: { select: { external_product_id: true,
                      relatedProviderAccountId: { select: { relatedProviderId: { select: { code: true } } } },
                    } },
                    fromIntegrationProviderPricesProviderVariantId: { orderBy: { observed_at: 'desc' }, take: 1,
                      select: { cost_numeric: true, currency_code: true, pricing_basis: true, observed_at: true, fresh_until: true } },
                  } },
                },
              },
              relatedUnitId: { select: { name: true } },
              fromDigitalMembershipDetailsVariantId: { select: { delivery_method: true } },
              fromCatalogInputSchemasVariantId: {
                where: { status: { in: ['draft', 'published'] } }, orderBy: { version: 'desc' }, take: 1,
                select: { status: true, version: true, fromCatalogInputSchemaFieldsInputSchemaId: {
                  orderBy: [{ sort_order: 'asc' }, { field_key: 'asc' }], take: 50,
                  select: { field_key: true, label: true, value_type: true, required: true, sensitive: true, validation: true },
                } },
              },
              fromCatalogPricesVariantId: {
                where: { effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] },
                orderBy: [{ effective_from: 'desc' }, { id: 'asc' }], take: 1,
                select: { currency_code: true, retail_minor: true },
              },
              _count: { select: { fromCatalogInventoryItemsVariantId: true, fromIntegrationProviderMappingsInternalVariantId: true } },
            },
          },
        },
      });
      if (!product) throw new NotFoundException('Product not found');
      const variants = product.fromCatalogProductVariantsProductId;
      const codeIds: string[] = [];
      const generalIds: string[] = [];
      for (const row of variants) {
        const delivery = row.fromDigitalMembershipDetailsVariantId?.delivery_method;
        const membership = product.product_type === 'membership';
        if (membership && !validMembershipDelivery(delivery)) continue;
        const requiresCode = product.product_type === 'prepaid' || (membership && delivery === 'code');
        (requiresCode ? codeIds : generalIds).push(row.id);
      }
      const available = codeIds.length || generalIds.length ? await tx.catalogInventoryItems.groupBy({
        by: ['variant_id'], _count: { _all: true },
        where: { state: 'available', AND: [
          { OR: [{ expires_at: null }, { expires_at: { gt: now } }] },
          { OR: [
            { variant_id: { in: generalIds }, fromDigitalDeliveryCodesInventoryItemId: { is: null } },
            { variant_id: { in: codeIds }, fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } } },
          ] },
        ] },
      }) : [];
      const counts = new Map(available.map(row => [row.variant_id, row._count._all]));
      const stockTracked = new Set([...codeIds, ...generalIds]);
      const packages = [];
      for (const variant of variants) {
        const candidate = variant.fromCatalogPricesVariantId[0];
        let price = null;
        if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') === true && candidate?.currency_code === product.relatedMarketId.currency_code) {
          try {
            await this.assertPricePolicy(tx, variant.id, candidate.currency_code, candidate.retail_minor, now);
            price = { currency_code: candidate.currency_code, retail_minor: candidate.retail_minor.toString() };
          } catch (error) {
            if (!(error instanceof BadRequestException || error instanceof ConflictException || error instanceof NotFoundException)) throw error;
          }
        }
        const schema = variant.fromCatalogInputSchemasVariantId[0];
        packages.push({
          id: variant.id, sku: variant.sku ?? null, name: variant.name, status: variant.status, quantity: variant.quantity.toString(),
          game_currency: variant.fromGameVariantDetailsVariantId?.game_currency ?? null,
          game_quantity: variant.fromGameVariantDetailsVariantId?.quantity?.toString() ?? null,
          region_code: variant.fromGameVariantDetailsVariantId?.region_code ?? null,
          source_count: variant._count.fromIntegrationProviderMappingsInternalVariantId ?? (variant.fromIntegrationProviderMappingsInternalVariantId?.length ?? 0),
          sources: (variant.fromIntegrationProviderMappingsInternalVariantId ?? []).map(mapping => {
            const source = mapping.relatedProviderVariantId;
            const price = source.fromIntegrationProviderPricesProviderVariantId?.[0];
            const provider = source.relatedProviderProductId.relatedProviderAccountId.relatedProviderId.code;
            return { provider,
              product_id: source.relatedProviderProductId.external_product_id, variant_id: source.external_variant_id,
              availability: source.availability, verification_state: mapping.verification_state, active: mapping.active,
              region_match: mapping.region_match, input_match: mapping.input_match,
              input_requirements: provider === 'rexzy' ? normalizeRexzyInputRequirements(source.input_contract) : null,
              cost: price ? { ...price, cost_numeric: price.cost_numeric.toString() } : null };
          }),
          unit: variant.relatedUnitId.name, fulfillment_mode: variant.fulfillment_mode, price,
          stock_available: stockTracked.has(variant.id) && variant._count.fromCatalogInventoryItemsVariantId
            ? counts.get(variant.id) ?? 0 : null,
          input: schema ? { version: schema.version, status: schema.status, fields: schema.fromCatalogInputSchemaFieldsInputSchemaId
            .map(field => ({ ...field, validation: projectPreviewInputRules(field.validation) })) } : null,
        });
      }
      const game = product.fromGameGameDetailsProductId;
      return {
        product: { ...previewCard(product), description: product.description, game_code: game?.game_code ?? null,
          publisher: game?.relatedPublisherBrandId?.name ?? null, region_policy: game?.region_policy ?? null,
          servers: game?.fromGameGameServersGameId ?? [] },
        packages: { data: packages, total: product._count.fromCatalogProductVariantsProductId, page, pageSize },
        publication: await this.publicationReadiness(tx, id),
      };
    }, { isolationLevel: 'RepeatableRead' });
  }

  async adminVariants(raw: unknown) {
    const query = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), productType: z.enum(['game', 'social_service', 'gear', 'membership', 'mobile', 'prepaid']).optional(), status: z.enum(['active', 'inactive', 'retired']).optional() }).strict().parse(raw);
    const where: Prisma.CatalogProductVariantsWhereInput = { ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' as const } }, { sku: { contains: query.q, mode: 'insensitive' as const } }, { relatedProductId: { name: { contains: query.q, mode: 'insensitive' as const } } }] } : {}), relatedProductId: { product_type: query.productType ?? 'game' } };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.catalogProductVariants.findMany({ where, skip: (query.page - 1) * query.pageSize, take: query.pageSize, orderBy: [{ relatedProductId: { name: 'asc' } }, { sort_order: 'asc' }, { id: 'asc' }], select: { id: true, product_id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, status: true, sort_order: true, relatedProductId: { select: { name: true, product_type: true, row_version: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } }),
      this.prisma.catalogProductVariants.count({ where }),
    ]);
    return { data: data.map((variant) => ({ ...variant, quantity: variant.quantity.toString(), fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })), total, page: query.page, pageSize: query.pageSize };
  }

  async unlinkProduct(productId: string, kind: 'category' | 'image' | 'tag', linkId: string, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    uuid.parse(linkId);
    if (kind === 'category') {
      await this.changeDraftCategory(productId, linkId, false, actorId, requestId, correlationId);
      return { removed: true };
    }
    if (kind === 'image') {
      return this.changeDraftImage(productId, 'unlink', actorId, requestId, correlationId, async tx => {
        const removed = await tx.catalogProductImages.deleteMany({ where: { product_id: productId, id: linkId } });
        if (!removed.count) throw new NotFoundException('Image link not found');
        return { removed: true };
      });
    }
    await this.prisma.catalogProductTags.deleteMany({ where: { product_id: productId, tag_id: linkId } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `catalog.product.${kind}.unlink`, entitySchema: 'catalog', entityType: `product_${kind}s`, entityId: productId, outcome: 'success', requestId, correlationId });
    return { removed: true };
  }

  async addDraftCategory(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = z.strictObject({
      category_id: uuid,
      row_version: z.number().int().min(1).max(2147483646),
    }).parse(raw);
    const result = await this.changeDraftCategory(productId, input.category_id, true, actorId, requestId, correlationId, input.row_version);
    return { product_id: productId, category_id: input.category_id, row_version: result.row_version };
  }

  private async changeDraftCategory(productId: string, categoryId: string, add: boolean, actorId: string,
    requestId?: string, correlationId?: string, expectedVersion?: number) {
    uuid.parse(productId);
    uuid.parse(categoryId);
    return this.prisma.$transaction(async tx => {
      const [product] = await tx.$queryRaw<Array<{ id: string; status: string; row_version: number }>>`
        SELECT id, status, row_version FROM catalog.products WHERE id = ${productId}::uuid FOR UPDATE
      `;
      if (!product) throw new NotFoundException('Product not found');
      if (product.status !== 'draft' || (expectedVersion !== undefined && product.row_version !== expectedVersion)) {
        throw new ConflictException('Product changed or is no longer a draft; reload before editing');
      }
      if (add) {
        const category = await tx.masterCategories.findFirst({ where: { id: categoryId, active: true }, select: { id: true } });
        if (!category) throw new NotFoundException('Active category not found');
        const existing = await tx.catalogProductCategories.findFirst({ where: { product_id: productId, category_id: categoryId }, select: { category_id: true } });
        if (existing) throw new ConflictException('Category already linked');
        await tx.catalogProductCategories.create({ data: { product_id: productId, category_id: categoryId } });
      } else {
        const removed = await tx.catalogProductCategories.deleteMany({ where: { product_id: productId, category_id: categoryId } });
        if (!removed.count) throw new NotFoundException('Category link not found');
      }
      const updated = await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } }, select: { row_version: true } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `catalog.product.category.${add ? 'link' : 'unlink'}`,
        entitySchema: 'catalog', entityType: 'product_categories', entityId: productId, outcome: 'success', requestId, correlationId,
        changes: [{ fieldName: 'category_id', before: add ? null : categoryId, after: add ? categoryId : null, redactionClass: 'public' }] }, tx);
      return updated;
    });
  }

  async archiveProduct(id: string, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.update({ where: { id }, data: { status: 'archived', row_version: { increment: 1 } }, select: { id: true, status: true, row_version: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.archive', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async updateAdminVariant(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    if (raw && typeof raw === 'object' && 'status' in raw && !('expected_status' in raw)) {
      throw new BadRequestException('Status changes require the expected status and product version');
    }
    return this.setVariantStatus(id, raw, actorId, requestId, correlationId);
  }

  async retireFailedVariant(id: string, expectedStatus: string, productVersion: number, actorId: string, requestId?: string, correlationId?: string) {
    if (expectedStatus === 'retired') return;
    return this.setVariantStatus(id, { status: 'retired', expected_status: expectedStatus, expected_product_version: productVersion }, actorId, requestId, correlationId);
  }

  async setVariantStatus(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const guarded = raw && typeof raw === 'object' && ('expected_status' in raw || 'expected_product_version' in raw)
      ? guardedVariantStatus.parse(raw) : undefined;
    if (raw && typeof raw === 'object' && 'status' in raw && !guarded) {
      throw new BadRequestException('Status changes require the expected status and product version');
    }
    const input = guarded ?? variantInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    return this.prisma.$transaction(async tx => {
      const [current] = await tx.$queryRaw<{ product_id: string; row_version: number; status: string; product_status: string }[]>`
        SELECT p.id AS product_id, p.row_version, v.status, p.status AS product_status
        FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
        WHERE v.id = ${id}::uuid FOR UPDATE OF p, v
      `;
      if (!current) throw new NotFoundException('Variant not found');
      if (guarded && (current.status !== guarded.expected_status || current.row_version !== guarded.expected_product_version)) {
        throw new ConflictException('Variant or product changed; reload before saving');
      }
      const data = guarded ? { status: guarded.status } : {
        ...input, ...('quantity' in input && input.quantity ? { quantity: new Prisma.Decimal(input.quantity) } : {}),
      };
      const result = await tx.catalogProductVariants.update({ where: { id }, data, select: { id: true, status: true } });
      await tx.catalogProducts.update({ where: { id: current.product_id }, data: { row_version: { increment: 1 } } });
      if (current.product_status === 'published') await this.assertPublicationEligible(tx, current.product_id);
      await this.audit.record({
        actorUserId: actorId, actorType: 'user', action: 'catalog.variant.update',
        entitySchema: 'catalog', entityType: 'product_variants', entityId: id,
        outcome: 'success', requestId, correlationId,
        ...(guarded ? { changes: [{ fieldName: 'status', before: current.status, after: guarded.status, redactionClass: 'public' }] } : {}),
      }, tx);
      return guarded ? { ...result, product_version: current.row_version + 1 } : result;
    });
  }

  async detail(id: string) {
    uuid.parse(id);
    const product = await this.prisma.catalogProducts.findFirst({ where: { id, ...publicProductWhere }, select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, description: true, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: publicProductImageQuery, fromCatalogProductTagsProductId: { select: { tag_id: true } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } });
    if (!product) throw new NotFoundException('Product not found');
    return { ...product, fromCatalogProductImagesProductId: projectProductImages(product.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: product.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) };
  }

  async createProduct(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const data = productInput.parse(raw);
    if (data.status === 'published') throw new BadRequestException('Create a draft and complete publication eligibility first');
    const created = await this.prisma.catalogProducts.create({ data });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.create', entitySchema: 'catalog', entityType: 'products', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateProduct(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const data = productInput.partial().strict().parse(raw);
    if (!Object.keys(data).length) throw new BadRequestException('At least one field is required');
    if (data.status === 'published') {
      if (Object.keys(data).length !== 1) throw new BadRequestException('Publish separately after completing the draft');
      return this.prisma.$transaction(async tx => {
        await this.assertPublicationEligible(tx, id);
        const result = await tx.catalogProducts.update({ where: { id }, data: { status: 'published', published_at: new Date(), row_version: { increment: 1 } } });
        await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.update', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId }, tx);
        return result;
      }, { isolationLevel: 'Serializable' });
    }
    return this.prisma.$transaction(async tx => {
      const [prior] = await tx.$queryRaw<{ row_version: number }[]>`
        SELECT row_version FROM catalog.products WHERE id = ${id}::uuid FOR UPDATE
      `;
      if (!prior) throw new NotFoundException('Product not found');
      const changed = await tx.catalogProducts.updateMany({
        where: { id, row_version: prior.row_version },
        data: { ...data, ...(data.status === 'draft' ? { published_at: null } : {}), row_version: { increment: 1 } },
      });
      if (!changed.count) throw new ConflictException('Product changed; reload and retry');
      const result = await tx.catalogProducts.findUniqueOrThrow({ where: { id } });
      // Editing a published product must preserve the same gates as initial publication.
      if (result.status === 'published') await this.assertPublicationEligible(tx, id);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.update', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    }, { isolationLevel: 'Serializable' });
  }

  /** Publication never creates prices, mappings, stock or approvals. */
  async assertPublicationEligible(tx: Prisma.TransactionClient, id: string) {
    const [locked] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM catalog.products WHERE id = ${id}::uuid FOR UPDATE`;
    if (!locked) throw new NotFoundException('Product not found');
    await this.requirePublicationReadiness(tx, id);
  }

  private async requirePublicationReadiness(tx: Prisma.TransactionClient, id: string) {
    const result = await this.publicationReadiness(tx, id);
    if (!result.eligible) throw new BadRequestException({ message: 'Product is not eligible for publication', blockers: result.blockers });
  }

  async setAdminPublication(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { status, row_version } = adminPublicationInput.parse(raw);
    const expectedStatus = status === 'published' ? 'draft' : 'published';
    try {
      return await this.prisma.$transaction(async tx => {
        const [product] = await tx.$queryRaw<{ status: string; row_version: number }[]>`
          SELECT status, row_version FROM catalog.products WHERE id = ${id}::uuid FOR UPDATE
        `;
        if (!product) throw new NotFoundException('Product not found');
        if (product.status !== expectedStatus || product.row_version !== row_version) {
          throw new ConflictException('Product changed; reload before changing publication');
        }
        if (status === 'published') await this.requirePublicationReadiness(tx, id);
        const changed = await tx.catalogProducts.updateMany({
          where: { id, status: expectedStatus, row_version },
          data: { status, published_at: status === 'published' ? new Date() : null, row_version: { increment: 1 } },
        });
        if (changed.count !== 1) throw new ConflictException('Product changed; reload before changing publication');
        await this.audit.record({
          actorUserId: actorId, actorType: 'user', action: status === 'published' ? 'catalog.product.publish' : 'catalog.product.withdraw',
          entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId,
        }, tx);
        return { product_id: id, status, row_version: row_version + 1 };
      }, { isolationLevel: 'Serializable' });
    } catch (cause) {
      if (cause instanceof Prisma.PrismaClientKnownRequestError && isTransactionWriteConflict(cause)) {
        throw new ConflictException('Publication conflicted with another change; reload before retrying');
      }
      throw cause;
    }
  }

  publicationReadinessForAdmin(id: string) {
    return this.prisma.$transaction(tx => this.publicationReadiness(tx, id), { isolationLevel: 'RepeatableRead' });
  }

  async publicationReadiness(db: Prisma.TransactionClient | PrismaService, id: string) {
    uuid.parse(id);
    const now = new Date();
    const product = await db.catalogProducts.findUnique({ where: { id }, select: readinessSelect(now) });
    if (!product) throw new NotFoundException('Product not found');
    return this.evaluateReadiness(db, id, product, now);
  }

  private async evaluateReadiness(db: Prisma.TransactionClient | PrismaService, id: string, product: ReadinessProduct, now: Date) {
    const blockers: Array<typeof publicationBlockers[number]> = [];
    if (!product.relatedMarketId.active) blockers.push('MARKET_DISABLED');
    if (!(await this.hasDistributionApproval(db, id, now))) blockers.push('DISTRIBUTION_RIGHTS_REQUIRED');
    if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) blockers.push('APPROVED_PRICE_POLICY_REQUIRED');
    if (!product.fromCatalogProductCategoriesProductId.length) blockers.push('ACTIVE_CATEGORY_REQUIRED');
    if (product.product_type === 'social_service' && product.fromSocialServiceDetailsProductId?.compliance_review !== 'approved') blockers.push('COMPLIANCE_APPROVAL_REQUIRED');
    const priced = product.fromCatalogProductVariantsProductId.filter(v => v.fromCatalogPricesVariantId.some(p => p.currency_code === product.relatedMarketId.currency_code));
    // Every active variant is projected to the storefront. A valid sibling cannot authorize its price.
    if (!priced.length || priced.length !== product.fromCatalogProductVariantsProductId.length) blockers.push('EFFECTIVE_RETAIL_PRICE_REQUIRED');
    const policyPriced: typeof priced = [];
    if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') === true) {
      for (const variant of priced) {
        const price = variant.fromCatalogPricesVariantId[0];
        if (!price || price.currency_code !== product.relatedMarketId.currency_code) continue;
        try {
          await this.assertPricePolicy(db, variant.id, price.currency_code, price.retail_minor, now);
          policyPriced.push(variant);
        } catch (cause) {
          if (!(cause instanceof BadRequestException || cause instanceof ConflictException || cause instanceof NotFoundException)) throw cause;
        }
      }
      if (priced.length !== policyPriced.length) blockers.push('PRICE_POLICY_MATCH_REQUIRED');
    }
    let hasStock = false;
    let verified = true;
    for (const v of policyPriced) {
      const membership = product.product_type === 'membership';
      const delivery = v.fromDigitalMembershipDetailsVariantId?.delivery_method;
      if (membership && !validMembershipDelivery(delivery)) {
        verified = false;
        break;
      }
      const codeRequired = product.product_type === 'prepaid' || (membership && delivery === 'code');
      // Checkout fulfills automatic non-code items through a provider, even if no mapping was saved.
      const providerRequired = product.product_type === 'social_service' || (!codeRequired && v.fulfillment_mode === 'automatic');
      const mappings = v.fromIntegrationProviderMappingsInternalVariantId;
      const mappingReady = (!mappings.length && !providerRequired) || mappings.some(m => {
        const account = m.relatedProviderVariantId.relatedProviderProductId.relatedProviderAccountId;
        const provider = account.relatedProviderId;
        const permitted = account.status === 'active' && ['active', 'read_only'].includes(provider.status)
          && ['rexzy', 'ads4u', 'byshop'].includes(provider.code)
          && (provider.code !== 'ads4u' || this.config?.get('ADS4U_COMMERCIAL_API_USE_APPROVED') === true)
          && (provider.code !== 'byshop' || this.config?.get('BYSHOP_API_ENABLED') === true);
        return permitted && m.relatedProviderVariantId.availability === 'available'
          && ['staged', 'validated'].includes(m.relatedProviderVariantId.relatedProviderProductId.sync_state)
          && m.active && m.verification_state === 'verified' && ['exact', 'compatible'].includes(m.region_match) && ['exact', 'compatible'].includes(m.input_match);
      });
      if (!mappingReady) {
        verified = false;
        break;
      }
      const stockReady = codeRequired
        ? v.fromCatalogInventoryItemsVariantId.some(item => item.fromDigitalDeliveryCodesInventoryItemId &&
          !item.fromDigitalDeliveryCodesInventoryItemId.allocated_order_item_id && !item.fromDigitalDeliveryCodesInventoryItemId.redeemed_at)
        : v.fulfillment_mode === 'redirect' || v.fromCatalogInventoryItemsVariantId.some(isGeneralStock);
      if (stockReady) hasStock = true;
    }
    if (!verified || !hasStock) blockers.push('VERIFIED_AVAILABLE_VARIANT_REQUIRED');
    return { product_id: id, eligible: blockers.length === 0, blockers };
  }

  private async distributionScope(db: Prisma.TransactionClient | PrismaService, id: string) {
    const product = await db.catalogProducts.findUnique({ where: { id }, select: {
      id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, description: true, row_version: true,
      fromGameGameDetailsProductId: { select: { publisher_brand_id: true, game_code: true, region_policy: true } },
      fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, min_quantity: true, max_quantity: true, refill_supported: true, cancel_supported: true } },
      fromMarketplaceGearDetailsProductId: { select: { manufacturer_brand_id: true, specifications: true, warranty_months: true } },
      fromCatalogProductVariantsProductId: { select: {
        id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, status: true,
        fromGameVariantDetailsVariantId: { select: { game_id: true, game_currency: true, quantity: true, region_code: true, input_constraints: true } },
        fromSocialVariantDetailsVariantId: { select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } },
        fromDigitalMembershipDetailsVariantId: { select: { membership_brand_id: true, duration_days: true, delivery_method: true } },
        fromDigitalMobileDetailsVariantId: { select: { operator_brand_id: true, denomination_minor: true, currency_code: true } },
        fromDigitalPrepaidDetailsVariantId: { select: { denomination_minor: true, currency_code: true, redemption_terms: true, validity_days: true } },
        fromIntegrationProviderMappingsInternalVariantId: { select: {
          id: true, provider_variant_id: true, active: true, verification_state: true, region_match: true, input_match: true,
        } },
      } },
    } });
    if (!product) throw new NotFoundException('Product not found');
    const variants = product.fromCatalogProductVariantsProductId.map(variant => ({
      id: variant.id, sku: variant.sku, name: variant.name, quantity: variant.quantity, unit: variant.unit_id, fulfillment: variant.fulfillment_mode, status: variant.status,
      game: variant.fromGameVariantDetailsVariantId, social: variant.fromSocialVariantDetailsVariantId,
      membership: variant.fromDigitalMembershipDetailsVariantId, mobile: variant.fromDigitalMobileDetailsVariantId, prepaid: variant.fromDigitalPrepaidDetailsVariantId,
      mappings: [...variant.fromIntegrationProviderMappingsInternalVariantId].sort((a, b) => a.id.localeCompare(b.id)),
    })).sort((a, b) => a.id.localeCompare(b.id));
    const active = variants.filter(variant => variant.status === 'active');
    const detailPresent = product.product_type === 'game' ? Boolean(product.fromGameGameDetailsProductId)
      : product.product_type === 'social_service' ? Boolean(product.fromSocialServiceDetailsProductId)
      : product.product_type === 'gear' ? Boolean(product.fromMarketplaceGearDetailsProductId) : true;
    const complete = detailPresent && active.length > 0 && active.every(variant =>
      product.product_type === 'game' ? variant.game?.game_id === id
        : product.product_type === 'social_service' ? Boolean(variant.social)
          : product.product_type === 'membership' ? Boolean(variant.membership)
            : product.product_type === 'mobile' ? Boolean(variant.mobile)
              : product.product_type === 'prepaid' ? Boolean(variant.prepaid) : true);
    const fingerprint = createHash('sha256').update(JSON.stringify({
      id, canonical: product.canonical_id, market: product.market_id, brand: product.brand_id, type: product.product_type,
      slug: product.slug, name: product.name, description: product.description,
      game: product.fromGameGameDetailsProductId, social: product.fromSocialServiceDetailsProductId,
      gear: product.fromMarketplaceGearDetailsProductId, variants,
    }, (_, value: unknown) => typeof value === 'bigint' ? value.toString() : value)).digest('hex');
    return { marketId: product.market_id, fingerprint, version: product.row_version, complete };
  }

  async hasDistributionApproval(db: Prisma.TransactionClient | PrismaService, id: string, at = new Date()) {
    if (this.config?.get('CATALOG_DISTRIBUTION_RIGHTS_ENABLED') !== true) return false;
    const approval = await db.catalogDistributionApprovals.findUnique({ where: { product_id: id } });
    if (!approval || approval.status !== 'approved' || (approval.expires_at && approval.expires_at <= at)) return false;
    const scope = await this.distributionScope(db, id);
    return scope.complete && approval.market_id === scope.marketId && approval.scope_fingerprint === scope.fingerprint;
  }

  async distributionApprovalForAdmin(id: string) {
    uuid.parse(id);
    if (this.config?.get('CATALOG_DISTRIBUTION_RIGHTS_ENABLED') !== true) return { enabled: false };
    return this.prisma.$transaction(async tx => {
      const scope = await this.distributionScope(tx, id);
      const approval = await tx.catalogDistributionApprovals.findUnique({ where: { product_id: id },
        select: { status: true, expires_at: true, reviewed_at: true, scope_fingerprint: true, evidence_ref: true } });
      return { enabled: true, market_id: scope.marketId, product_version: scope.version, scope_fingerprint: scope.fingerprint, scope_complete: scope.complete, approval };
    }, { isolationLevel: 'RepeatableRead' });
  }

  async setDistributionApproval(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = z.strictObject({ status: z.enum(['approved', 'revoked']),
      expected_scope_fingerprint: z.string().regex(/^[0-9a-f]{64}$/), expected_product_version: z.number().int().min(1).max(2147483646), evidence_ref: z.string().trim().min(3).max(200), expires_at: z.string().datetime().nullable().optional(),
    }).parse(raw);
    if (this.config?.get('CATALOG_DISTRIBUTION_RIGHTS_ENABLED') !== true) {
      throw new ServiceUnavailableException('Distribution rights migration is not enabled');
    }
    const expires = input.expires_at ? new Date(input.expires_at) : null;
    if (input.status === 'approved' && expires && expires <= new Date()) throw new BadRequestException('Approval must not be expired');
    return this.prisma.$transaction(async tx => {
      const [product] = await tx.$queryRaw<{ status: string; row_version: number }[]>`SELECT status, row_version FROM catalog.products WHERE id = ${id}::uuid FOR UPDATE`;
      if (!product) throw new NotFoundException('Product not found');
      if (product.row_version !== input.expected_product_version) throw new ConflictException('Product changed; reload before reviewing');
      if (product.status === 'published' && input.status === 'approved') throw new ConflictException('Unpublish before changing distribution approval');
      const scope = await this.distributionScope(tx, id);
      if (input.status === 'approved' && !scope.complete) throw new ConflictException('Complete product and variant details before approving');
      if (scope.fingerprint !== input.expected_scope_fingerprint) throw new ConflictException('Distribution scope changed; reload before approving');
      const approval = await tx.catalogDistributionApprovals.upsert({ where: { product_id: id },
        create: { product_id: id, market_id: scope.marketId, actor_id: actorId, status: input.status, scope_fingerprint: scope.fingerprint, evidence_ref: input.evidence_ref, expires_at: expires },
        update: { market_id: scope.marketId, actor_id: actorId, status: input.status, scope_fingerprint: scope.fingerprint, evidence_ref: input.evidence_ref, expires_at: expires, reviewed_at: new Date() },
        select: { product_id: true, market_id: true, status: true, expires_at: true, reviewed_at: true },
      });
      await tx.catalogProducts.update({ where: { id }, data: {
        row_version: { increment: 1 }, ...(input.status === 'revoked' && product.status === 'published' ? { status: 'draft', published_at: null } : {}),
      } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.distribution.' + input.status,
        entitySchema: 'catalog', entityType: 'distribution_approvals', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      return approval;
    }, { isolationLevel: 'Serializable' });
  }

  async updateDraftProduct(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { row_version, original, ...data } = draftProductUpdate.parse(raw);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.catalogProducts.updateMany({
        where: { id, row_version, status: 'draft', ...original },
        data: { ...data, row_version: { increment: 1 } },
      }).catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new BadRequestException('Product slug is already in use');
        throw error;
      });
      if (!updated.count) {
        const current = await tx.catalogProducts.findUnique({ where: { id }, select: { id: true } });
        if (!current) throw new NotFoundException('Product not found');
        throw new ConflictException('Product changed; reload the draft before editing');
      }
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.update', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      return tx.catalogProducts.findUniqueOrThrow({ where: { id }, select: { id: true, name: true, slug: true, description: true, status: true, row_version: true } });
    });
  }

  async createVariant(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    const data = variantInput.parse(raw);
    return this.prisma.$transaction(async tx => {
      const product = await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } }, select: { row_version: true, status: true } });
      if (product.status === 'published') throw new ConflictException('Unpublish before adding a variant');
      const result = await tx.catalogProductVariants.create({ data: { ...data, product_id: productId, quantity: new Prisma.Decimal(data.quantity) } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.variant.create', entitySchema: 'catalog', entityType: 'product_variants', entityId: result.id, outcome: 'success', requestId, correlationId }, tx);
      return { ...result, product_version: product.row_version };
    });
  }

  async initializeDraftScope(productId: string, type: string, variantId: string | null, action: string, actorId: string,
    initialize: (tx: Prisma.TransactionClient) => Promise<unknown>, requestId?: string, correlationId?: string) {
    return this.prisma.$transaction(async tx => {
      const [product] = await tx.$queryRaw<{ id: string; status: string }[]>`
        SELECT id, status FROM catalog.products WHERE id = ${productId}::uuid AND product_type = ${type} FOR UPDATE
      `;
      if (!product) throw new NotFoundException('Product not found');
      if (product.status !== 'draft') throw new ConflictException('Return the product to draft before initializing details');
      if (variantId && !(await tx.catalogProductVariants.findFirst({ where: { id: variantId, product_id: productId }, select: { id: true } }))) {
        throw new NotFoundException('Product variant not found');
      }
      await initialize(tx);
      await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action, entitySchema: 'catalog',
        entityType: variantId ? 'product_variants' : 'products', entityId: variantId ?? productId, outcome: 'success', requestId, correlationId }, tx);
    }, { isolationLevel: 'Serializable' });
  }

  async linkProduct(productId: string, kind: 'category' | 'image' | 'tag', raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    if (kind === 'image') return this.linkProductImage(productId, productImageInput.parse(raw), actorId, requestId, correlationId);
    if (kind === 'category') {
      const { category_id } = z.strictObject({ category_id: uuid }).parse(raw);
      await this.changeDraftCategory(productId, category_id, true, actorId, requestId, correlationId);
      return { product_id: productId, category_id };
    }
    const input = z.strictObject({ tag_id: uuid }).parse(raw);
    const result = await this.prisma.catalogProductTags.create({ data: { product_id: productId, ...input } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.tag.link', entitySchema: 'catalog', entityType: 'product_tags', entityId: productId, outcome: 'success', requestId, correlationId });
    return result;
  }

  private async linkProductImage(productId: string, input: z.infer<typeof productImageInput>, actorId: string, requestId?: string, correlationId?: string) {
    return this.changeDraftImage(productId, 'link', actorId, requestId, correlationId, async tx => {
      await this.requireArtwork(tx, input.asset_id);
      return tx.catalogProductImages.create({ data: { product_id: productId, ...input } });
    }, input.is_primary);
  }

  async setDraftPrimaryImage(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    const { asset_id, row_version } = z.strictObject({ asset_id: uuid, row_version: adminPublicationInput.shape.row_version }).parse(raw);
    return this.changeDraftImage(productId, 'primary', actorId, requestId, correlationId, async (tx, version) => {
      if (version !== row_version) throw new ConflictException('Product changed; reload before selecting artwork');
      await this.requireArtwork(tx, asset_id);
      await tx.catalogProductImages.updateMany({
        where: { product_id: productId, is_primary: true, asset_id: { not: asset_id } }, data: { is_primary: false },
      });
      await tx.catalogProductImages.upsert({
        where: { product_id_asset_id: { product_id: productId, asset_id } },
        create: { product_id: productId, asset_id, is_primary: true }, update: { is_primary: true },
      });
      return { product_id: productId, asset_id, row_version: version + 1 };
    }, true);
  }

  private async requireArtwork(tx: Prisma.TransactionClient, id: string) {
    const asset = await tx.mediaAssets.findFirst({
      where: { id, ...publicArtworkAssetWhere }, select: { mime_type: true, storage_key: true, sha256: true },
    });
    if (!asset || !shippedArtworkUrl(asset)) throw new BadRequestException('Only approved artwork available on the storefront can be attached');
  }

  private async changeDraftImage<T>(productId: string, action: 'link' | 'primary' | 'unlink', actorId: string,
    requestId: string | undefined, correlationId: string | undefined,
    change: (tx: Prisma.TransactionClient, version: number) => Promise<T>, primary = false) {
    try {
      return await this.prisma.$transaction(async tx => {
        const [product] = await tx.$queryRaw<{ status: string; row_version: number }[]>`
          SELECT status, row_version FROM catalog.products WHERE id = ${productId}::uuid FOR UPDATE
        `;
        if (!product) throw new NotFoundException('Product not found');
        if (product.status !== 'draft') throw new ConflictException('Return the product to draft before changing artwork');
        const result = await change(tx, product.row_version);
        await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } } });
        await this.audit.record({
          actorUserId: actorId, actorType: 'user', action: `catalog.product.image.${action}`, entitySchema: 'catalog',
          entityType: 'product_images', entityId: productId, outcome: 'success', requestId, correlationId,
        }, tx);
        return result;
      }, { isolationLevel: 'Serializable' });
    } catch (cause) {
      if (cause instanceof Prisma.PrismaClientKnownRequestError && cause.code === 'P2002') {
        throw new ConflictException(primary
          ? 'Artwork already linked or product already has a primary image'
          : 'Product already links this artwork');
      }
      if (cause instanceof Prisma.PrismaClientKnownRequestError && isTransactionWriteConflict(cause)) {
        throw new ConflictException('Artwork attachment conflicted with another change; reload before retrying');
      }
      throw cause;
    }
  }

  private async initialPrice(tx: Prisma.TransactionClient, variantId: string, at: Date) {
    const variant = await tx.catalogProductVariants.findUnique({ where: { id: variantId }, select: {
      status: true, relatedProductId: { select: { id: true, status: true, row_version: true, relatedMarketId: { select: { currency_code: true } } } },
      fromCatalogPricesVariantId: { take: 1, select: { id: true } },
    } });
    if (!variant) throw new NotFoundException('Variant not found');
    const product = variant.relatedProductId;
    if (product.status !== 'draft' || variant.status === 'retired' || variant.fromCatalogPricesVariantId.length) {
      throw new ConflictException('Initial pricing requires an unpriced draft variant');
    }
    const currency = product.relatedMarketId.currency_code;
    const unit = await tx.masterCurrencies.findUnique({ where: { code: currency }, select: { active: true, minor_unit: true } });
    if (!unit?.active) throw new ConflictException('Inactive currency');
    const { expected, rule } = await this.policyPrice(tx, variantId, currency, at);
    return initialPriceInput.parse({
      product_id: product.id, variant_id: variantId, row_version: product.row_version,
      currency_code: currency, minor_unit: unit.minor_unit, retail_minor: expected.toString(),
      rule_id: rule.id, rule_type: rule.rule_type,
    });
  }

  async previewInitialPrice(variantId: string) {
    uuid.parse(variantId);
    if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) return { enabled: false as const };
    return this.prisma.$transaction(async tx => ({
      enabled: true as const, proposal: await this.initialPrice(tx, variantId, new Date()),
    }), { isolationLevel: 'RepeatableRead' });
  }

  async applyInitialPrice(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const proposal = initialPriceInput.parse(raw);
    if (proposal.variant_id !== uuid.parse(variantId)) throw new BadRequestException('Variant mismatch');
    if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) {
      throw new ServiceUnavailableException('Owner-approved catalog pricing policy is required');
    }
    try {
      return await this.prisma.$transaction(async tx => {
        await this.lockPriceTarget(tx, variantId);
        const start = new Date();
        const current = await this.initialPrice(tx, variantId, start);
        if ((Object.keys(current) as (keyof typeof current)[]).some(key => proposal[key] !== current[key])) {
          throw new ConflictException('Price proposal changed. Preview again');
        }
        const created = await this.recordPrice(tx, current.product_id, variantId, current.currency_code, BigInt(current.retail_minor),
          start, null, undefined, actorId, requestId, correlationId);
        return { ...current, price_id: created.id, row_version: current.row_version + 1, effective_from: start.toISOString() };
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (isTransactionWriteConflict(error) || (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) {
        throw new ConflictException('Price changed. Reload the draft');
      }
      throw error;
    }
  }

  private async lockPriceTarget(tx: Prisma.TransactionClient, variantId: string) {
    const [variant] = await tx.$queryRaw<{ product_id: string }[]>`
      SELECT p.id AS product_id FROM catalog.products p
      JOIN catalog.product_variants v ON v.product_id = p.id
      WHERE v.id = ${variantId}::uuid FOR UPDATE OF p, v
    `;
    if (!variant) throw new NotFoundException('Variant not found');
    return variant.product_id;
  }

  private async recordPrice(tx: Prisma.TransactionClient, productId: string, variantId: string, currency: string,
    amount: bigint, start: Date, end: Date | null, previous: bigint | undefined, actorId: string, requestId?: string, correlationId?: string) {
    const created = await tx.catalogPrices.create({ data: { variant_id: variantId, currency_code: currency, retail_minor: amount, effective_from: start, effective_until: end } });
    await tx.catalogPriceHistory.create({ data: { variant_id: variantId, currency_code: currency, old_minor: previous, new_minor: amount, actor_user_id: actorId, reason: 'Admin price change', effective_at: start } });
    await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.price.set', entitySchema: 'catalog', entityType: 'prices', entityId: created.id, outcome: 'success', requestId, correlationId }, tx);
    return created;
  }

  async setPrice(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = priceInput.parse(raw);
    const start = new Date(input.effective_from);
    const end = input.effective_until ? new Date(input.effective_until) : null;
    if (end && end <= start) throw new BadRequestException('effective_until must follow effective_from');
    const nextMinor = BigInt(input.retail_minor);
    if (this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) {
      throw new ServiceUnavailableException('Owner-approved catalog pricing policy is required');
    }
    const price = await this.prisma.$transaction(async (tx) => {
      const productId = await this.lockPriceTarget(tx, variantId);
      await this.assertPricePolicy(tx, variantId, input.currency_code, nextMinor, start);
      const existing = await tx.catalogPrices.findFirst({
        where: { variant_id: variantId, currency_code: input.currency_code, effective_from: start },
        select: { id: true },
      });
      if (existing) throw new ConflictException('A price already starts at that time for this variant and currency');
      const previous = await tx.catalogPrices.findFirst({ where: { variant_id: variantId, currency_code: input.currency_code, effective_from: { lte: start }, OR: [{ effective_until: null }, { effective_until: { gt: start } }] }, orderBy: { effective_from: 'desc' } });
      return this.recordPrice(tx, productId, variantId, input.currency_code, nextMinor, start, end, previous?.retail_minor, actorId, requestId, correlationId);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    return { ...price, retail_minor: price.retail_minor.toString() };
  }

  async assertPricePolicy(tx: Prisma.TransactionClient | PrismaService, variantId: string, currency: string, amount: bigint, effectiveAt: Date) {
    const { expected } = await this.policyPrice(tx, variantId, currency, effectiveAt);
    if (amount !== expected) throw new BadRequestException('Price does not match the active pricing rule');
  }

  private async policyPrice(tx: Prisma.TransactionClient | PrismaService, variantId: string, currency: string, effectiveAt: Date) {
    const variant = await tx.catalogProductVariants.findUnique({ where: { id: variantId }, select: {
      relatedProductId: { select: { id: true, market_id: true, relatedMarketId: { select: { currency_code: true } },
        fromCatalogProductCategoriesProductId: { where: { relatedCategoryId: { active: true } }, select: { category_id: true } } } },
      fromIntegrationProviderMappingsInternalVariantId: { where: { active: true, verification_state: 'verified', region_match: { in: ['exact', 'compatible'] }, input_match: { in: ['exact', 'compatible'] } }, select: {
        relatedProviderVariantId: { select: { id: true, relatedProviderProductId: { select: { relatedProviderAccountId: { select: { provider_id: true, status: true } } } },
          fromIntegrationProviderPricesProviderVariantId: { where: { currency_code: currency, observed_at: { lte: effectiveAt } }, orderBy: { observed_at: 'desc' }, take: 1,
            select: { cost_numeric: true, pricing_basis: true, fresh_until: true } } } },
      } },
    } });
    if (!variant) throw new NotFoundException('Variant not found');
    const product = variant.relatedProductId;
    if (product.relatedMarketId.currency_code !== currency) throw new BadRequestException('Price currency must match the product market');
    const mappings = variant.fromIntegrationProviderMappingsInternalVariantId.filter(m =>
      m.relatedProviderVariantId.relatedProviderProductId.relatedProviderAccountId.status === 'active');
    if (mappings.length > 1) throw new ConflictException('Pricing requires an unambiguous provider mapping');
    const mapping = mappings[0]?.relatedProviderVariantId;
    const providerId = mapping?.relatedProviderProductId.relatedProviderAccountId.provider_id;
    const categoryIds = product.fromCatalogProductCategoriesProductId.map(link => link.category_id);
    const scopeV2 = this.config?.get('CATALOG_PRICING_SCOPE_V2_ENABLED') === true;
    const rules = await tx.catalogPricingRules.findMany({ where: { active: true, currency_code: currency,
      OR: [{ variant_id: variantId }, { product_id: product.id }, { market_id: product.market_id },
        ...(scopeV2 ? [{ global_scope: true }, { category_id: { in: categoryIds } }, ...(providerId ? [{ provider_id: providerId }] : [])] : [])] },
      select: { id: true, market_id: true, product_id: true, variant_id: true, priority: true, rule_type: true, rate: true, fixed_minor: true, minimum_minor: true,
        ...(scopeV2 ? { global_scope: true, provider_id: true, category_id: true } : {}) },
    });
    let rule: typeof rules[number] | null;
    try {
      rule = resolvePricingRule(rules, { marketId: product.market_id, productId: product.id, variantId, categoryIds, providerId });
    } catch (cause) {
      if (cause instanceof RangeError) throw new ConflictException('Ambiguous pricing rules');
      throw cause;
    }
    if (!rule || !['fixed_price', 'markup_rate', 'markup_fixed'].includes(rule.rule_type)) {
      throw new BadRequestException('An active matching pricing rule is required');
    }
    if (rule.minimum_minor < 0n || (rule.rule_type === 'markup_rate' && !rule.rate) ||
        (rule.rule_type !== 'markup_rate' && (rule.fixed_minor === null || rule.fixed_minor < 0n))) {
      throw new BadRequestException('The active pricing rule is incomplete');
    }
    let base = 0n;
    if (rule.rule_type !== 'fixed_price') {
      const cost = mapping?.fromIntegrationProviderPricesProviderVariantId[0];
      if (!cost || !['provider_package_total', 'provider_reseller_total'].includes(cost.pricing_basis) ||
          (cost.fresh_until && cost.fresh_until <= effectiveAt)) throw new BadRequestException('Verified provider cost is required');
      const unit = await tx.masterCurrencies.findUnique({ where: { code: currency }, select: { minor_unit: true, active: true } });
      if (!unit?.active || unit.minor_unit < 0 || unit.minor_unit > 4) throw new BadRequestException('Active currency precision is required');
      const minor = cost.cost_numeric.mul(new Prisma.Decimal(10).pow(unit.minor_unit));
      if (!minor.isInteger() || minor.isNegative()) throw new BadRequestException('Provider cost cannot be represented in minor units');
      base = BigInt(minor.toFixed(0));
    }
    const expected = applyPricingRule(base, { rule_type: rule.rule_type as 'fixed_price' | 'markup_rate' | 'markup_fixed',
      rate: rule.rate?.toFixed() ?? null, fixed_minor: rule.fixed_minor, minimum_minor: rule.minimum_minor });
    return { expected, rule };
  }

  async configureInput(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const { fields } = inputSchema.parse(raw);
    const result = await this.prisma.$transaction(async (tx) => {
      const [product] = await tx.$queryRaw<{ id: string; status: string }[]>`
        SELECT p.id, p.status FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
        WHERE v.id = ${variantId}::uuid FOR UPDATE OF p, v
      `;
      if (!product) throw new NotFoundException('Variant not found');
      const latest = await tx.catalogInputSchemas.findFirst({ where: { variant_id: variantId }, orderBy: { version: 'desc' }, select: { version: true } });
      const schema = await tx.catalogInputSchemas.create({ data: { variant_id: variantId, schema_key: `variant-${variantId}`, version: (latest?.version ?? 0) + 1, status: 'published', published_at: new Date() } });
      await tx.catalogInputSchemaFields.createMany({ data: fields.map((field) => ({ ...field, input_schema_id: schema.id, validation: field.validation as Prisma.InputJsonValue })) });
      await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
      if (product.status === 'published') await this.assertPublicationEligible(tx, product.id);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.input_schema.publish', entitySchema: 'catalog', entityType: 'input_schemas', entityId: schema.id, outcome: 'success', requestId, correlationId }, tx);
      return tx.catalogInputSchemas.findUniqueOrThrow({ where: { id: schema.id }, include: { fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' } } } });
    });
    return result;
  }

  async validateInput(variantId: string, values: unknown) {
    uuid.parse(variantId);
    const schema = await this.prisma.catalogInputSchemas.findFirst({ where: { variant_id: variantId, status: 'published', relatedVariantId: publicVariantWhere }, orderBy: { version: 'desc' }, include: { fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' } } } });
    if (!schema) throw new NotFoundException('Input requirements not found');
    return validateConfiguredInput(schema.fromCatalogInputSchemaFieldsInputSchemaId, values);
  }

  async inputRequirements(variantId: string) {
    uuid.parse(variantId);
    const schema = await this.prisma.catalogInputSchemas.findFirst({ where: { variant_id: variantId, status: 'published', relatedVariantId: publicVariantWhere }, orderBy: { version: 'desc' }, select: { schema_key: true, version: true, fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' }, select: { field_key: true, label: true, value_type: true, required: true, sensitive: true, validation: true, sort_order: true } } } });
    if (!schema) throw new NotFoundException('Input requirements not found');
    return { ...schema, fields: schema.fromCatalogInputSchemaFieldsInputSchemaId };
  }

  async setInventory(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = z.object({ state: z.enum(['available', 'reserved', 'consumed', 'void']), quantity: z.number().int().min(1).max(1000).default(1), reason: z.string().trim().min(3).max(300) }).strict().parse(raw);
    const ids = await this.prisma.$transaction(async (tx) => {
      const [variant] = await tx.$queryRaw<{ product_id: string; fulfillment_mode: string }[]>`
        SELECT p.id AS product_id, v.fulfillment_mode FROM catalog.products p
        JOIN catalog.product_variants v ON v.product_id = p.id
        WHERE v.id = ${variantId}::uuid FOR UPDATE OF p, v
      `;
      if (!variant) throw new NotFoundException('Variant not found');
      if (variant.fulfillment_mode === 'redirect') throw new BadRequestException('Inventory does not apply to redirected fulfillment');
      const created: string[] = [];
      for (let n = 0; n < input.quantity; n += 1) {
        const item = await tx.catalogInventoryItems.create({ data: { variant_id: variantId, state: input.state, external_ref: `manual-stock:${randomUUID()}` } });
        const movementType = input.state === 'reserved' ? 'reserve' : input.state === 'consumed' ? 'consume' : input.state === 'void' ? 'void' : 'release';
        await tx.catalogInventoryMovements.create({ data: { inventory_item_id: item.id, movement_type: movementType, to_state: input.state, actor_user_id: actorId, reason: input.reason } });
        created.push(item.id);
      }
      await tx.catalogProducts.update({ where: { id: variant.product_id }, data: { row_version: { increment: 1 } } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.inventory.adjust', entitySchema: 'catalog', entityType: 'inventory_items', entityId: variantId, outcome: 'success', reason: input.reason, requestId, correlationId }, tx);
      return created;
    });
    return { adjusted: ids.length };
  }

  async availability(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, relatedProductId: publicProductWhere }, select: {
      status: true, fulfillment_mode: true, relatedProductId: { select: { product_type: true } },
      fromDigitalMembershipDetailsVariantId: { select: { delivery_method: true } },
      _count: { select: { fromCatalogInventoryItemsVariantId: true } },
      fromCatalogInventoryItemsVariantId: { where: { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] }, select: {
        id: true, fromDigitalDeliveryCodesInventoryItemId: { select: { id: true, allocated_order_item_id: true, redeemed_at: true } },
      } },
    } });
    if (!variant) throw new NotFoundException('Variant not found');
    if (variant.status !== 'active') return { available: false, stock_available: null };
    if (variant.relatedProductId.product_type === 'membership' && !validMembershipDelivery(variant.fromDigitalMembershipDetailsVariantId?.delivery_method)) return { available: false, stock_available: 0 };
    const inventoryManaged = variant._count.fromCatalogInventoryItemsVariantId > 0;
    const codeRequired = variant.relatedProductId.product_type === 'prepaid' ||
      (variant.relatedProductId.product_type === 'membership' && variant.fromDigitalMembershipDetailsVariantId?.delivery_method === 'code');
    if (codeRequired) {
      const stock = variant.fromCatalogInventoryItemsVariantId.filter(item => item.fromDigitalDeliveryCodesInventoryItemId &&
        !item.fromDigitalDeliveryCodesInventoryItemId.allocated_order_item_id && !item.fromDigitalDeliveryCodesInventoryItemId.redeemed_at).length;
      return { available: stock > 0, stock_available: stock };
    }
    const stockCount = variant.fromCatalogInventoryItemsVariantId.filter(isGeneralStock).length;
    return { available: isVariantAvailable({ variantActive: true, productActive: true, published: true, marketActive: true, fulfillmentMode: variant.fulfillment_mode, stockCount, inventoryManaged }), stock_available: inventoryManaged ? stockCount : null };
  }

  async movements(variantId: string, page = 1, pageSize = 25) {
    uuid.parse(variantId);
    const parsed = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).parse({ page, pageSize });
    const where = { relatedInventoryItemId: { variant_id: variantId } };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogInventoryMovements.count({ where }),
      this.prisma.catalogInventoryMovements.findMany({ where, orderBy: { created_at: 'desc' }, skip: (parsed.page - 1) * parsed.pageSize, take: parsed.pageSize, select: { id: true, movement_type: true, from_state: true, to_state: true, reason: true, created_at: true } }),
    ]);
    return { data, page: parsed.page, pageSize: parsed.pageSize, total };
  }

  async priceHistory(variantId: string, page = 1, pageSize = 25) {
    uuid.parse(variantId);
    const parsed = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).parse({ page, pageSize });
    const where = { variant_id: variantId };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogPriceHistory.count({ where }),
      this.prisma.catalogPriceHistory.findMany({ where, orderBy: { effective_at: 'desc' }, skip: (parsed.page - 1) * parsed.pageSize, take: parsed.pageSize, select: { id: true, currency_code: true, old_minor: true, new_minor: true, reason: true, effective_at: true, created_at: true } }),
    ]);
    return { data: data.map((row) => ({ ...row, old_minor: row.old_minor?.toString(), new_minor: row.new_minor.toString() })), page: parsed.page, pageSize: parsed.pageSize, total };
  }

  async createPricingRule(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = pricingRuleInput.parse(raw);
    const scopeV2 = this.config?.get('CATALOG_PRICING_SCOPE_V2_ENABLED') === true;
    if (!scopeV2 && (input.global_scope || input.provider_id || input.category_id)) {
      throw new ServiceUnavailableException('Extended pricing scopes require the verified pricing scope migration');
    }
    const { global_scope, provider_id, category_id, ...legacyInput } = input;
    const result = await this.prisma.$transaction(async (tx) => {
      if (input.active) await this.assertRuleChangeSafe(tx, input);
      if (input.active && this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) {
        throw new ServiceUnavailableException('Owner-approved catalog pricing policy is required');
      }
      // Prisma injects schema defaults on INSERT. Use the legacy column list until V2 is applied.
      const rule = scopeV2 ? await tx.catalogPricingRules.create({
        data: {
          ...legacyInput,
          global_scope, provider_id, category_id,
          rate: input.rate ? new Prisma.Decimal(input.rate) : undefined,
          fixed_minor: input.fixed_minor === undefined ? undefined : BigInt(input.fixed_minor),
          minimum_minor: BigInt(input.minimum_minor),
        },
        select: { id: true, market_id: true, product_id: true, variant_id: true, currency_code: true, rule_type: true, rate: true, fixed_minor: true, minimum_minor: true, priority: true, active: true, global_scope: true, provider_id: true, category_id: true },
      }) : (await tx.$queryRaw<Array<{ id: string; market_id: string | null; product_id: string | null; variant_id: string | null; currency_code: string; rule_type: string; rate: Prisma.Decimal | null; fixed_minor: bigint | null; minimum_minor: bigint; priority: number; active: boolean }>>`
        INSERT INTO catalog.pricing_rules (market_id, product_id, variant_id, currency_code, rule_type, rate, fixed_minor, minimum_minor, priority, active)
        VALUES (${input.market_id ?? null}::uuid, ${input.product_id ?? null}::uuid, ${input.variant_id ?? null}::uuid, ${input.currency_code}, ${input.rule_type}, ${input.rate ?? null}::numeric, ${input.fixed_minor === undefined ? null : BigInt(input.fixed_minor)}::bigint, ${BigInt(input.minimum_minor)}::bigint, ${input.priority}::integer, ${input.active})
        RETURNING id, market_id, product_id, variant_id, currency_code, rule_type, rate, fixed_minor, minimum_minor, priority, active
      `)[0]!;
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.pricing_rule.create', entitySchema: 'catalog', entityType: 'pricing_rules', entityId: rule.id, outcome: 'success', requestId, correlationId }, tx);
      return rule;
    }, { isolationLevel: 'Serializable' });
    return { ...result, rate: result.rate?.toFixed(), fixed_minor: result.fixed_minor?.toString(), minimum_minor: result.minimum_minor.toString() };
  }

  async listPricingRules(page = 1, pageSize = 25) {
    const parsed = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).parse({ page, pageSize });
    const scopeV2 = this.config?.get('CATALOG_PRICING_SCOPE_V2_ENABLED') === true;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogPricingRules.count(),
      this.prisma.catalogPricingRules.findMany({ orderBy: [{ priority: 'asc' }, { created_at: 'desc' }], skip: (parsed.page - 1) * parsed.pageSize, take: parsed.pageSize, select: { id: true, market_id: true, product_id: true, variant_id: true, currency_code: true, rule_type: true, rate: true, fixed_minor: true, minimum_minor: true, priority: true, active: true, ...(scopeV2 ? { global_scope: true, provider_id: true, category_id: true } : {}) } }),
    ]);
    return { data: data.map((rule) => ({ ...rule, rate: rule.rate?.toFixed(), fixed_minor: rule.fixed_minor?.toString(), minimum_minor: rule.minimum_minor.toString() })), page: parsed.page, pageSize: parsed.pageSize, total, scope_v2_enabled: scopeV2 };
  }

  async setPricingRuleStatus(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { active } = z.object({ active: z.boolean() }).strict().parse(raw);
    return this.prisma.$transaction(async (tx) => {
      const scopeV2 = this.config?.get('CATALOG_PRICING_SCOPE_V2_ENABLED') === true;
      const rule = await tx.catalogPricingRules.findUnique({ where: { id }, select: {
        id: true, active: true, market_id: true, product_id: true, variant_id: true,
        ...(scopeV2 ? { global_scope: true, provider_id: true, category_id: true } : {}),
      } });
      if (!rule) throw new NotFoundException('Pricing rule not found');
      if (rule.active === active) return { id, active };
      await this.assertRuleChangeSafe(tx, rule);
      if (active && this.config?.get('CATALOG_PRICE_POLICY_APPROVED') !== true) {
        throw new ServiceUnavailableException('Owner-approved catalog pricing policy is required');
      }
      const { count } = await tx.catalogPricingRules.updateMany({ where: { id, active: !active }, data: { active } });
      if (count === 0) {
        const current = await tx.catalogPricingRules.findUnique({ where: { id }, select: { id: true, active: true } });
        if (!current) throw new NotFoundException('Pricing rule not found');
        if (current.active !== active) throw new ConflictException('Pricing rule status changed concurrently');
        return current;
      }
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: active ? 'catalog.pricing_rule.enable' : 'catalog.pricing_rule.disable', entitySchema: 'catalog', entityType: 'pricing_rules', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      return { id, active };
    }, { isolationLevel: 'Serializable' });
  }

  private async assertRuleChangeSafe(tx: Prisma.TransactionClient, scope: {
    global_scope?: boolean; provider_id?: string | null; category_id?: string | null;
    market_id?: string | null; product_id?: string | null; variant_id?: string | null;
  }) {
    const where: Prisma.CatalogProductsWhereInput = { status: 'published' };
    if (scope.global_scope) { /* All published products are affected. */ }
    else if (scope.variant_id) where.fromCatalogProductVariantsProductId = { some: { id: scope.variant_id } };
    else if (scope.product_id) where.id = scope.product_id;
    else if (scope.category_id) where.fromCatalogProductCategoriesProductId = { some: { category_id: scope.category_id } };
    else if (scope.provider_id) where.fromCatalogProductVariantsProductId = { some: {
      fromIntegrationProviderMappingsInternalVariantId: { some: { relatedProviderVariantId: {
        relatedProviderProductId: { relatedProviderAccountId: { provider_id: scope.provider_id } },
      } } },
    } };
    else if (scope.market_id) where.market_id = scope.market_id;
    else throw new BadRequestException('Pricing rule scope is required');
    if (await tx.catalogProducts.count({ where })) {
      throw new ConflictException('Unpublish affected products before changing their pricing rules');
    }
  }

  async previewPrice(ruleId: string, raw: unknown) {
    uuid.parse(ruleId);
    const { base_minor } = z.strictObject({ base_minor: z.string().regex(pricingPreviewBaseMinorPattern) }).parse(raw);
    const rule = await this.prisma.catalogPricingRules.findUnique({ where: { id: ruleId }, select: { rule_type: true, rate: true, fixed_minor: true, minimum_minor: true, active: true } });
    if (!rule || !rule.active) throw new NotFoundException('Active pricing rule not found');
    const retail = applyPricingRule(BigInt(base_minor), { rule_type: rule.rule_type as 'markup_rate' | 'markup_fixed' | 'fixed_price', rate: rule.rate?.toFixed() ?? null, fixed_minor: rule.fixed_minor, minimum_minor: rule.minimum_minor });
    return { retail_minor: retail.toString() };
  }

  async previewScopedPrice(raw: unknown) {
    const input = z.object({ variant_id: uuid, provider_id: uuid.optional(), base_minor: z.string().regex(pricingPreviewBaseMinorPattern) }).strict().parse(raw);
    const scopeV2 = this.config?.get('CATALOG_PRICING_SCOPE_V2_ENABLED') === true;
    if (input.provider_id && !scopeV2) throw new ServiceUnavailableException('Extended pricing scopes require the verified pricing scope migration');
    const variant = await this.prisma.catalogProductVariants.findUnique({ where: { id: input.variant_id }, select: {
      id: true, relatedProductId: { select: { id: true, market_id: true, relatedMarketId: { select: { currency_code: true } },
        fromCatalogProductCategoriesProductId: { where: { relatedCategoryId: { active: true } }, select: { category_id: true } } } },
      fromIntegrationProviderMappingsInternalVariantId: { where: { active: true, verification_state: 'verified' }, select: {
        relatedProviderVariantId: { select: { relatedProviderProductId: { select: { relatedProviderAccountId: { select: { provider_id: true } } } } } },
      } },
    } });
    if (!variant) throw new NotFoundException('Variant not found');
    if (input.provider_id && !variant.fromIntegrationProviderMappingsInternalVariantId.some(mapping =>
      mapping.relatedProviderVariantId.relatedProviderProductId.relatedProviderAccountId.provider_id === input.provider_id)) {
      throw new BadRequestException('Provider is not verified for this variant');
    }
    const product = variant.relatedProductId;
    const categoryIds = product.fromCatalogProductCategoriesProductId.map(link => link.category_id);
    const rules = await this.prisma.catalogPricingRules.findMany({ where: {
      active: true, currency_code: product.relatedMarketId.currency_code,
      OR: [{ variant_id: variant.id }, { product_id: product.id }, { market_id: product.market_id },
        ...(scopeV2 ? [{ global_scope: true }, { category_id: { in: categoryIds } }, ...(input.provider_id ? [{ provider_id: input.provider_id }] : [])] : [])],
    }, select: { id: true, market_id: true, product_id: true, variant_id: true, priority: true, rule_type: true, rate: true, fixed_minor: true, minimum_minor: true,
      ...(scopeV2 ? { global_scope: true, provider_id: true, category_id: true } : {}) } });
    let rule: typeof rules[number] | null;
    try {
      rule = resolvePricingRule(rules, { marketId: product.market_id, productId: product.id, variantId: variant.id, categoryIds, providerId: input.provider_id });
    } catch (cause) {
      if (cause instanceof RangeError) throw new ConflictException('Ambiguous pricing rules');
      throw cause;
    }
    if (!rule) throw new NotFoundException('No active pricing rule matches this variant');
    const retail = applyPricingRule(BigInt(input.base_minor), { rule_type: rule.rule_type as 'markup_rate' | 'markup_fixed' | 'fixed_price', rate: rule.rate?.toFixed() ?? null, fixed_minor: rule.fixed_minor, minimum_minor: rule.minimum_minor });
    return { rule_id: rule.id, currency_code: product.relatedMarketId.currency_code, retail_minor: retail.toString() };
  }
}
