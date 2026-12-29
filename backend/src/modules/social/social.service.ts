import { isPublicDistributionEnabled, publicProductWhere as catalogPublicProductWhere } from '../catalog/catalog-public-policy.js';
import { projectProductImages, publicProductImageQuery } from '../../common/public-artwork.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService, isVariantStatusUpdate } from '../catalog/catalog.service.js';
import { providerMappingMayActivate } from './social-provider-contract.js';
import { stageStoredAds4uBatch, stageStoredAds4uDraft, storedAds4uOptions } from './stored-ads4u-draft.js';
import { reviewStoredSocialMapping } from './stored-mapping-review.js';
import { lockProviderMappingSource } from '../integration/provider-mapping-source-lock.js';
import { finishMappingProduct, lockMappingProduct, mappingWriteConflict } from '../integration/mapping-product-lock.js';

const uuid = z.string().uuid();
export const socialPricePreviewPatterns = { quantity: /^\d{1,10}$/, currency_code: /^[A-Z]{3}$/ } as const;
const pricePreviewInput = z.object({
  quantity: z.string().regex(socialPricePreviewPatterns.quantity),
  currency_code: z.string().regex(socialPricePreviewPatterns.currency_code),
}).strict();
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), platform: uuid.optional(), category: uuid.optional(), kind: z.string().trim().max(60).optional(), sort: z.enum(['newest', 'name']).default('newest') });
const serviceInput = z.object({ market_id: uuid, platform_brand_id: uuid, service_kind: z.string().trim().min(1).max(80), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), min_quantity: z.number().int().min(1).max(1_000_000_000), max_quantity: z.number().int().min(1).max(1_000_000_000), refill_supported: z.boolean().default(false), cancel_supported: z.boolean().default(false), compliance_review: z.enum(['pending', 'approved', 'rejected']).default('pending'), status: z.enum(['draft', 'published', 'archived']).default('draft') }).strict();
const serviceUpdate = serviceInput.partial().extend({ expected_version: z.number().int().min(1).max(2147483647).optional() }).strict();
const variantInput = z.object({ sku: z.string().trim().min(1).max(120), name: z.string().trim().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']).default('automatic'), status: z.enum(['active', 'inactive', 'retired']).default('active'), min_quantity: z.number().int().min(1).max(1_000_000_000), max_quantity: z.number().int().min(1).max(1_000_000_000), quantity_step: z.number().int().min(1).max(1_000_000_000).default(1), price_basis_quantity: z.number().int().min(1).max(1_000_000_000), estimated_delivery: z.string().trim().max(300).optional(), conditions: z.string().trim().max(2000).optional(), sort_order: z.number().int().min(0).default(0), input_fields: z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50).refine((fields) => fields.every((field) => !/password|passphrase|credential|secret/i.test(`${field.field_key} ${field.label}`)), 'Social account credentials must not be collected') }).strict();
const providerMappingInput = z.object({ provider_variant_id: uuid, verification_state: z.enum(['pending', 'verified', 'rejected']).default('pending'), region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown'), input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown') }).strict();

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly audit: AuditService) {}

  stageStoredAds4u(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    return stageStoredAds4uDraft(this.prisma, this.audit, raw, actorId, requestId, correlationId);
  }

  stageStoredAds4uBatch(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    return stageStoredAds4uBatch(this.prisma, this.audit, raw, actorId, requestId, correlationId);
  }

  storedAds4uOptions(raw: unknown) { return storedAds4uOptions(this.prisma, raw); }

  reviewStoredMapping(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    return reviewStoredSocialMapping(this.prisma, this.audit, id, raw, actorId, requestId, correlationId);
  }

  async list(raw: unknown) {
    const q = querySchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { ...catalogPublicProductWhere, product_type: 'social_service', fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved', ...(q.platform ? { platform_brand_id: q.platform } : {}), ...(q.kind ? { service_kind: q.kind } : {}) } }, ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] } : {}), ...(q.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: q.category } } } : {}) };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, orderBy: q.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: { id: true, slug: true, name: true, description: true, market_id: true, brand_id: true, fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, min_quantity: true, max_quantity: true, refill_supported: true, cancel_supported: true } }, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: publicProductImageQuery, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, name: true, quantity: true, unit_id: true, fromSocialVariantDetailsVariantId: { select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } }),
    ]);
    const data = rows.map((row) => ({ ...row, fromCatalogProductImagesProductId: projectProductImages(row.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: row.fromCatalogProductVariantsProductId.map((variant) => {
      const { fromSocialVariantDetailsVariantId, ...publicVariant } = variant;
      const constraints = fromSocialVariantDetailsVariantId?.input_constraints as { estimated_delivery?: string; conditions?: string } | undefined;
      return { ...publicVariant, min_quantity: fromSocialVariantDetailsVariantId?.min_quantity, max_quantity: fromSocialVariantDetailsVariantId?.max_quantity, quantity_step: fromSocialVariantDetailsVariantId?.quantity_step, estimated_delivery: constraints?.estimated_delivery, conditions: constraints?.conditions, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) };
    }) }));
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async platforms() {
    if (!isPublicDistributionEnabled()) return [];
    return this.prisma.masterBrands.findMany({ where: { fromSocialServiceDetailsPlatformBrandId: { some: { compliance_review: 'approved', relatedProductId: { ...catalogPublicProductWhere } } } }, orderBy: { name: 'asc' }, select: { id: true, code: true, name: true, logo_asset_id: true } });
  }

  async categories() {
    return this.prisma.masterCategories.findMany({ where: { active: true, fromCatalogProductCategoriesCategoryId: { some: { relatedProductId: { ...catalogPublicProductWhere, product_type: 'social_service', fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } } } } }, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }], select: { id: true, code: true, name: true, slug: true, parent_id: true } });
  }

  async detail(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findFirst({ where: { id, ...catalogPublicProductWhere, product_type: 'social_service', fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } }, select: { id: true, slug: true, name: true, description: true, market_id: true, brand_id: true, fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, min_quantity: true, max_quantity: true, refill_supported: true, cancel_supported: true } }, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: publicProductImageQuery, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromSocialVariantDetailsVariantId: { select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } });
    if (!result) throw new NotFoundException('Service not found');
    return { ...result, fromCatalogProductImagesProductId: projectProductImages(result.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: result.fromCatalogProductVariantsProductId.map((variant) => {
      const { fromSocialVariantDetailsVariantId, ...publicVariant } = variant;
      const constraints = fromSocialVariantDetailsVariantId?.input_constraints as { estimated_delivery?: string; conditions?: string } | undefined;
      return { ...publicVariant, min_quantity: fromSocialVariantDetailsVariantId?.min_quantity, max_quantity: fromSocialVariantDetailsVariantId?.max_quantity, quantity_step: fromSocialVariantDetailsVariantId?.quantity_step, estimated_delivery: constraints?.estimated_delivery, conditions: constraints?.conditions, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) };
    }) };
  }

  async availability(productId: string) {
    const service = await this.detail(productId);
    const availableVariants = service.fromCatalogProductVariantsProductId.filter((variant) => variant.fromCatalogPricesVariantId.length > 0);
    return { available: availableVariants.length > 0, variant_count: service.fromCatalogProductVariantsProductId.length };
  }

  async create(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = serviceInput.parse(raw);
    if (input.max_quantity < input.min_quantity) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
    if (input.status === 'published' && input.compliance_review !== 'approved') throw new BadRequestException('Compliance review must be approved before publishing');
    const product = await this.catalog.createProduct({ canonical_id: `social:${input.slug}`, market_id: input.market_id, brand_id: input.platform_brand_id, product_type: 'social_service', slug: input.slug, name: input.name, description: input.description, status: input.status }, actorId, requestId, correlationId);
    await this.catalog.initializeDraftScope(product.id, 'social_service', null, 'social.service.create', actorId,
      tx => tx.socialServiceDetails.create({ data: { product_id: product.id, platform_brand_id: input.platform_brand_id, service_kind: input.service_kind, min_quantity: input.min_quantity, max_quantity: input.max_quantity, refill_supported: input.refill_supported, cancel_supported: input.cancel_supported, compliance_review: input.compliance_review } }), requestId, correlationId);
    return this.adminDetail(product.id);
  }

  async adminDetail(id: string, db: PrismaService | Prisma.TransactionClient = this.prisma) {
    uuid.parse(id);
    const result = await db.catalogProducts.findFirst({ where: { id, product_type: 'social_service' }, include: { fromSocialServiceDetailsProductId: true, fromCatalogProductVariantsProductId: { include: { fromSocialVariantDetailsVariantId: true, fromCatalogPricesVariantId: { orderBy: { effective_from: 'desc' }, take: 1 } } }, fromCatalogProductCategoriesProductId: true, fromCatalogProductImagesProductId: true, fromCatalogProductTagsProductId: true } });
    if (!result) throw new NotFoundException('Service not found');
    return {
      ...result,
      fromCatalogProductVariantsProductId: result.fromCatalogProductVariantsProductId.map((variant) => ({
        ...variant,
        fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({
          ...price,
          retail_minor: price.retail_minor.toString(),
        })),
      })),
    };
  }

  async adminList(raw: unknown) {
    const q = querySchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = {
      product_type: 'social_service',
      fromSocialServiceDetailsProductId: { is: {
        ...(q.platform ? { platform_brand_id: q.platform } : {}),
        ...(q.kind ? { service_kind: q.kind } : {}),
      } },
      ...(q.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: q.category } } } : {}),
      ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({
        where, orderBy: q.sort === 'name' ? [{ name: 'asc' }, { id: 'asc' }] : [{ created_at: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize, take: q.pageSize,
        select: { id: true, slug: true, name: true, status: true, created_at: true, published_at: true,
          fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, compliance_review: true } } },
      }),
    ]);
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async update(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = serviceUpdate.parse(raw);
    if (!Object.keys(input).some(key => key !== 'expected_version')) throw new BadRequestException('At least one field is required');
    if ((input.compliance_review !== undefined || input.status === 'published') && input.expected_version === undefined) {
      throw new BadRequestException('Expected version is required for review and publication');
    }
    return this.prisma.$transaction(async (tx) => {
      const [product] = await tx.$queryRaw<{ id: string; status: string; row_version: number }[]>`SELECT id, status, row_version FROM catalog.products WHERE id = ${id}::uuid AND product_type = 'social_service' FOR UPDATE`;
      if (!product) throw new NotFoundException('Service not found');
      if (input.expected_version !== undefined && input.expected_version !== product.row_version) throw new ConflictException('Service changed; reload before saving');
      const current = await tx.socialServiceDetails.findUnique({ where: { product_id: id }, select: { min_quantity: true, max_quantity: true, compliance_review: true } });
      if (!current) throw new ConflictException('Service details are unavailable');
      if ((input.max_quantity ?? current.max_quantity) < (input.min_quantity ?? current.min_quantity)) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
      const reviewChanged = input.compliance_review !== undefined && input.compliance_review !== current.compliance_review;
      if (input.status === 'published' && (reviewChanged || (input.compliance_review ?? current.compliance_review) !== 'approved')) {
        throw new BadRequestException('Review must be approved before a separate publication action');
      }
      if (input.status === 'published') {
        if (Object.keys(input).some(key => key !== 'status' && key !== 'expected_version')) throw new BadRequestException('Publish separately after completing the draft');
      }
      const status = reviewChanged && product.status === 'published' ? (input.status ?? 'draft') : input.status;
      await tx.catalogProducts.update({ where: { id }, data: { row_version: { increment: 1 }, ...(input.market_id ? { market_id: input.market_id } : {}), ...(input.platform_brand_id ? { brand_id: input.platform_brand_id } : {}), ...(input.slug ? { slug: input.slug } : {}), ...(input.name ? { name: input.name } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(status ? { status, published_at: status === 'published' ? new Date() : status === 'draft' ? null : undefined } : {}) } });
      await tx.socialServiceDetails.update({ where: { product_id: id }, data: { ...(input.platform_brand_id ? { platform_brand_id: input.platform_brand_id } : {}), ...(input.service_kind ? { service_kind: input.service_kind } : {}), ...(input.min_quantity ? { min_quantity: input.min_quantity } : {}), ...(input.max_quantity ? { max_quantity: input.max_quantity } : {}), ...(input.refill_supported !== undefined ? { refill_supported: input.refill_supported } : {}), ...(input.cancel_supported !== undefined ? { cancel_supported: input.cancel_supported } : {}), ...(input.compliance_review ? { compliance_review: input.compliance_review } : {}) } });
      if ((status ?? product.status) === 'published') await this.catalog.assertPublicationEligible(tx, id);
      await this.audit.record({
        actorUserId: actorId, actorType: 'user', action: 'social.service.update', entitySchema: 'social', entityType: 'service_details', entityId: id, outcome: 'success', requestId, correlationId,
        changes: [
          ...(reviewChanged ? [{ fieldName: 'compliance_review', before: current.compliance_review, after: input.compliance_review }] : []),
          ...(status && status !== product.status ? [{ fieldName: 'status', before: product.status, after: status }] : []),
        ],
      }, tx);
      return this.adminDetail(id, tx);
    }, { isolationLevel: 'Serializable' });
  }

  async archive(id: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireService(id);
    const result = await this.catalog.archiveProduct(id, actorId, requestId, correlationId);
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.service.archive', entitySchema: 'social', entityType: 'service_details', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async createVariant(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const product = await this.requireService(productId);
    const input = variantInput.parse(raw);
    if (input.max_quantity < input.min_quantity) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
    const variant = await this.catalog.createVariant(product.id, { sku: input.sku, name: input.name, unit_id: input.unit_id, quantity: input.quantity, fulfillment_mode: input.fulfillment_mode, status: input.status, sort_order: input.sort_order }, actorId, requestId, correlationId);
    const constraints: Prisma.InputJsonObject = { price_basis_quantity: input.price_basis_quantity, ...(input.estimated_delivery ? { estimated_delivery: input.estimated_delivery } : {}), ...(input.conditions ? { conditions: input.conditions } : {}) };
    await this.catalog.initializeDraftScope(product.id, 'social_service', variant.id, 'social.variant.create', actorId,
      tx => tx.socialVariantDetails.create({ data: { variant_id: variant.id, min_quantity: input.min_quantity, max_quantity: input.max_quantity, quantity_step: input.quantity_step, input_constraints: constraints } }), requestId, correlationId);
    await this.catalog.configureInput(variant.id, { fields: input.input_fields }, actorId, requestId, correlationId);
    return variant;
  }

  async updateVariant(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const current = await this.prisma.socialVariantDetails.findUniqueOrThrow({ where: { variant_id: id }, select: { min_quantity: true, max_quantity: true } });
    if (isVariantStatusUpdate(raw)) return this.catalog.setVariantStatus(id, raw, actorId, requestId, correlationId);
    const input = variantInput.partial().strict().parse(raw);
    if ((input.max_quantity ?? current.max_quantity) < (input.min_quantity ?? current.min_quantity)) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
    const variantData = { ...input } as Record<string, unknown>;
    for (const key of ['min_quantity', 'max_quantity', 'quantity_step', 'price_basis_quantity', 'estimated_delivery', 'conditions', 'input_fields']) delete variantData[key];
    if (Object.keys(variantData).length) await this.catalog.setVariantStatus(id, variantData, actorId, requestId, correlationId);
    const constraints: Record<string, unknown> = {};
    if (input.price_basis_quantity !== undefined) constraints.price_basis_quantity = input.price_basis_quantity;
    if (input.estimated_delivery !== undefined) constraints.estimated_delivery = input.estimated_delivery;
    if (input.conditions !== undefined) constraints.conditions = input.conditions;
    if (Object.keys(constraints).length || input.min_quantity !== undefined || input.max_quantity !== undefined || input.quantity_step !== undefined) {
      await this.prisma.$transaction(async tx => {
        const product = await lockMappingProduct(tx, id, 'social_service');
        const existing = await tx.socialVariantDetails.findUniqueOrThrow({ where: { variant_id: id }, select: { min_quantity: true, max_quantity: true, input_constraints: true } });
        if ((input.max_quantity ?? existing.max_quantity) < (input.min_quantity ?? existing.min_quantity)) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
        const previous = existing.input_constraints && typeof existing.input_constraints === 'object' && !Array.isArray(existing.input_constraints) ? existing.input_constraints as Record<string, unknown> : {};
        await tx.socialVariantDetails.update({ where: { variant_id: id }, data: {
          ...(input.min_quantity !== undefined ? { min_quantity: input.min_quantity } : {}),
          ...(input.max_quantity !== undefined ? { max_quantity: input.max_quantity } : {}),
          ...(input.quantity_step !== undefined ? { quantity_step: input.quantity_step } : {}),
          ...(Object.keys(constraints).length ? { input_constraints: { ...previous, ...constraints } as Prisma.InputJsonObject } : {}),
        } });
        await finishMappingProduct(tx, this.catalog, product);
        await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.variant.details.update', entitySchema: 'social', entityType: 'variant_details', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      }, { isolationLevel: 'Serializable' });
    }
    if (input.input_fields) await this.catalog.configureInput(id, { fields: input.input_fields }, actorId, requestId, correlationId);
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.variant.update', entitySchema: 'social', entityType: 'variant_details', entityId: id, outcome: 'success', requestId, correlationId });
    return this.adminDetail((await this.prisma.catalogProductVariants.findUniqueOrThrow({ where: { id }, select: { product_id: true } })).product_id);
  }

  async validateInput(variantId: string, raw: unknown) {
    await this.requirePublicVariant(variantId);
    const { quantity, values } = z.object({ quantity: z.union([z.string(), z.number()]).optional(), values: z.record(z.string(), z.unknown()) }).strict().parse(raw);
    const detail = await this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { min_quantity: true, max_quantity: true, quantity_step: true } });
    if (!detail) throw new NotFoundException('Service variant not found');
    const errors: Record<string, string> = {};
    if (quantity !== undefined) {
      const error = quantityError(quantity, detail.min_quantity, detail.max_quantity, detail.quantity_step);
      if (error) errors.quantity = error;
    }
    const dynamic = await this.catalog.validateInput(variantId, values);
    Object.assign(errors, dynamic.errors);
    const links = Object.entries(values).filter(([key]) => /^(target_url|url|link)$/i.test(key));
    for (const [field, url] of links) {
      if (!isSafeSocialTargetUrl(url)) errors[field] = 'Target URL must be an absolute HTTPS URL without embedded credentials';
    }
    return { valid: Object.keys(errors).length === 0, errors };
  }

  async inputRequirements(variantId: string) {
    await this.requirePublicVariant(variantId);
    return this.catalog.inputRequirements(variantId);
  }

  async pricePreview(variantId: string, raw: unknown) {
    uuid.parse(variantId);
    await this.requirePublicVariant(variantId);
    const { quantity, currency_code } = pricePreviewInput.parse(raw);
    const now = new Date();
    const [details, price] = await Promise.all([
      this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }),
      this.prisma.catalogPrices.findFirst({ where: { variant_id: variantId, currency_code, effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] }, orderBy: { effective_from: 'desc' }, select: { currency_code: true, retail_minor: true } }),
    ]);
    if (!details || !price) throw new NotFoundException('Current service price not found');
    const error = quantityError(quantity, details.min_quantity, details.max_quantity, details.quantity_step);
    if (error) throw new BadRequestException(error);
    const basis = (details.input_constraints as { price_basis_quantity?: number } | null)?.price_basis_quantity;
    if (!basis || !Number.isSafeInteger(basis) || basis < 1) throw new BadRequestException('Service price basis is not configured');
    const amount = calculateSocialPrice(price.retail_minor, BigInt(quantity), BigInt(basis));
    return { currency_code: price.currency_code, quantity, price_basis_quantity: basis, retail_minor: amount.toString() };
  }

  async createProviderMapping(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = providerMappingInput.parse(raw);
    const variant = await this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { variant_id: true } });
    if (!variant) throw new NotFoundException('Social service variant not found');
    const active = providerMappingMayActivate(input);
    return this.prisma.$transaction(async tx => {
      await lockProviderMappingSource(tx, input.provider_variant_id);
      const product = await lockMappingProduct(tx, variantId, 'social_service');
      const result = await tx.integrationProviderMappings.create({ data: { internal_variant_id: variantId, provider_variant_id: input.provider_variant_id, verification_state: input.verification_state, region_match: input.region_match, input_match: input.input_match, active, reviewed_by: input.verification_state === 'verified' ? actorId : undefined, reviewed_at: input.verification_state === 'verified' ? new Date() : undefined }, select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true, reviewed_at: true } });
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.provider_mapping.create', entitySchema: 'integration', entityType: 'provider_mappings', entityId: result.id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
  }

  async setServiceAvailability(id: string, enabled: boolean, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    return this.prisma.$transaction(async (tx) => {
      const [product] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM catalog.products WHERE id = ${id}::uuid AND product_type = 'social_service' FOR UPDATE`;
      if (!product) throw new NotFoundException('Service not found');
      const details = await tx.socialServiceDetails.findUnique({ where: { product_id: id }, select: { compliance_review: true } });
      if (!details) throw new ConflictException('Service details are unavailable');
      if (enabled && details.compliance_review !== 'approved') throw new BadRequestException('Service compliance review must be approved before resume');
      if (enabled) await this.catalog.assertPublicationEligible(tx, id);
      const result = await tx.catalogProducts.update({ where: { id }, data: { status: enabled ? 'published' : 'draft', published_at: enabled ? new Date() : null, row_version: { increment: 1 } }, select: { id: true, status: true, published_at: true } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: enabled ? 'social.service.resume' : 'social.service.pause', entitySchema: 'social', entityType: 'service_details', entityId: product.id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    }, { isolationLevel: 'Serializable' });
  }

  async linkCategory(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireService(productId);
    return this.catalog.linkProduct(productId, 'category', raw, actorId, requestId, correlationId);
  }

  async unlinkCategory(productId: string, linkId: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireService(productId);
    return this.catalog.unlinkProduct(productId, 'category', linkId, actorId, requestId, correlationId);
  }

  async providerReadiness(variantId: string) {
    uuid.parse(variantId);
    await this.requireSocialVariant(variantId);
    return this.prisma.integrationProviderMappings.findMany({
      where: { internal_variant_id: variantId },
      select: {
        id: true, verification_state: true, region_match: true, input_match: true, active: true,
        relatedProviderVariantId: {
          select: {
            external_variant_id: true, availability: true,
            fromIntegrationProviderPricesProviderVariantId: { orderBy: { observed_at: 'desc' }, take: 1, select: { cost_numeric: true, currency_code: true, pricing_basis: true, fresh_until: true, observed_at: true } },
            relatedProviderProductId: {
              select: {
                external_product_id: true, sync_state: true,
                relatedProviderAccountId: {
                  select: {
                    environment: true, status: true, read_enabled: true, live_order_enabled: true,
                    relatedProviderId: { select: { code: true, status: true, trust_level: true } },
                  },
                },
              },
            },
          },
        },
      },
    }).then((mappings) => mappings.map((mapping) => ({ ...mapping, relatedProviderVariantId: { ...mapping.relatedProviderVariantId, fromIntegrationProviderPricesProviderVariantId: mapping.relatedProviderVariantId.fromIntegrationProviderPricesProviderVariantId.map((price) => ({ ...price, cost_numeric: price.cost_numeric.toString() })) } })));
  }

  async updateProviderMapping(mappingId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(mappingId);
    const { active } = z.object({ active: z.boolean() }).strict().parse(raw);
    const mapping = await this.prisma.integrationProviderMappings.findUnique({ where: { id: mappingId }, select: { id: true, internal_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } });
    if (!mapping) throw new NotFoundException('Provider mapping not found');
    await this.requireSocialVariant(mapping.internal_variant_id);
    if (active && !providerMappingMayActivate(mapping)) throw new BadRequestException('Provider mapping must be verified with compatible region and input before activation');
    return this.prisma.$transaction(async tx => {
      const product = await lockMappingProduct(tx, mapping.internal_variant_id, 'social_service');
      const result = await tx.integrationProviderMappings.update({ where: { id: mappingId, internal_variant_id: mapping.internal_variant_id,
        verification_state: mapping.verification_state, region_match: mapping.region_match, input_match: mapping.input_match, active: mapping.active },
      data: { active, reviewed_by: active ? actorId : undefined, reviewed_at: active ? new Date() : undefined },
      select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } }).catch(mappingWriteConflict);
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.provider_mapping.update', entitySchema: 'integration', entityType: 'provider_mappings', entityId: mappingId, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
  }

  private async requireService(id: string) {
    uuid.parse(id);
    const product = await this.prisma.catalogProducts.findUnique({ where: { id }, select: { id: true, product_type: true } });
    if (!product || product.product_type !== 'social_service') throw new NotFoundException('Service not found');
    return product;
  }

  private async requirePublicVariant(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, status: 'active', relatedProductId: { ...catalogPublicProductWhere, product_type: 'social_service', fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } } }, select: { id: true } });
    if (!variant) throw new NotFoundException('Service variant not found');
    return variant;
  }

  private async requireSocialVariant(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { variant_id: true } });
    if (!variant) throw new NotFoundException('Social service variant not found');
    return variant;
  }
}

export function isSafeSocialTargetUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export function quantityError(value: unknown, minimum: number, maximum: number, step: number): string | undefined {
  const quantityText = String(value);
  if (!/^\d{1,10}$/.test(quantityText)) return 'Quantity must be a whole number';
  if (![minimum, maximum, step].every(Number.isSafeInteger) || minimum < 1 || maximum < minimum || step < 1) return 'Service quantity bounds are not configured';
  const quantity = BigInt(quantityText);
  if (quantity < BigInt(minimum) || quantity > BigInt(maximum)) return `Quantity must be between ${minimum} and ${maximum}`;
  if (quantity % BigInt(step) !== 0n) return `Quantity must use step ${step}`;
  return undefined;
}

export function calculateSocialPrice(unitPriceMinor: bigint, quantity: bigint, priceBasisQuantity: bigint): bigint {
  if (unitPriceMinor < 0n || quantity < 0n || priceBasisQuantity < 1n) throw new RangeError('Price inputs are out of range');
  return (unitPriceMinor * quantity + priceBasisQuantity / 2n) / priceBasisQuantity;
}
