import { isPublicDistributionEnabled, publicProductWhere as catalogPublicProductWhere } from '../catalog/catalog-public-policy.js';
import { projectProductImages, publicProductImageQuery } from '../../common/public-artwork.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService, isVariantStatusUpdate } from '../catalog/catalog.service.js';
import { invalidGameServerMessage, isActiveGameServer } from './server-identity.js';
import { isVariantAvailable } from '../catalog/pricing.js';
import { canActivateMapping } from './provider-contract.js';
import { lockProviderMappingSource } from '../integration/provider-mapping-source-lock.js';
import { finishMappingProduct, lockMappingProduct } from '../integration/mapping-product-lock.js';

const uuid = z.string().uuid();
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), category: uuid.optional(), sort: z.enum(['newest', 'name']).default('newest') });
const gameInput = z.object({ market_id: uuid, publisher_brand_id: uuid.optional(), game_code: z.string().trim().min(1).max(100), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().min(1).max(240), description: z.string().max(10000).optional(), region_policy: z.enum(['global', 'region_locked', 'unspecified']).default('unspecified'), status: z.enum(['draft', 'published', 'archived']).default('draft'), featured: z.boolean().default(false) }).strict();
const serverInput = z.object({ region_code: z.string().trim().min(1).max(40), server_code: z.string().trim().min(1).max(80), label: z.string().trim().min(1).max(120), active: z.boolean().default(true) }).strict();
const providerMappingInput = z.object({ provider_variant_id: uuid, verification_state: z.enum(['pending', 'verified', 'rejected']).default('pending'), region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown'), input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown') }).strict();
const packageInput = z.object({ sku: z.string().min(1).max(120), name: z.string().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']), status: z.enum(['active', 'inactive', 'retired']).default('active'), game_currency: z.string().max(80).optional(), region_code: z.string().max(40).optional(), sort_order: z.number().int().min(0).default(0), input_fields: z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50) }).strict();

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly audit: AuditService) {}

  async list(raw: unknown, featuredOnly = false) {
    const q = querySchema.parse(raw);
    if (!isPublicDistributionEnabled()) return { data: [], page: q.page, pageSize: q.pageSize, total: 0 };
    const where: Prisma.CatalogProductsWhereInput = { ...catalogPublicProductWhere, product_type: 'game', ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }, { fromGameGameDetailsProductId: { is: { game_code: { contains: q.q, mode: 'insensitive' } } } }] } : {}), ...(q.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: q.category } } } : {}), ...(featuredOnly ? { fromGameGameDetailsProductId: { is: { metadata: { path: ['featured'], equals: true } } } } : {}) };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({
        where,
        orderBy: q.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, slug: true, name: true, description: true, market_id: true, brand_id: true,
          fromGameGameDetailsProductId: { select: { game_code: true, region_policy: true, publisher_brand_id: true } },
          fromCatalogProductImagesProductId: publicProductImageQuery,
          fromCatalogProductCategoriesProductId: { select: { category_id: true } },
          fromCatalogProductVariantsProductId: {
            where: { status: 'active' },
            select: {
              id: true, name: true,
              fromCatalogPricesVariantId: {
                where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] },
                orderBy: { effective_from: 'desc' },
                take: 1,
                select: { currency_code: true, retail_minor: true },
              },
            },
          },
        },
      }),
    ]);
    return { data: rows.map((row) => ({ ...row, fromCatalogProductImagesProductId: projectProductImages(row.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: row.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) })), page: q.page, pageSize: q.pageSize, total };
  }

  async detail(id: string) {
    uuid.parse(id);
    const game = await this.prisma.catalogProducts.findFirst({ where: { id, ...catalogPublicProductWhere, product_type: 'game' }, select: { id: true, canonical_id: true, slug: true, name: true, description: true, market_id: true, brand_id: true, fromGameGameDetailsProductId: { select: { game_code: true, region_policy: true, fromGameGameServersGameId: { where: { active: true }, orderBy: [{ region_code: 'asc' }, { label: 'asc' }], select: { id: true, region_code: true, server_code: true, label: true } } } }, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: publicProductImageQuery, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromGameVariantDetailsVariantId: { select: { game_currency: true, quantity: true, region_code: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } });
    if (!game) throw new NotFoundException('Game not found');
    return { ...game, fromCatalogProductImagesProductId: projectProductImages(game.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: game.fromCatalogProductVariantsProductId.map((variant) => ({ ...variant, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) })) };
  }

  async servers(gameId: string) {
    const game = await this.gameRecord(gameId, true);
    return this.prisma.gameGameServers.findMany({ where: { game_id: game.product_id, active: true }, orderBy: [{ region_code: 'asc' }, { label: 'asc' }], select: { id: true, region_code: true, server_code: true, label: true } });
  }

  async categories() {
    return this.prisma.masterCategories.findMany({ where: { active: true, fromCatalogProductCategoriesCategoryId: { some: { relatedProductId: { ...catalogPublicProductWhere, product_type: 'game' } } } }, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }], select: { id: true, code: true, name: true, slug: true, parent_id: true } });
  }

  async validateServerBody(gameId: string, raw: unknown) {
    const input = z.object({ server_code: z.string().min(1).max(80), region_code: z.string().min(1).max(40).optional() }).strict().parse(raw);
    return this.validateServer(gameId, input.server_code, input.region_code);
  }

  async gameAvailability(gameId: string) {
    const game = await this.gameRecord(gameId, true);
    const variants = await this.prisma.catalogProductVariants.findMany({ where: { product_id: game.product_id, status: 'active' }, select: { fulfillment_mode: true, _count: { select: { fromCatalogInventoryItemsVariantId: true } }, fromCatalogInventoryItemsVariantId: { where: { state: 'available', fromDigitalDeliveryCodesInventoryItemId: { is: null }, OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] }, select: { id: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, take: 1, select: { id: true } } } });
    const available = variants.filter((variant) => variant.fromCatalogPricesVariantId.length > 0 && isVariantAvailable({ variantActive: true, productActive: true, published: true, marketActive: true, fulfillmentMode: variant.fulfillment_mode, stockCount: variant.fromCatalogInventoryItemsVariantId.length, inventoryManaged: variant._count.fromCatalogInventoryItemsVariantId > 0 }));
    return { available: available.length > 0, package_count: variants.length };
  }

  async packageDetail(gameId: string, variantId: string) {
    const game = await this.gameRecord(gameId, true);
    uuid.parse(variantId);
    const item = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, product_id: game.product_id, status: 'active' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromGameVariantDetailsVariantId: { select: { game_currency: true, quantity: true, region_code: true, input_constraints: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } });
    if (!item) throw new NotFoundException('Game package not found');
    return { ...item, fromCatalogPricesVariantId: item.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) };
  }

  async packageInputRequirements(gameId: string, variantId: string) {
    const game = await this.gameRecord(gameId, true);
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, product_id: game.product_id }, select: { id: true } });
    if (!variant) throw new NotFoundException('Game package not found');
    return this.inputRequirements(variantId);
  }

  async packageAvailability(gameId: string, variantId: string) {
    const game = await this.gameRecord(gameId, true);
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, product_id: game.product_id }, select: { id: true } });
    if (!variant) throw new NotFoundException('Game package not found');
    const [catalogAvailability, packageDetail] = await Promise.all([this.catalog.availability(variantId), this.packageDetail(gameId, variantId)]);
    return { ...catalogAvailability, available: catalogAvailability.available && packageDetail.fromCatalogPricesVariantId.length > 0 };
  }

  async validatePackageInput(gameId: string, variantId: string, values: unknown) {
    const game = await this.gameRecord(gameId, true);
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, product_id: game.product_id, status: 'active' }, select: { id: true } });
    if (!variant) throw new NotFoundException('Game package not found');
    const result = await this.catalog.validateInput(variantId, values);
    if (!values || typeof values !== 'object' || Array.isArray(values)) return result;
    const input = values as Record<string, unknown>;
    const serverCode = input.server_id ?? input.server_code;
    if (serverCode === undefined) return result;
    const serverIsActive = await isActiveGameServer(this.prisma, game.product_id, serverCode, input.region_code ?? input.zone_id);
    return serverIsActive ? result : { valid: false, errors: { ...result.errors, server_id: invalidGameServerMessage } };
  }

  async validateServer(gameId: string, serverCode: unknown, regionCode?: unknown) {
    const game = await this.gameRecord(gameId, true);
    return { valid: await isActiveGameServer(this.prisma, game.product_id, serverCode, regionCode) };
  }

  async gameRecord(id: string, requirePublished = false) {
    uuid.parse(id);
    const game = await this.prisma.gameGameDetails.findFirst({ where: { product_id: id, ...(requirePublished ? { relatedProductId: { ...catalogPublicProductWhere, product_type: 'game' } } : {}) }, select: { product_id: true, relatedProductId: { select: { product_type: true, status: true, published_at: true, relatedMarketId: { select: { active: true } } } } } });
    if (!game || game.relatedProductId.product_type !== 'game' || (requirePublished && (game.relatedProductId.status !== 'published' || !game.relatedProductId.published_at || !game.relatedProductId.relatedMarketId.active))) throw new NotFoundException('Game not found');
    return game;
  }

  async createGame(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = gameInput.parse(raw);
    const metadata = { featured: input.featured } satisfies Prisma.InputJsonObject;
    const product = await this.catalog.createProduct({ canonical_id: input.game_code, market_id: input.market_id, brand_id: input.publisher_brand_id, product_type: 'game', slug: input.slug, name: input.name, description: input.description, status: input.status }, actorId, requestId, correlationId);
    await this.catalog.initializeDraftScope(product.id, 'game', null, 'game.create', actorId,
      tx => tx.gameGameDetails.create({ data: { product_id: product.id, publisher_brand_id: input.publisher_brand_id, game_code: input.game_code, region_policy: input.region_policy, metadata } }), requestId, correlationId);
    return this.adminDetail(product.id);
  }

  async updateGame(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.gameRecord(id);
    const input = gameInput.partial().strict().parse(raw);
    const metadata = input.featured === undefined ? undefined : { featured: input.featured } satisfies Prisma.InputJsonObject;
    if (input.status === 'published' && Object.keys(input).length !== 1) throw new BadRequestException('Publish separately after completing the draft');
    await this.prisma.$transaction(async (tx) => {
      const [product] = await tx.$queryRaw<{ status: string }[]>`SELECT status FROM catalog.products WHERE id = ${id}::uuid FOR UPDATE`;
      if (!product) throw new NotFoundException('Game not found');
      await tx.catalogProducts.update({ where: { id }, data: { row_version: { increment: 1 }, ...(input.market_id ? { market_id: input.market_id } : {}), ...(input.publisher_brand_id ? { brand_id: input.publisher_brand_id } : {}), ...(input.slug ? { slug: input.slug } : {}), ...(input.name ? { name: input.name } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.status ? { status: input.status, published_at: input.status === 'published' ? new Date() : input.status === 'draft' ? null : undefined } : {}) } });
      await tx.gameGameDetails.update({ where: { product_id: id }, data: { ...(input.publisher_brand_id ? { publisher_brand_id: input.publisher_brand_id } : {}), ...(input.game_code ? { game_code: input.game_code } : {}), ...(input.region_policy ? { region_policy: input.region_policy } : {}), ...(metadata ? { metadata } : {}) } });
      if ((input.status ?? product.status) === 'published') await this.catalog.assertPublicationEligible(tx, id);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.update', entitySchema: 'game', entityType: 'game_details', entityId: id, outcome: 'success', requestId, correlationId }, tx);
    }, { isolationLevel: 'Serializable' });
    return this.adminDetail(id);
  }

  async adminDetail(id: string) {
    const game = await this.gameRecord(id);
    return this.prisma.catalogProducts.findUniqueOrThrow({ where: { id: game.product_id }, include: { fromGameGameDetailsProductId: { include: { fromGameGameServersGameId: true } }, fromCatalogProductVariantsProductId: { include: { fromGameVariantDetailsVariantId: true } } } });
  }

  async adminGames(raw: unknown) {
    const q = querySchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: 'game', ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { fromGameGameDetailsProductId: { is: { game_code: { contains: q.q, mode: 'insensitive' } } } }] } : {}), ...(q.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: q.category } } } : {}) };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, orderBy: q.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: { id: true, slug: true, name: true, market_id: true, status: true, published_at: true, fromGameGameDetailsProductId: { select: { game_code: true, region_policy: true } } } }),
    ]);
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async archive(id: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.gameRecord(id);
    const result = await this.catalog.archiveProduct(id, actorId, requestId, correlationId);
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.archive', entitySchema: 'game', entityType: 'game_details', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async createServer(gameId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const game = await this.gameRecord(gameId);
    const input = serverInput.parse(raw);
    const result = await this.prisma.gameGameServers.create({ data: { game_id: game.product_id, ...input } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.server.create', entitySchema: 'game', entityType: 'game_servers', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async updateServer(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = serverInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const result = await this.prisma.gameGameServers.update({ where: { id }, data: input });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.server.update', entitySchema: 'game', entityType: 'game_servers', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async createPackage(gameId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const game = await this.gameRecord(gameId);
    const input = packageInput.parse(raw);
    const variant = await this.catalog.createVariant(game.product_id, { sku: input.sku, name: input.name, unit_id: input.unit_id, quantity: input.quantity, fulfillment_mode: input.fulfillment_mode, status: input.status, sort_order: input.sort_order }, actorId, requestId, correlationId);
    await this.catalog.initializeDraftScope(game.product_id, 'game', variant.id, 'game.variant.create', actorId,
      tx => tx.gameVariantDetails.create({ data: { variant_id: variant.id, game_id: game.product_id, game_currency: input.game_currency, quantity: input.quantity, region_code: input.region_code } }), requestId, correlationId);
    await this.catalog.configureInput(variant.id, { fields: input.input_fields }, actorId, requestId, correlationId);
    return variant;
  }

  async updatePackage(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const existing = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, relatedProductId: { product_type: 'game' }, fromGameVariantDetailsVariantId: { isNot: null } }, select: { id: true } });
    if (!existing) throw new NotFoundException('Game package not found');
    if (isVariantStatusUpdate(raw)) return this.catalog.setVariantStatus(variantId, raw, actorId, requestId, correlationId);
    const input = packageInput.partial().strict().parse(raw);
    const data = { ...input } as Record<string, unknown>;
    delete data.input_fields;
    delete data.game_currency;
    delete data.region_code;
    const variant = Object.keys(data).length ? await this.catalog.setVariantStatus(variantId, data, actorId, requestId, correlationId) : { id: variantId };
    if (input.game_currency !== undefined || input.region_code !== undefined || input.quantity !== undefined) {
      await this.prisma.$transaction(async tx => {
        const product = await lockMappingProduct(tx, variantId, 'game');
        await tx.gameVariantDetails.update({ where: { variant_id: variantId }, data: { ...(input.game_currency !== undefined ? { game_currency: input.game_currency } : {}), ...(input.region_code !== undefined ? { region_code: input.region_code } : {}), ...(input.quantity ? { quantity: input.quantity } : {}) } });
        await finishMappingProduct(tx, this.catalog, product);
        await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.variant.details.update', entitySchema: 'game', entityType: 'variant_details', entityId: variantId, outcome: 'success', requestId, correlationId }, tx);
      }, { isolationLevel: 'Serializable' });
    }
    if (input.input_fields) await this.catalog.configureInput(variantId, { fields: input.input_fields }, actorId, requestId, correlationId);
    return variant;
  }

  async providerReadiness(variantId: string) {
    uuid.parse(variantId);
    return this.prisma.integrationProviderMappings.findMany({
      where: { internal_variant_id: variantId },
      select: {
        id: true, verification_state: true, region_match: true, input_match: true, active: true,
        relatedProviderVariantId: {
          select: {
            external_variant_id: true, availability: true,
            relatedProviderProductId: {
              select: {
                external_product_id: true, sync_state: true,
                relatedProviderAccountId: {
                  select: {
                    environment: true, read_enabled: true, live_order_enabled: true, status: true,
                    relatedProviderId: { select: { code: true, status: true, trust_level: true } },
                    fromIntegrationProviderCapabilitiesProviderAccountId: { select: { operation: true, support_state: true, verified_at: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async createProviderMapping(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = providerMappingInput.parse(raw);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, fromGameVariantDetailsVariantId: { isNot: null } }, select: { id: true } });
    if (!variant) throw new NotFoundException('Game package not found');
    const active = canActivateMapping(input);
    return this.prisma.$transaction(async tx => {
      await lockProviderMappingSource(tx, input.provider_variant_id);
      const product = await lockMappingProduct(tx, variantId, 'game');
      const result = await tx.integrationProviderMappings.create({ data: { internal_variant_id: variantId, provider_variant_id: input.provider_variant_id, verification_state: input.verification_state, region_match: input.region_match, input_match: input.input_match, active, reviewed_by: input.verification_state === 'verified' ? actorId : undefined, reviewed_at: input.verification_state === 'verified' ? new Date() : undefined }, select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true, reviewed_at: true } });
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'game.provider_mapping.create', entitySchema: 'integration', entityType: 'provider_mappings', entityId: result.id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
  }

  async updateProviderMapping(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = z.object({ active: z.boolean() }).strict().parse(raw);
    return this.prisma.$transaction(async (tx) => {
      const where = { id, relatedInternalVariantId: {
        relatedProductId: { product_type: 'game' }, fromGameVariantDetailsVariantId: { isNot: null },
      } };
      const existing = await tx.integrationProviderMappings.findUnique({
        where, select: { internal_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true },
      });
      if (!existing) throw new NotFoundException('Provider mapping not found');
      const product = await lockMappingProduct(tx, existing.internal_variant_id, 'game');
      if (input.active && !canActivateMapping(existing)) throw new BadRequestException('Mapping must be verified with compatible region and input before activation');

      const result = await tx.integrationProviderMappings.update({
        where: { ...where, active: existing.active, ...(input.active ? {
          verification_state: existing.verification_state, region_match: existing.region_match, input_match: existing.input_match,
        } : {}) },
        data: { active: input.active }, select: { id: true, active: true },
      }).catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          throw new ConflictException('Provider mapping changed while updating');
        }
        throw error;
      });
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({
        actorUserId: actorId, actorType: 'user', action: input.active ? 'game.provider_mapping.activate' : 'game.provider_mapping.deactivate',
        entitySchema: 'integration', entityType: 'provider_mappings', entityId: id, outcome: 'success', requestId, correlationId,
        changes: [{ fieldName: 'active', before: existing.active, after: result.active }],
      }, tx);
      return result;
    });
  }

  inputRequirements(variantId: string) { return this.catalog.inputRequirements(variantId); }
  availability(variantId: string) { return this.catalog.availability(variantId); }
  packagePrice(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) { return this.catalog.setPrice(variantId, raw, actorId, requestId, correlationId); }
}
