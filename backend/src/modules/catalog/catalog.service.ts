import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { catalogProductQuerySchema } from '@socialone/contracts';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { validateConfiguredInput } from './input-validation.js';
import { applyPricingRule, isVariantAvailable } from './pricing.js';

const uuid = z.string().uuid();
const productInput = z.object({ canonical_id: z.string().min(1).max(120), market_id: uuid, brand_id: uuid.optional(), product_type: z.enum(['game', 'social_service', 'gear', 'membership', 'mobile', 'prepaid']), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().min(1).max(240), description: z.string().max(10000).optional(), status: z.enum(['draft', 'published', 'archived']).default('draft') }).strict();
const variantInput = z.object({ sku: z.string().min(1).max(120), name: z.string().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']), status: z.enum(['active', 'inactive', 'retired']).default('active'), sort_order: z.number().int().min(0).default(0) }).strict();
const priceInput = z.object({ currency_code: z.string().regex(/^[A-Z]{3}$/), retail_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), effective_from: z.string().datetime(), effective_until: z.string().datetime().optional() }).strict();
const pageInput = catalogProductQuerySchema;
const pricingRuleInput = z.object({ market_id: uuid.optional(), product_id: uuid.optional(), variant_id: uuid.optional(), currency_code: z.string().regex(/^[A-Z]{3}$/), rule_type: z.enum(['markup_rate', 'markup_fixed', 'fixed_price']), rate: z.string().regex(/^\d{1,3}(\.\d{1,8})?$/).optional(), fixed_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(), minimum_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).default(0), priority: z.number().int().min(0).max(10000).default(100), active: z.boolean().default(true) }).strict().superRefine((rule, ctx) => { if (Number(Boolean(rule.market_id)) + Number(Boolean(rule.product_id)) + Number(Boolean(rule.variant_id)) !== 1) ctx.addIssue({ code: 'custom', message: 'Exactly one pricing scope is required' }); if (rule.rule_type === 'markup_rate' && rule.rate === undefined) ctx.addIssue({ code: 'custom', path: ['rate'], message: 'Percentage rules require a rate' }); if (rule.rule_type !== 'markup_rate' && rule.fixed_minor === undefined) ctx.addIssue({ code: 'custom', path: ['fixed_minor'], message: 'Fixed rules require fixed_minor' }); });
const inputSchema = z.object({ fields: z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50) }).strict();
const marketInput = z.object({ code: z.string().regex(/^[A-Z0-9_-]{2,20}$/), name: z.string().min(2).max(120), locale: z.string().min(2).max(20), currency_code: z.string().regex(/^[A-Z]{3}$/), country_code: z.string().regex(/^[A-Z]{2}$/).optional(), active: z.boolean().default(true) }).strict();

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async list(raw: unknown) {
    const query = pageInput.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { status: 'published', published_at: { not: null }, relatedMarketId: { active: true, ...(query.market ? { code: query.market } : {}) }, ...(query.brand ? { brand_id: query.brand } : {}), ...(query.productType ? { product_type: query.productType } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}), ...(query.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: query.category } } } : {}) };
    const skip = (query.page - 1) * query.pageSize;
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, skip, take: query.pageSize, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, description: true, status: true, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: { orderBy: { sort_order: 'asc' }, select: { asset_id: true, alt_text: true, is_primary: true } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } }, _count: { select: { fromCatalogInventoryItemsVariantId: true } }, fromCatalogInventoryItemsVariantId: { where: { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] }, select: { id: true } } } } } }),
    ]);
    return { data: data.map((product) => ({ ...product, fromCatalogProductVariantsProductId: product.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, stock_available: variant._count.fromCatalogInventoryItemsVariantId ? variant.fromCatalogInventoryItemsVariantId.length : null, _count: undefined, fromCatalogInventoryItemsVariantId: undefined, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) })), page: query.page, pageSize: query.pageSize, total };
  }

  async markets() {
    return this.prisma.catalogMarkets.findMany({ where: { active: true }, orderBy: { code: 'asc' }, select: { id: true, code: true, name: true, locale: true, currency_code: true, country_code: true } });
  }

  async createMarket(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = marketInput.parse(raw);
    const result = await this.prisma.catalogMarkets.create({ data: input });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.market.create', entitySchema: 'catalog', entityType: 'markets', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async updateMarket(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = marketInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const result = await this.prisma.catalogMarkets.update({ where: { id }, data: input });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.market.update', entitySchema: 'catalog', entityType: 'markets', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async adminProduct(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findUnique({ where: { id }, include: { fromCatalogProductVariantsProductId: { orderBy: { sort_order: 'asc' } }, fromCatalogProductCategoriesProductId: true, fromCatalogProductImagesProductId: true, fromCatalogProductTagsProductId: true } });
    if (!result) throw new NotFoundException('Product not found');
    return result;
  }

  async adminProducts(raw: unknown) {
    const query = pageInput.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { ...(query.market ? { relatedMarketId: { code: query.market } } : {}), ...(query.brand ? { brand_id: query.brand } : {}), ...(query.productType ? { product_type: query.productType } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { canonical_id: { contains: query.q, mode: 'insensitive' } }, { slug: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, status: true, published_at: true, row_version: true, created_at: true } }),
    ]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async adminVariants(raw: unknown) {
    const query = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), productType: z.enum(['game', 'social_service', 'gear', 'membership', 'mobile', 'prepaid']).optional(), status: z.enum(['active', 'inactive', 'retired']).optional() }).strict().parse(raw);
    const where: Prisma.CatalogProductVariantsWhereInput = { ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' as const } }, { sku: { contains: query.q, mode: 'insensitive' as const } }, { relatedProductId: { name: { contains: query.q, mode: 'insensitive' as const } } }] } : {}), relatedProductId: { product_type: query.productType ?? 'game' } };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.catalogProductVariants.findMany({ where, skip: (query.page - 1) * query.pageSize, take: query.pageSize, orderBy: [{ relatedProductId: { name: 'asc' } }, { sort_order: 'asc' }], select: { id: true, product_id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, status: true, sort_order: true, relatedProductId: { select: { name: true, product_type: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } }),
      this.prisma.catalogProductVariants.count({ where }),
    ]);
    return { data: data.map((variant) => ({ ...variant, quantity: variant.quantity.toString(), fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })), total, page: query.page, pageSize: query.pageSize };
  }

  async unlinkProduct(productId: string, kind: 'category' | 'image' | 'tag', linkId: string, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    uuid.parse(linkId);
    if (kind === 'category') await this.prisma.catalogProductCategories.deleteMany({ where: { product_id: productId, category_id: linkId } });
    else if (kind === 'tag') await this.prisma.catalogProductTags.deleteMany({ where: { product_id: productId, tag_id: linkId } });
    else await this.prisma.catalogProductImages.deleteMany({ where: { product_id: productId, id: linkId } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `catalog.product.${kind}.unlink`, entitySchema: 'catalog', entityType: `product_${kind}s`, entityId: productId, outcome: 'success', requestId, correlationId });
    return { removed: true };
  }

  async archiveProduct(id: string, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.update({ where: { id }, data: { status: 'archived', row_version: { increment: 1 } }, select: { id: true, status: true, row_version: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.archive', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async setVariantStatus(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = variantInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const result = await this.prisma.catalogProductVariants.update({ where: { id }, data: { ...input, ...(input.quantity ? { quantity: new Prisma.Decimal(input.quantity) } : {}) }, select: { id: true, status: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.variant.update', entitySchema: 'catalog', entityType: 'product_variants', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async detail(id: string) {
    uuid.parse(id);
    const product = await this.prisma.catalogProducts.findFirst({ where: { id, status: 'published', published_at: { not: null }, relatedMarketId: { active: true } }, select: { id: true, canonical_id: true, market_id: true, brand_id: true, product_type: true, slug: true, name: true, description: true, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: { orderBy: { sort_order: 'asc' }, select: { asset_id: true, alt_text: true, is_primary: true } }, fromCatalogProductTagsProductId: { select: { tag_id: true } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } });
    if (!product) throw new NotFoundException('Product not found');
    return { ...product, fromCatalogProductVariantsProductId: product.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) };
  }

  async createProduct(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const data = productInput.parse(raw);
    const created = await this.prisma.catalogProducts.create({ data: { ...data, published_at: data.status === 'published' ? new Date() : undefined } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.create', entitySchema: 'catalog', entityType: 'products', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateProduct(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const data = productInput.partial().strict().parse(raw);
    if (!Object.keys(data).length) throw new BadRequestException('At least one field is required');
    const prior = await this.prisma.catalogProducts.findUnique({ where: { id }, select: { row_version: true } });
    if (!prior) throw new NotFoundException('Product not found');
    const result = await this.prisma.catalogProducts.updateMany({ where: { id, row_version: prior.row_version }, data: { ...data, ...(data.status === 'published' ? { published_at: new Date() } : data.status === 'draft' ? { published_at: null } : {}), row_version: { increment: 1 } } });
    if (!result.count) throw new BadRequestException('Product changed; reload and retry');
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.product.update', entitySchema: 'catalog', entityType: 'products', entityId: id, outcome: 'success', requestId, correlationId });
    return this.prisma.catalogProducts.findUniqueOrThrow({ where: { id } });
  }

  async createVariant(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    const data = variantInput.parse(raw);
    const result = await this.prisma.catalogProductVariants.create({ data: { ...data, product_id: productId, quantity: new Prisma.Decimal(data.quantity) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.variant.create', entitySchema: 'catalog', entityType: 'product_variants', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async linkProduct(productId: string, kind: 'category' | 'image' | 'tag', raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(productId);
    const input = kind === 'image' ? z.object({ asset_id: uuid, alt_text: z.string().max(500).optional(), sort_order: z.number().int().min(0).default(0), is_primary: z.boolean().default(false) }).strict().parse(raw) : kind === 'category' ? z.object({ category_id: uuid }).strict().parse(raw) : z.object({ tag_id: uuid }).strict().parse(raw);
    let result: unknown;
    if (kind === 'image') result = await this.prisma.catalogProductImages.create({ data: { product_id: productId, ...input as { asset_id: string; alt_text?: string; sort_order: number; is_primary: boolean } } });
    else if (kind === 'category') result = await this.prisma.catalogProductCategories.create({ data: { product_id: productId, ...(input as { category_id: string }) } });
    else result = await this.prisma.catalogProductTags.create({ data: { product_id: productId, ...(input as { tag_id: string }) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `catalog.product.${kind}.link`, entitySchema: 'catalog', entityType: `product_${kind}s`, entityId: productId, outcome: 'success', requestId, correlationId });
    return result;
  }

  async setPrice(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = priceInput.parse(raw);
    const start = new Date(input.effective_from);
    const end = input.effective_until ? new Date(input.effective_until) : null;
    if (end && end <= start) throw new BadRequestException('effective_until must follow effective_from');
    const nextMinor = BigInt(input.retail_minor);
    const price = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.catalogProductVariants.findUnique({ where: { id: variantId }, select: { id: true } });
      if (!variant) throw new NotFoundException('Variant not found');
      const previous = await tx.catalogPrices.findFirst({ where: { variant_id: variantId, currency_code: input.currency_code, effective_from: { lte: start }, OR: [{ effective_until: null }, { effective_until: { gt: start } }] }, orderBy: { effective_from: 'desc' } });
      const created = await tx.catalogPrices.create({ data: { variant_id: variantId, currency_code: input.currency_code, retail_minor: nextMinor, effective_from: start, effective_until: end } });
      await tx.catalogPriceHistory.create({ data: { variant_id: variantId, currency_code: input.currency_code, old_minor: previous?.retail_minor, new_minor: nextMinor, actor_user_id: actorId, reason: 'Admin price change', effective_at: start } });
      return created;
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.price.set', entitySchema: 'catalog', entityType: 'prices', entityId: price.id, outcome: 'success', requestId, correlationId });
    return { ...price, retail_minor: price.retail_minor.toString() };
  }

  async configureInput(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const { fields } = inputSchema.parse(raw);
    const result = await this.prisma.$transaction(async (tx) => {
      const latest = await tx.catalogInputSchemas.findFirst({ where: { variant_id: variantId }, orderBy: { version: 'desc' }, select: { version: true } });
      const schema = await tx.catalogInputSchemas.create({ data: { variant_id: variantId, schema_key: `variant-${variantId}`, version: (latest?.version ?? 0) + 1, status: 'published', published_at: new Date() } });
      await tx.catalogInputSchemaFields.createMany({ data: fields.map((field) => ({ ...field, input_schema_id: schema.id, validation: field.validation as Prisma.InputJsonValue })) });
      return tx.catalogInputSchemas.findUniqueOrThrow({ where: { id: schema.id }, include: { fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' } } } });
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.input_schema.publish', entitySchema: 'catalog', entityType: 'input_schemas', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async validateInput(variantId: string, values: unknown) {
    uuid.parse(variantId);
    const schema = await this.prisma.catalogInputSchemas.findFirst({ where: { variant_id: variantId, status: 'published' }, orderBy: { version: 'desc' }, include: { fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' } } } });
    if (!schema) throw new NotFoundException('Input requirements not found');
    return validateConfiguredInput(schema.fromCatalogInputSchemaFieldsInputSchemaId, values);
  }

  async inputRequirements(variantId: string) {
    uuid.parse(variantId);
    const schema = await this.prisma.catalogInputSchemas.findFirst({ where: { variant_id: variantId, status: 'published' }, orderBy: { version: 'desc' }, select: { schema_key: true, version: true, fromCatalogInputSchemaFieldsInputSchemaId: { orderBy: { sort_order: 'asc' }, select: { field_key: true, label: true, value_type: true, required: true, sensitive: true, validation: true, sort_order: true } } } });
    if (!schema) throw new NotFoundException('Input requirements not found');
    return schema;
  }

  async setInventory(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = z.object({ state: z.enum(['available', 'reserved', 'consumed', 'void']), quantity: z.number().int().min(1).max(1000).default(1), reason: z.string().trim().min(3).max(300) }).strict().parse(raw);
    const ids = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.catalogProductVariants.findUnique({ where: { id: variantId }, select: { id: true, fulfillment_mode: true } });
      if (!variant) throw new NotFoundException('Variant not found');
      if (variant.fulfillment_mode === 'redirect') throw new BadRequestException('Inventory does not apply to redirected fulfillment');
      const created: string[] = [];
      for (let n = 0; n < input.quantity; n += 1) {
        const item = await tx.catalogInventoryItems.create({ data: { variant_id: variantId, state: input.state, external_ref: `manual-stock:${randomUUID()}` } });
        const movementType = input.state === 'reserved' ? 'reserve' : input.state === 'consumed' ? 'consume' : input.state === 'void' ? 'void' : 'release';
        await tx.catalogInventoryMovements.create({ data: { inventory_item_id: item.id, movement_type: movementType, to_state: input.state, actor_user_id: actorId, reason: input.reason } });
        created.push(item.id);
      }
      return created;
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.inventory.adjust', entitySchema: 'catalog', entityType: 'inventory_items', entityId: variantId, outcome: 'success', reason: input.reason, requestId, correlationId });
    return { adjusted: ids.length };
  }

  async availability(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findUnique({ where: { id: variantId }, select: { status: true, fulfillment_mode: true, relatedProductId: { select: { status: true, published_at: true, relatedMarketId: { select: { active: true } } } }, _count: { select: { fromCatalogInventoryItemsVariantId: true } }, fromCatalogInventoryItemsVariantId: { where: { state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] }, select: { id: true } } } });
    if (!variant) throw new NotFoundException('Variant not found');
    return { available: isVariantAvailable({ variantActive: variant.status === 'active', productActive: variant.relatedProductId.status === 'published', published: variant.relatedProductId.published_at !== null, marketActive: variant.relatedProductId.relatedMarketId.active, fulfillmentMode: variant.fulfillment_mode, stockCount: variant.fromCatalogInventoryItemsVariantId.length, inventoryManaged: variant._count.fromCatalogInventoryItemsVariantId > 0 }), stock_available: variant._count.fromCatalogInventoryItemsVariantId > 0 ? variant.fromCatalogInventoryItemsVariantId.length : null };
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
    const result = await this.prisma.catalogPricingRules.create({ data: { ...input, rate: input.rate ? new Prisma.Decimal(input.rate) : undefined, fixed_minor: input.fixed_minor === undefined ? undefined : BigInt(input.fixed_minor), minimum_minor: BigInt(input.minimum_minor) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.pricing_rule.create', entitySchema: 'catalog', entityType: 'pricing_rules', entityId: result.id, outcome: 'success', requestId, correlationId });
    return { ...result, fixed_minor: result.fixed_minor?.toString(), minimum_minor: result.minimum_minor.toString() };
  }

  async listPricingRules(page = 1, pageSize = 25) {
    const parsed = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).parse({ page, pageSize });
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogPricingRules.count(),
      this.prisma.catalogPricingRules.findMany({ orderBy: [{ priority: 'asc' }, { created_at: 'desc' }], skip: (parsed.page - 1) * parsed.pageSize, take: parsed.pageSize, select: { id: true, market_id: true, product_id: true, variant_id: true, currency_code: true, rule_type: true, rate: true, fixed_minor: true, minimum_minor: true, priority: true, active: true } }),
    ]);
    return { data: data.map((rule) => ({ ...rule, rate: rule.rate?.toString(), fixed_minor: rule.fixed_minor?.toString(), minimum_minor: rule.minimum_minor.toString() })), page: parsed.page, pageSize: parsed.pageSize, total };
  }

  async setPricingRuleStatus(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { active } = z.object({ active: z.boolean() }).strict().parse(raw);
    const result = await this.prisma.catalogPricingRules.update({ where: { id }, data: { active }, select: { id: true, active: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: active ? 'catalog.pricing_rule.enable' : 'catalog.pricing_rule.disable', entitySchema: 'catalog', entityType: 'pricing_rules', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async previewPrice(ruleId: string, raw: unknown) {
    uuid.parse(ruleId);
    const { base_minor } = z.object({ base_minor: z.string().regex(/^\d{1,18}$/) }).strict().parse(raw);
    const rule = await this.prisma.catalogPricingRules.findUnique({ where: { id: ruleId }, select: { rule_type: true, rate: true, fixed_minor: true, minimum_minor: true, active: true } });
    if (!rule || !rule.active) throw new NotFoundException('Active pricing rule not found');
    const retail = applyPricingRule(BigInt(base_minor), { rule_type: rule.rule_type as 'markup_rate' | 'markup_fixed' | 'fixed_price', rate: rule.rate?.toString() ?? null, fixed_minor: rule.fixed_minor, minimum_minor: rule.minimum_minor });
    return { retail_minor: retail.toString() };
  }
}
