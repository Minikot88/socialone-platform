import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { providerMappingMayActivate } from './social-provider-contract.js';

const uuid = z.string().uuid();
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), platform: uuid.optional(), category: uuid.optional(), kind: z.string().trim().max(60).optional(), sort: z.enum(['newest', 'name']).default('newest') });
const serviceInput = z.object({ market_id: uuid, platform_brand_id: uuid, service_kind: z.string().trim().min(1).max(80), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), min_quantity: z.number().int().min(1).max(1_000_000_000), max_quantity: z.number().int().min(1).max(1_000_000_000), refill_supported: z.boolean().default(false), cancel_supported: z.boolean().default(false), compliance_review: z.enum(['pending', 'approved', 'rejected']).default('pending'), status: z.enum(['draft', 'published', 'archived']).default('draft') }).strict();
const variantInput = z.object({ sku: z.string().trim().min(1).max(120), name: z.string().trim().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']).default('automatic'), status: z.enum(['active', 'inactive', 'retired']).default('active'), min_quantity: z.number().int().min(1).max(1_000_000_000), max_quantity: z.number().int().min(1).max(1_000_000_000), quantity_step: z.number().int().min(1).max(1_000_000_000).default(1), price_basis_quantity: z.number().int().min(1).max(1_000_000_000), estimated_delivery: z.string().trim().max(300).optional(), conditions: z.string().trim().max(2000).optional(), sort_order: z.number().int().min(0).default(0), input_fields: z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50).refine((fields) => fields.every((field) => !/password|passphrase|credential|secret/i.test(`${field.field_key} ${field.label}`)), 'Social account credentials must not be collected') }).strict();
const providerMappingInput = z.object({ provider_variant_id: uuid, verification_state: z.enum(['pending', 'verified', 'rejected']).default('pending'), region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown'), input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown') }).strict();

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly audit: AuditService) {}

  async list(raw: unknown) {
    const q = querySchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: 'social_service', status: 'published', published_at: { not: null }, relatedMarketId: { active: true }, fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved', ...(q.platform ? { platform_brand_id: q.platform } : {}), ...(q.kind ? { service_kind: q.kind } : {}) } }, ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] } : {}), ...(q.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: q.category } } } : {}) };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, orderBy: q.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: { id: true, slug: true, name: true, description: true, market_id: true, brand_id: true, fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, min_quantity: true, max_quantity: true, refill_supported: true, cancel_supported: true } }, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: { orderBy: { sort_order: 'asc' }, select: { asset_id: true, alt_text: true, is_primary: true } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, name: true, quantity: true, unit_id: true, fromSocialVariantDetailsVariantId: { select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } }),
    ]);
    const data = rows.map((row) => ({ ...row, fromCatalogProductVariantsProductId: row.fromCatalogProductVariantsProductId.map((variant) => {
      const { fromSocialVariantDetailsVariantId, ...publicVariant } = variant;
      const constraints = fromSocialVariantDetailsVariantId?.input_constraints as { estimated_delivery?: string; conditions?: string } | undefined;
      return { ...publicVariant, min_quantity: fromSocialVariantDetailsVariantId?.min_quantity, max_quantity: fromSocialVariantDetailsVariantId?.max_quantity, quantity_step: fromSocialVariantDetailsVariantId?.quantity_step, estimated_delivery: constraints?.estimated_delivery, conditions: constraints?.conditions, fromCatalogPricesVariantId: variant.fromCatalogPricesVariantId.map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })) };
    }) }));
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async platforms() {
    return this.prisma.masterBrands.findMany({ where: { fromSocialServiceDetailsPlatformBrandId: { some: { compliance_review: 'approved', relatedProductId: { status: 'published', published_at: { not: null }, relatedMarketId: { active: true } } } } }, orderBy: { name: 'asc' }, select: { id: true, code: true, name: true, logo_asset_id: true } });
  }

  async categories() {
    return this.prisma.masterCategories.findMany({ where: { active: true, fromCatalogProductCategoriesCategoryId: { some: { relatedProductId: { product_type: 'social_service', status: 'published', published_at: { not: null }, relatedMarketId: { active: true }, fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } } } } }, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }], select: { id: true, code: true, name: true, slug: true, parent_id: true } });
  }

  async detail(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findFirst({ where: { id, product_type: 'social_service', status: 'published', published_at: { not: null }, relatedMarketId: { active: true }, fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } }, select: { id: true, slug: true, name: true, description: true, market_id: true, brand_id: true, fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, min_quantity: true, max_quantity: true, refill_supported: true, cancel_supported: true } }, fromCatalogProductCategoriesProductId: { select: { category_id: true } }, fromCatalogProductImagesProductId: { orderBy: { sort_order: 'asc' }, select: { asset_id: true, alt_text: true, is_primary: true } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true, fromSocialVariantDetailsVariantId: { select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } });
    if (!result) throw new NotFoundException('Service not found');
    return { ...result, fromCatalogProductVariantsProductId: result.fromCatalogProductVariantsProductId.map((variant) => {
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
    try {
      await this.prisma.socialServiceDetails.create({ data: { product_id: product.id, platform_brand_id: input.platform_brand_id, service_kind: input.service_kind, min_quantity: input.min_quantity, max_quantity: input.max_quantity, refill_supported: input.refill_supported, cancel_supported: input.cancel_supported, compliance_review: input.compliance_review } });
    } catch (error) {
      await this.catalog.archiveProduct(product.id, actorId, requestId, correlationId);
      throw error;
    }
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.service.create', entitySchema: 'social', entityType: 'service_details', entityId: product.id, outcome: 'success', requestId, correlationId });
    return this.adminDetail(product.id);
  }

  async adminDetail(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findFirst({ where: { id, product_type: 'social_service' }, include: { fromSocialServiceDetailsProductId: true, fromCatalogProductVariantsProductId: { include: { fromSocialVariantDetailsVariantId: true, fromCatalogPricesVariantId: { orderBy: { effective_from: 'desc' }, take: 1 } } }, fromCatalogProductCategoriesProductId: true, fromCatalogProductImagesProductId: true, fromCatalogProductTagsProductId: true } });
    if (!result) throw new NotFoundException('Service not found');
    return result;
  }

  async adminList(raw: unknown) {
    const q = querySchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: 'social_service', ...(q.platform ? { fromSocialServiceDetailsProductId: { is: { platform_brand_id: q.platform } } } : {}), ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.catalogProducts.count({ where }), this.prisma.catalogProducts.findMany({ where, orderBy: q.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: { id: true, slug: true, name: true, status: true, published_at: true, fromSocialServiceDetailsProductId: { select: { platform_brand_id: true, service_kind: true, compliance_review: true } } } })]);
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async update(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireService(id);
    const input = serviceInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const current = await this.prisma.socialServiceDetails.findUniqueOrThrow({ where: { product_id: id }, select: { min_quantity: true, max_quantity: true } });
    if ((input.max_quantity ?? current.max_quantity) < (input.min_quantity ?? current.min_quantity)) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
    if (input.status === 'published') {
      const compliance = await this.prisma.socialServiceDetails.findUniqueOrThrow({ where: { product_id: id }, select: { compliance_review: true } });
      if ((input.compliance_review ?? compliance.compliance_review) !== 'approved') throw new BadRequestException('Compliance review must be approved before publishing');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.catalogProducts.update({ where: { id }, data: { ...(input.market_id ? { market_id: input.market_id } : {}), ...(input.platform_brand_id ? { brand_id: input.platform_brand_id } : {}), ...(input.slug ? { slug: input.slug } : {}), ...(input.name ? { name: input.name } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.status ? { status: input.status, published_at: input.status === 'published' ? new Date() : input.status === 'draft' ? null : undefined } : {}) } });
      await tx.socialServiceDetails.update({ where: { product_id: id }, data: { ...(input.platform_brand_id ? { platform_brand_id: input.platform_brand_id } : {}), ...(input.service_kind ? { service_kind: input.service_kind } : {}), ...(input.min_quantity ? { min_quantity: input.min_quantity } : {}), ...(input.max_quantity ? { max_quantity: input.max_quantity } : {}), ...(input.refill_supported !== undefined ? { refill_supported: input.refill_supported } : {}), ...(input.cancel_supported !== undefined ? { cancel_supported: input.cancel_supported } : {}), ...(input.compliance_review ? { compliance_review: input.compliance_review } : {}) } });
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.service.update', entitySchema: 'social', entityType: 'service_details', entityId: id, outcome: 'success', requestId, correlationId });
    return this.adminDetail(id);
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
    try {
      await this.prisma.socialVariantDetails.create({ data: { variant_id: variant.id, min_quantity: input.min_quantity, max_quantity: input.max_quantity, quantity_step: input.quantity_step, input_constraints: constraints } });
      await this.catalog.configureInput(variant.id, { fields: input.input_fields }, actorId, requestId, correlationId);
    } catch (error) {
      await this.catalog.setVariantStatus(variant.id, { status: 'retired' }, actorId, requestId, correlationId);
      throw error;
    }
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.variant.create', entitySchema: 'social', entityType: 'variant_details', entityId: variant.id, outcome: 'success', requestId, correlationId });
    return variant;
  }

  async updateVariant(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = variantInput.partial().strict().parse(raw);
    const current = await this.prisma.socialVariantDetails.findUniqueOrThrow({ where: { variant_id: id }, select: { min_quantity: true, max_quantity: true } });
    if ((input.max_quantity ?? current.max_quantity) < (input.min_quantity ?? current.min_quantity)) throw new BadRequestException('Maximum quantity must be at least minimum quantity');
    const variantData = { ...input } as Record<string, unknown>;
    for (const key of ['min_quantity', 'max_quantity', 'quantity_step', 'price_basis_quantity', 'estimated_delivery', 'conditions', 'input_fields']) delete variantData[key];
    if (Object.keys(variantData).length) await this.catalog.setVariantStatus(id, variantData, actorId, requestId, correlationId);
    const constraints: Record<string, unknown> = {};
    if (input.price_basis_quantity !== undefined) constraints.price_basis_quantity = input.price_basis_quantity;
    if (input.estimated_delivery !== undefined) constraints.estimated_delivery = input.estimated_delivery;
    if (input.conditions !== undefined) constraints.conditions = input.conditions;
    const existingDetails = Object.keys(constraints).length ? await this.prisma.socialVariantDetails.findUniqueOrThrow({ where: { variant_id: id }, select: { input_constraints: true } }) : undefined;
    const mergedConstraints = existingDetails?.input_constraints && typeof existingDetails.input_constraints === 'object' && !Array.isArray(existingDetails.input_constraints) ? { ...(existingDetails.input_constraints as Record<string, unknown>), ...constraints } : constraints;
    const details = { ...(input.min_quantity !== undefined ? { min_quantity: input.min_quantity } : {}), ...(input.max_quantity !== undefined ? { max_quantity: input.max_quantity } : {}), ...(input.quantity_step !== undefined ? { quantity_step: input.quantity_step } : {}), ...(Object.keys(constraints).length ? { input_constraints: mergedConstraints as Prisma.InputJsonObject } : {}) };
    if (Object.keys(details).length) await this.prisma.socialVariantDetails.update({ where: { variant_id: id }, data: details });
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
    const urlEntry = Object.entries(values).find(([key]) => /^(target_url|url|link)$/i.test(key));
    if (urlEntry) {
      const url = isSafeSocialTargetUrl(urlEntry[1]);
      if (!url) errors[urlEntry[0]] = 'Target URL must be an absolute HTTPS URL without embedded credentials';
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
    const { quantity, currency_code } = z.object({ quantity: z.string().regex(/^\d{1,10}$/), currency_code: z.string().regex(/^[A-Z]{3}$/) }).strict().parse(raw);
    const [details, price] = await Promise.all([
      this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { min_quantity: true, max_quantity: true, quantity_step: true, input_constraints: true } }),
      this.prisma.catalogPrices.findFirst({ where: { variant_id: variantId, currency_code, effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, select: { currency_code: true, retail_minor: true } }),
    ]);
    if (!details || !price) throw new NotFoundException('Current service price not found');
    const qty = BigInt(quantity);
    if (qty < BigInt(details.min_quantity) || qty > BigInt(details.max_quantity) || qty % BigInt(details.quantity_step) !== 0n) throw new BadRequestException('Quantity is outside the allowed range or step');
    const basis = (details.input_constraints as { price_basis_quantity?: number }).price_basis_quantity;
    if (!basis || !Number.isSafeInteger(basis) || basis < 1) throw new BadRequestException('Service price basis is not configured');
    const amount = calculateSocialPrice(price.retail_minor, qty, BigInt(basis));
    return { currency_code: price.currency_code, quantity, price_basis_quantity: basis, retail_minor: amount.toString() };
  }

  async createProviderMapping(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(variantId);
    const input = providerMappingInput.parse(raw);
    const variant = await this.prisma.socialVariantDetails.findUnique({ where: { variant_id: variantId }, select: { variant_id: true } });
    if (!variant) throw new NotFoundException('Social service variant not found');
    const active = providerMappingMayActivate(input);
    const result = await this.prisma.integrationProviderMappings.create({ data: { internal_variant_id: variantId, provider_variant_id: input.provider_variant_id, verification_state: input.verification_state, region_match: input.region_match, input_match: input.input_match, active, reviewed_by: input.verification_state === 'verified' ? actorId : undefined, reviewed_at: input.verification_state === 'verified' ? new Date() : undefined }, select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true, reviewed_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.provider_mapping.create', entitySchema: 'integration', entityType: 'provider_mappings', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async setServiceAvailability(id: string, enabled: boolean, actorId: string, requestId?: string, correlationId?: string) {
    const product = await this.requireService(id);
    const details = await this.prisma.socialServiceDetails.findUniqueOrThrow({ where: { product_id: id }, select: { compliance_review: true } });
    if (enabled && details.compliance_review !== 'approved') throw new BadRequestException('Service compliance review must be approved before resume');
    const result = await this.prisma.catalogProducts.update({ where: { id }, data: { status: enabled ? 'published' : 'draft', published_at: enabled ? new Date() : null, row_version: { increment: 1 } }, select: { id: true, status: true, published_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: enabled ? 'social.service.resume' : 'social.service.pause', entitySchema: 'social', entityType: 'service_details', entityId: product.id, outcome: 'success', requestId, correlationId });
    return result;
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
    const mapping = await this.prisma.integrationProviderMappings.findUnique({ where: { id: mappingId }, select: { id: true, internal_variant_id: true, verification_state: true, region_match: true, input_match: true } });
    if (!mapping) throw new NotFoundException('Provider mapping not found');
    await this.requireSocialVariant(mapping.internal_variant_id);
    if (active && !providerMappingMayActivate(mapping)) throw new BadRequestException('Provider mapping must be verified with compatible region and input before activation');
    const result = await this.prisma.integrationProviderMappings.update({ where: { id: mappingId }, data: { active, reviewed_by: active ? actorId : undefined, reviewed_at: active ? new Date() : undefined }, select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.provider_mapping.update', entitySchema: 'integration', entityType: 'provider_mappings', entityId: mappingId, outcome: 'success', requestId, correlationId });
    return result;
  }

  private async requireService(id: string) {
    uuid.parse(id);
    const product = await this.prisma.catalogProducts.findUnique({ where: { id }, select: { id: true, product_type: true } });
    if (!product || product.product_type !== 'social_service') throw new NotFoundException('Service not found');
    return product;
  }

  private async requirePublicVariant(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, status: 'active', relatedProductId: { product_type: 'social_service', status: 'published', published_at: { not: null }, relatedMarketId: { active: true }, fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } } }, select: { id: true } });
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
  const quantity = BigInt(quantityText);
  if (quantity < BigInt(minimum) || quantity > BigInt(maximum)) return `Quantity must be between ${minimum} and ${maximum}`;
  if (quantity % BigInt(step) !== 0n) return `Quantity must use step ${step}`;
  return undefined;
}

export function calculateSocialPrice(unitPriceMinor: bigint, quantity: bigint, priceBasisQuantity: bigint): bigint {
  if (unitPriceMinor < 0n || quantity < 0n || priceBasisQuantity < 1n) throw new RangeError('Price inputs are out of range');
  return (unitPriceMinor * quantity + priceBasisQuantity / 2n) / priceBasisQuantity;
}
