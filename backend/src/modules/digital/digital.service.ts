import { publicProductWhere as catalogPublicProductWhere } from '../catalog/catalog-public-policy.js';
import { projectProductImages, publicProductImageQuery } from '../../common/public-artwork.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService, isVariantStatusUpdate } from '../catalog/catalog.service.js';
import { DeliveryCodeCrypto, isDigitalStockImportEnabled } from './delivery-code-crypto.js';
import { canActivateDigitalMapping } from './digital-provider-contract.js';
import { isSafeAffiliateUrl, mobileNumberTypeError } from './digital-validation.js';
import { z } from 'zod';
import { lockProviderMappingSource } from '../integration/provider-mapping-source-lock.js';
import { finishMappingProduct, lockMappingProduct, mappingWriteConflict } from '../integration/mapping-product-lock.js';

const uuid = z.string().uuid();
export const digitalPriceCurrencyPattern = /^[A-Z]{3}$/u;
const digitalPricePreviewInput = z.strictObject({ currency_code: z.string().regex(digitalPriceCurrencyPattern) });
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), category: uuid.optional(), brand: uuid.optional(), country: z.string().regex(/^[A-Z]{2}$/).optional(), sort: z.enum(['newest', 'name']).default('newest') }).strict();
const productInput = z.object({ market_id: uuid, brand_id: uuid.optional(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), status: z.enum(['draft', 'published', 'archived']).default('draft') }).strict();
const variantInput = z.object({ sku: z.string().trim().min(1).max(120), name: z.string().trim().min(1).max(240), unit_id: uuid, quantity: z.string().regex(/^\d+(\.\d{1,8})?$/), fulfillment_mode: z.enum(['automatic', 'manual', 'redirect']), status: z.enum(['active', 'inactive', 'retired']).default('active'), sort_order: z.number().int().min(0).default(0) }).strict();
const membershipDetailsInput = z.object({ membership_brand_id: uuid, duration_days: z.number().int().min(1).max(36500), delivery_method: z.enum(['code', 'account', 'manual']) }).strict();
const mobileDetailsInput = z.object({ operator_brand_id: uuid, denomination_minor: z.string().regex(/^\d{1,18}$/), currency_code: z.string().regex(/^[A-Z]{3}$/) }).strict();
const prepaidDetailsInput = z.object({ denomination_minor: z.string().regex(/^\d{1,18}$/), currency_code: z.string().regex(/^[A-Z]{3}$/), redemption_terms: z.string().max(4000).optional(), validity_days: z.number().int().min(1).max(36500).optional() }).strict();
const inputFieldsSchema = z.array(z.object({ field_key: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/), label: z.string().trim().min(1).max(120), value_type: z.enum(['text', 'integer', 'decimal', 'boolean', 'select']), required: z.boolean().default(true), sensitive: z.boolean().default(false), validation: z.record(z.string(), z.unknown()).default({}), sort_order: z.number().int().min(0).default(0) }).strict()).min(1).max(50);
const priceInput = z.object({ currency_code: z.string().regex(/^[A-Z]{3}$/), retail_minor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), effective_from: z.string().datetime(), effective_until: z.string().datetime().optional() }).strict();
const mappingInput = z.object({ provider_variant_id: uuid, verification_state: z.enum(['pending', 'verified', 'rejected']).default('pending'), region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown'), input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown') }).strict();
const affiliateOfferInput = z.object({ program_id: uuid, market_id: uuid, brand_id: uuid.optional(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), destination_url: z.string().url().max(2048), commission_rate: z.string().regex(/^(0(\.\d{1,5})?|1(\.0{1,5})?)$/).optional(), valid_from: z.string().datetime(), valid_until: z.string().datetime().optional(), status: z.enum(['draft', 'active', 'inactive']).default('draft') }).strict();
const affiliateProgramInput = z.object({ code: z.string().trim().min(1).max(80), name: z.string().trim().min(1).max(160), network: z.string().trim().min(1).max(120), status: z.enum(['inactive', 'active', 'suspended']).default('inactive'), terms_url: z.string().url().max(2048).optional() }).strict();
const affiliateProgramVersion = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/u);
const guardedAffiliateProgram = z.object({
  status: z.enum(['inactive', 'active', 'suspended']),
  expected_status: z.enum(['inactive', 'active', 'suspended']),
  expected_version: affiliateProgramVersion,
}).strict().refine(input => input.status !== input.expected_status, 'Status must change');
const affiliateOfferListSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.enum(['draft', 'active', 'inactive']).optional() }).strict();

@Injectable()
export class DigitalService {
  private readonly importEnabled = isDigitalStockImportEnabled(process.env.DIGITAL_DELIVERY_IMPORT_ENABLED === 'true', Boolean(process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY));
  private readonly deliveryCrypto = process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY
    ? new DeliveryCodeCrypto(process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY, process.env.DIGITAL_DELIVERY_ENCRYPTION_KEY_VERSION ?? 'v1')
    : undefined;

  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly audit: AuditService) {}

  memberships(query: unknown) { return this.listProducts('membership', query); }
  mobileProducts(query: unknown) { return this.listProducts('mobile', query); }
  prepaidCards(query: unknown) { return this.listProducts('prepaid', query); }

  async membershipBrands() { return this.listBrands('membership'); }
  async mobileNetworks() { return this.listBrands('mobile'); }
  async prepaidBrands() { return this.listBrands('prepaid'); }

  async categories(type: DigitalType) {
    return this.prisma.masterCategories.findMany({ where: { active: true, fromCatalogProductCategoriesCategoryId: { some: { relatedProductId: { ...catalogPublicProductWhere, product_type: type } } } }, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }], select: { id: true, code: true, name: true, slug: true, parent_id: true } });
  }

  async detail(type: DigitalType, productId: string) {
    uuid.parse(productId);
    const product = await this.prisma.catalogProducts.findFirst({ where: this.publicWhere(type, productId), select: this.publicSelect(type) });
    if (!product) throw new NotFoundException('Digital product not found');
    return this.serializeProduct(product);
  }

  async availability(type: DigitalType, productId: string) {
    const product = await this.detail(type, productId);
    const variants = product.fromCatalogProductVariantsProductId;
    const priced = variants.filter((variant) => variant.fromCatalogPricesVariantId.length > 0);
    if (type === 'mobile') return { available: false, catalog_available: priced.length > 0, variant_count: variants.length, fulfillment_ready: false };
    const codes: string[] = [], general: string[] = [];
    let redirect = false;
    for (const variant of priced) {
      const method = (variant.fromDigitalMembershipDetailsVariantId as { delivery_method?: string } | null)?.delivery_method;
      if (type === 'prepaid' || method === 'code') codes.push(variant.id);
      else if (method === 'manual' || method === 'account') {
        if (variant.fulfillment_mode === 'redirect') redirect = true;
        else general.push(variant.id);
      }
    }
    const now = new Date();
    const hasStock = async (ids: string[], code: boolean) => ids.length > 0 && (await this.prisma.catalogInventoryItems.findMany({
      where: {
        variant_id: { in: ids }, state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: now } }],
        fromDigitalDeliveryCodesInventoryItemId: { is: code ? { allocated_order_item_id: null, redeemed_at: null } : null },
      },
      select: { variant_id: true }, take: 1,
    })).length > 0;
    const ready = redirect || await hasStock(codes, true) || await hasStock(general, false);
    return { available: ready, variant_count: variants.length, fulfillment_ready: ready };
  }

  async inputRequirements(type: DigitalType, variantId: string) {
    await this.requirePublicVariant(type, variantId);
    return this.catalog.inputRequirements(variantId);
  }

  async inputRequirementsForAny(variantId: string) { return this.inputRequirements(await this.digitalTypeForVariant(variantId), variantId); }
  async validateInputForAny(variantId: string, raw: unknown) { return this.validateInput(await this.digitalTypeForVariant(variantId), variantId, raw); }
  async pricePreviewForAny(variantId: string, raw: unknown) {
    const { currency_code } = digitalPricePreviewInput.parse(raw);
    return this.pricePreview(await this.digitalTypeForVariant(variantId), variantId, currency_code);
  }

  async validateInput(type: DigitalType, variantId: string, raw: unknown) {
    await this.requirePublicVariant(type, variantId);
    const values = z.record(z.string(), z.unknown()).parse(raw);
    if (type === 'mobile') {
      const error = mobileNumberTypeError(values.mobile_number);
      if (error) return { valid: false, errors: { mobile_number: error } };
    }
    return this.catalog.validateInput(variantId, values);
  }

  private async pricePreview(type: DigitalType, variantId: string, currency_code: string) {
    await this.requirePublicVariant(type, variantId);
    const now = new Date();
    const price = await this.prisma.catalogPrices.findFirst({ where: { variant_id: variantId, currency_code, effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] }, orderBy: { effective_from: 'desc' }, select: { currency_code: true, retail_minor: true } });
    if (!price) throw new NotFoundException('Current product price not found');
    return { currency_code: price.currency_code, retail_minor: price.retail_minor.toString() };
  }

  async createProduct(type: DigitalType, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = productInput.parse(raw);
    const product = await this.catalog.createProduct({ canonical_id: `digital:${type}:${input.slug}`, market_id: input.market_id, brand_id: input.brand_id, product_type: type, slug: input.slug, name: input.name, description: input.description, status: input.status }, actorId, requestId, correlationId);
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `digital.${type}.create`, entitySchema: 'catalog', entityType: 'products', entityId: product.id, outcome: 'success', requestId, correlationId });
    return product;
  }

  async createVariant(type: DigitalType, productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireProduct(type, productId);
    const combined = parseVariantBody(type, raw, false);
    const input = combined.variant;
    const detail = combined.details;
    if (type === 'mobile' && !hasConfiguredMobileNumber(combined.inputFields)) throw new BadRequestException('Mobile services require a string mobile_number field with a network-specific pattern');
    const variant = await this.catalog.createVariant(productId, input, actorId, requestId, correlationId);
    await this.catalog.initializeDraftScope(productId, type, variant.id, `digital.${type}.variant.create`, actorId, async tx => {
      if (type === 'membership') return tx.digitalMembershipDetails.create({ data: { variant_id: variant.id, ...(detail as z.infer<typeof membershipDetailsInput>) } });
      if (type === 'mobile') return tx.digitalMobileDetails.create({ data: { variant_id: variant.id, ...(detail as z.infer<typeof mobileDetailsInput>), denomination_minor: BigInt((detail as z.infer<typeof mobileDetailsInput>).denomination_minor) } });
      return tx.digitalPrepaidDetails.create({ data: { variant_id: variant.id, ...(detail as z.infer<typeof prepaidDetailsInput>), denomination_minor: BigInt((detail as z.infer<typeof prepaidDetailsInput>).denomination_minor) } });
    }, requestId, correlationId);
    if (combined.inputFields) await this.catalog.configureInput(variant.id, { fields: combined.inputFields }, actorId, requestId, correlationId);
    return variant;
  }

  async updateProduct(type: DigitalType, id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireProduct(type, id);
    const input = productInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const result = await this.catalog.updateProduct(id, { ...input, ...(input.slug ? { canonical_id: `digital:${type}:${input.slug}` } : {}) }, actorId, requestId, correlationId);
    return result;
  }

  async updateVariant(type: DigitalType, id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const variant = await this.requireVariant(type, id, false);
    if (isVariantStatusUpdate(raw)) return { ...await this.catalog.setVariantStatus(id, raw, actorId, requestId, correlationId), updated: true };
    const combined = parseVariantBody(type, raw, true);
    const input = combined.variant;
    const details = Object.keys(combined.details).length ? combined.details : undefined;
    if (!Object.keys(input).length && !details && !combined.inputFields) throw new BadRequestException('At least one field is required');
    if (type === 'mobile' && combined.inputFields && !hasConfiguredMobileNumber(combined.inputFields)) throw new BadRequestException('Mobile services require a string mobile_number field with a network-specific pattern');
    if (details && (Object.keys(input).length || combined.inputFields)) {
      throw new BadRequestException('Update digital details separately from variant fields and input requirements');
    }
    if (Object.keys(input).length) await this.catalog.setVariantStatus(id, input, actorId, requestId, correlationId);
    if (details && type === 'membership') {
      const membership = details as Partial<z.infer<typeof membershipDetailsInput>>;
      await this.prisma.$transaction(async tx => {
        const [product] = await tx.$queryRaw<{ id: string; status: string }[]>`
          SELECT p.id, p.status FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
          WHERE v.id = ${id}::uuid FOR UPDATE OF p, v
        `;
        if (!product) throw new NotFoundException('Digital product variant not found');
        const current = await tx.digitalMembershipDetails.findUnique({ where: { variant_id: id }, select: { delivery_method: true } });
        if (!current) throw new NotFoundException('Membership details not found');
        if (membership.delivery_method && membership.delivery_method !== current.delivery_method &&
          await tx.catalogInventoryItems.count({ where: { variant_id: id } })) {
          throw new ConflictException('Delivery method cannot change while inventory exists');
        }
        await tx.digitalMembershipDetails.update({ where: { variant_id: id }, data: membership });
        await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
        if (product.status === 'published') await this.catalog.assertPublicationEligible(tx, product.id);
        await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.membership.details.update', entitySchema: 'digital', entityType: 'membership_details', entityId: id, outcome: 'success', requestId, correlationId }, tx);
      }, { isolationLevel: 'Serializable' });
      return { id: variant.id, updated: true };
    }
    if (details && (type === 'mobile' || type === 'prepaid')) {
      await this.prisma.$transaction(async tx => {
        const [product] = await tx.$queryRaw<{ id: string; status: string }[]>`
          SELECT p.id, p.status FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
          WHERE v.id = ${id}::uuid FOR UPDATE OF p, v
        `;
        if (!product) throw new NotFoundException('Digital product variant not found');
        if (type === 'mobile') {
          const mobile = details as Partial<z.infer<typeof mobileDetailsInput>>;
          await tx.digitalMobileDetails.update({ where: { variant_id: id }, data: { ...(mobile.operator_brand_id ? { relatedOperatorBrandId: { connect: { id: mobile.operator_brand_id } } } : {}), ...(mobile.currency_code ? { relatedCurrencyCode: { connect: { code: mobile.currency_code } } } : {}), ...(mobile.denomination_minor ? { denomination_minor: BigInt(mobile.denomination_minor) } : {}) } });
        } else {
          const prepaid = details as Partial<z.infer<typeof prepaidDetailsInput>>;
          await tx.digitalPrepaidDetails.update({ where: { variant_id: id }, data: { ...(prepaid.currency_code ? { relatedCurrencyCode: { connect: { code: prepaid.currency_code } } } : {}), ...(prepaid.denomination_minor ? { denomination_minor: BigInt(prepaid.denomination_minor) } : {}), ...(prepaid.redemption_terms !== undefined ? { redemption_terms: prepaid.redemption_terms } : {}), ...(prepaid.validity_days !== undefined ? { validity_days: prepaid.validity_days } : {}) } });
        }
        await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
        if (product.status === 'published') await this.catalog.assertPublicationEligible(tx, product.id);
        await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `digital.${type}.details.update`, entitySchema: 'digital', entityType: `${type}_details`, entityId: id, outcome: 'success', requestId, correlationId }, tx);
      }, { isolationLevel: 'Serializable' });
      return { id: variant.id, updated: true };
    }
    if (combined.inputFields) await this.catalog.configureInput(id, { fields: combined.inputFields }, actorId, requestId, correlationId);
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: `digital.${type}.variant.update`, entitySchema: 'digital', entityType: `${type}_details`, entityId: id, outcome: 'success', requestId, correlationId });
    return { id: variant.id, updated: true };
  }

  async setPrice(type: DigitalType, variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireVariant(type, variantId, false);
    return this.catalog.setPrice(variantId, priceInput.parse(raw), actorId, requestId, correlationId);
  }

  async setProductStatus(type: DigitalType, productId: string, status: 'draft' | 'published' | 'archived', actorId: string, requestId?: string, correlationId?: string) {
    await this.requireProduct(type, productId);
    return this.catalog.updateProduct(productId, { status }, actorId, requestId, correlationId);
  }

  async listAdmin(type: DigitalType, raw: unknown) {
    const query = pageSchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: type, ...(type === 'membership' ? { NOT: { canonical_id: { startsWith: 'affiliate:membership:' } } } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { slug: { contains: query.q, mode: 'insensitive' } }] } : {}), ...(query.brand ? { brand_id: query.brand } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.catalogProducts.count({ where }), this.prisma.catalogProducts.findMany({ where, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, slug: true, name: true, status: true, created_at: true, published_at: true, brand_id: true } })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async adminDetail(type: DigitalType, productId: string) {
    await this.requireProduct(type, productId);
    return this.prisma.catalogProducts.findUniqueOrThrow({ where: { id: productId }, select: { id: true, market_id: true, brand_id: true, slug: true, name: true, description: true, status: true, published_at: true, fromCatalogProductVariantsProductId: { orderBy: { sort_order: 'asc' }, include: { fromDigitalMembershipDetailsVariantId: true, fromDigitalMobileDetailsVariantId: true, fromDigitalPrepaidDetailsVariantId: true } }, fromCatalogProductCategoriesProductId: true, fromCatalogProductImagesProductId: true } });
  }

  async linkCategory(type: DigitalType, productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireProduct(type, productId);
    return this.catalog.linkProduct(productId, 'category', raw, actorId, requestId, correlationId);
  }

  async unlinkCategory(type: DigitalType, productId: string, categoryId: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireProduct(type, productId);
    return this.catalog.unlinkProduct(productId, 'category', categoryId, actorId, requestId, correlationId);
  }

  async stockSummary(variantId: string) {
    await this.requireDigitalCodeVariant(variantId);
    const [available, reserved, consumed, voided, importReady] = await Promise.all([
      this.prisma.digitalDeliveryCodes.count({ where: { allocated_order_item_id: null, redeemed_at: null, relatedInventoryItemId: { variant_id: variantId, state: 'available', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }] } } }),
      this.prisma.digitalDeliveryCodes.count({ where: { relatedInventoryItemId: { variant_id: variantId, state: 'reserved' } } }),
      this.prisma.digitalDeliveryCodes.count({ where: { relatedInventoryItemId: { variant_id: variantId, state: 'consumed' } } }),
      this.prisma.digitalDeliveryCodes.count({ where: { relatedInventoryItemId: { variant_id: variantId, state: 'void' } } }),
      Promise.resolve(this.importEnabled && Boolean(this.deliveryCrypto)),
    ]);
    return { available, reserved, consumed, voided, import_enabled: importReady };
  }

  async stockList(variantId: string, raw: unknown) {
    await this.requireDigitalCodeVariant(variantId);
    const query = pageSchema.pick({ page: true, pageSize: true }).parse(raw);
    const where = { relatedInventoryItemId: { variant_id: variantId } };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.digitalDeliveryCodes.count({ where }),
      this.prisma.digitalDeliveryCodes.findMany({ where, orderBy: { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, key_version: true, created_at: true, allocated_at: true, redeemed_at: true, relatedInventoryItemId: { select: { id: true, state: true, expires_at: true } } } }),
    ]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async inventoryMovements(variantId: string, page = 1, pageSize = 25) {
    await this.requireDigitalCodeVariant(variantId);
    return this.catalog.movements(variantId, page, pageSize);
  }

  async importStock(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireDigitalCodeVariant(variantId);
    const { codes, expires_at } = z.object({ codes: z.array(z.string().min(1).max(512).refine((code) => code === code.trim() && ![...code].some((character) => { const point = character.codePointAt(0)!; return point <= 0x1f || point === 0x7f; }))).min(1).max(100), expires_at: z.string().datetime().optional() }).strict().parse(raw);
    if (!this.importEnabled || !this.deliveryCrypto) throw new ServiceUnavailableException('Encrypted stock import is disabled until a separate backed-up digital delivery key is configured');
    const expiresAt = expires_at ? new Date(expires_at) : undefined;
    const encrypted = codes.map((code) => this.deliveryCrypto!.encrypt(code));
    let imported = 0;
    let duplicateCount = 0;
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended('socialone:digital-delivery-import', 0))`);
      const [product] = await tx.$queryRaw<{ id: string }[]>`
        SELECT p.id FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
        WHERE v.id = ${variantId}::uuid FOR UPDATE OF p, v
      `;
      if (!product) throw new NotFoundException('Digital product variant not found');
      await this.requireDigitalCodeVariant(variantId, tx);
      const refs = encrypted.map((item) => item.fingerprintRef);
      const existing = new Set((await tx.catalogInventoryItems.findMany({ where: { external_ref: { in: refs } }, select: { external_ref: true } })).map((item) => item.external_ref));
      const seen = new Set<string>();
      for (let index = 0; index < encrypted.length; index += 1) {
        const item = encrypted[index]!;
        if (existing.has(item.fingerprintRef) || seen.has(item.fingerprintRef)) { duplicateCount += 1; continue; }
        seen.add(item.fingerprintRef);
        const inventory = await tx.catalogInventoryItems.create({ data: { variant_id: variantId, external_ref: item.fingerprintRef, state: 'available', expires_at: expiresAt } });
        await tx.digitalDeliveryCodes.create({ data: { inventory_item_id: inventory.id, ciphertext: new Uint8Array(item.ciphertext), key_version: item.keyVersion } });
        await tx.catalogInventoryMovements.create({ data: { inventory_item_id: inventory.id, movement_type: 'release', to_state: 'available', actor_user_id: actorId, reason: 'Encrypted prepaid stock import' } });
        imported += 1;
      }
      if (imported) await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.prepaid.stock.import', entitySchema: 'digital', entityType: 'delivery_codes', entityId: variantId, outcome: 'success', reason: `Encrypted stock import: ${imported} new, ${duplicateCount} duplicate`, requestId, correlationId }, tx);
    }, { maxWait: 5000, timeout: 20000 });
    return { imported, duplicate_count: duplicateCount };
  }

  async updateStockState(inventoryItemId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(inventoryItemId);
    const input = z.object({ state: z.enum(['available', 'void']), expires_at: z.string().datetime().nullable().optional(), reason: z.string().trim().min(3).max(300) }).strict().parse(raw);
    const item = await this.prisma.catalogInventoryItems.findFirst({ where: { id: inventoryItemId, fromDigitalDeliveryCodesInventoryItemId: { isNot: null } }, select: { id: true, state: true, variant_id: true, fromDigitalDeliveryCodesInventoryItemId: { select: { allocated_at: true, redeemed_at: true } } } });
    if (!item) throw new NotFoundException('Prepaid stock item not found');
    await this.requireDigitalCodeVariant(item.variant_id);
    if (input.state === 'available' && (item.state !== 'void' || !item.fromDigitalDeliveryCodesInventoryItemId || item.fromDigitalDeliveryCodesInventoryItemId.allocated_at || item.fromDigitalDeliveryCodesInventoryItemId.redeemed_at)) throw new BadRequestException('Only unallocated void stock can be restored');
    if (input.state === 'void' && item.state !== 'available') throw new BadRequestException('Only available stock can be voided');
    const result = await this.prisma.$transaction(async (tx) => {
      const [product] = await tx.$queryRaw<{ id: string }[]>`
        SELECT p.id FROM catalog.products p JOIN catalog.product_variants v ON v.product_id = p.id
        WHERE v.id = ${item.variant_id}::uuid FOR UPDATE OF p, v
      `;
      if (!product) throw new NotFoundException('Digital product variant not found');
      await this.requireDigitalCodeVariant(item.variant_id, tx);
      const updated = await tx.catalogInventoryItems.updateMany({
        where: { id: inventoryItemId, state: item.state, fromDigitalDeliveryCodesInventoryItemId: { is: { allocated_order_item_id: null, redeemed_at: null } } },
        data: { state: input.state, ...(input.expires_at !== undefined ? { expires_at: input.expires_at ? new Date(input.expires_at) : null } : {}) },
      });
      if (!updated.count) throw new ConflictException('Digital inventory changed before the stock update');
      await tx.catalogInventoryMovements.create({ data: { inventory_item_id: inventoryItemId, movement_type: input.state === 'void' ? 'void' : 'release', from_state: item.state, to_state: input.state, actor_user_id: actorId, reason: 'Admin stock state update' } });
      await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.prepaid.stock.update', entitySchema: 'digital', entityType: 'delivery_codes', entityId: inventoryItemId, outcome: 'success', reason: 'Admin stock state update', requestId, correlationId }, tx);
      return tx.catalogInventoryItems.findUniqueOrThrow({ where: { id: inventoryItemId }, select: { id: true, state: true, expires_at: true } });
    });
    return result;
  }

  async affiliateOffers(raw: unknown) {
    const query = pageSchema.parse(raw);
    const now = new Date();
    const where: Prisma.MarketplaceAffiliateOffersWhereInput = { status: 'active', valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }], relatedProgramId: { status: 'active' }, relatedProductId: { product_type: 'membership', relatedMarketId: { active: true }, ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}) } };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.marketplaceAffiliateOffers.count({ where }),
      this.prisma.marketplaceAffiliateOffers.findMany({ where, orderBy: query.sort === 'name' ? { relatedProductId: { name: 'asc' } } : { valid_from: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, destination_url: true, valid_from: true, valid_until: true, relatedProgramId: { select: { code: true, name: true } }, relatedProductId: { select: { id: true, slug: true, name: true, description: true, brand_id: true } } } }),
    ]);
    return { data: data.map((offer) => ({ ...offer, destination_url: isSafeAffiliateUrl(offer.destination_url) ? offer.destination_url : null })), page: query.page, pageSize: query.pageSize, total };
  }

  async createAffiliateOffer(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = affiliateOfferInput.parse(raw);
    validateAffiliateUrl(input.destination_url);
    if (input.valid_until && new Date(input.valid_until) <= new Date(input.valid_from)) throw new BadRequestException('Offer end must follow its start');
    const program = await this.prisma.marketplaceAffiliatePrograms.findUnique({ where: { id: input.program_id }, select: { id: true, status: true } });
    if (!program || program.status !== 'active') throw new BadRequestException('Affiliate program must be active');
    const product = await this.catalog.createProduct({ canonical_id: `affiliate:membership:${input.slug}`, market_id: input.market_id, brand_id: input.brand_id, product_type: 'membership', slug: input.slug, name: input.name, description: input.description, status: 'draft' }, actorId, requestId, correlationId);
    const result = await this.prisma.marketplaceAffiliateOffers.create({ data: { program_id: input.program_id, product_id: product.id, destination_url: input.destination_url, commission_rate: input.commission_rate ? new Prisma.Decimal(input.commission_rate) : undefined, valid_from: new Date(input.valid_from), valid_until: input.valid_until ? new Date(input.valid_until) : undefined, status: input.status }, select: { id: true, program_id: true, product_id: true, status: true, valid_from: true, valid_until: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.affiliate_offer.create', entitySchema: 'marketplace', entityType: 'affiliate_offers', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async createAffiliateProgram(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = affiliateProgramInput.parse(raw);
    if (input.terms_url) validateAffiliateUrl(input.terms_url);
    const result = await this.prisma.marketplaceAffiliatePrograms.create({ data: input, select: { id: true, code: true, name: true, network: true, status: true, terms_url: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.affiliate_program.create', entitySchema: 'marketplace', entityType: 'affiliate_programs', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async affiliatePrograms() {
    return this.prisma.$queryRaw<{
      id: string; code: string; name: string; network: string; status: string; terms_url: string | null; version: string;
    }[]>`
      SELECT id, code, name, network, status, terms_url,
        to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS version
      FROM marketplace.affiliate_programs ORDER BY name ASC, id ASC
    `;
  }

  async adminAffiliateOffers(raw: unknown) {
    const query = affiliateOfferListSchema.parse(raw);
    const where: Prisma.MarketplaceAffiliateOffersWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q ? { OR: [
        { relatedProgramId: { name: { contains: query.q, mode: 'insensitive' } } },
        { relatedProductId: { name: { contains: query.q, mode: 'insensitive' } } },
        { relatedProductId: { slug: { contains: query.q, mode: 'insensitive' } } },
      ] } : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [offers, total] = await Promise.all([
      this.prisma.marketplaceAffiliateOffers.findMany({ where, skip, take: query.pageSize, orderBy: { created_at: 'desc' }, select: { id: true, status: true, destination_url: true, commission_rate: true, valid_from: true, valid_until: true, created_at: true, relatedProgramId: { select: { code: true, name: true } }, relatedProductId: { select: { id: true, slug: true, name: true } } } }),
      this.prisma.marketplaceAffiliateOffers.count({ where }),
    ]);
    return { data: offers.map((offer) => ({ id: offer.id, status: offer.status, destination_url: isSafeAffiliateUrl(offer.destination_url) ? offer.destination_url : null, commission_rate: offer.commission_rate?.toString() ?? null, valid_from: offer.valid_from, valid_until: offer.valid_until, created_at: offer.created_at, program_code: offer.relatedProgramId.code, program_name: offer.relatedProgramId.name, product_id: offer.relatedProductId.id, product_slug: offer.relatedProductId.slug, product_name: offer.relatedProductId.name })), total, page: query.page, pageSize: query.pageSize };
  }

  async updateAffiliateProgram(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const guarded = raw && typeof raw === 'object' && ('status' in raw || 'expected_status' in raw || 'expected_version' in raw)
      ? guardedAffiliateProgram.parse(raw) : undefined;
    const input = guarded ? { status: guarded.status } : affiliateProgramInput.omit({ status: true }).partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    if ('terms_url' in input && input.terms_url) validateAffiliateUrl(input.terms_url);
    return this.prisma.$transaction(async tx => {
      const [current] = await tx.$queryRaw<{ status: string; version: string }[]>`
        SELECT status, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS version
        FROM marketplace.affiliate_programs WHERE id = ${id}::uuid FOR UPDATE
      `;
      if (!current) throw new NotFoundException('Affiliate program not found');
      if (guarded && (current.status !== guarded.expected_status || current.version !== guarded.expected_version)) {
        throw new ConflictException('Affiliate program changed; reload before saving');
      }
      const result = await tx.marketplaceAffiliatePrograms.update({
        where: { id }, data: input, select: { id: true, code: true, name: true, network: true, status: true, terms_url: true },
      });
      await tx.$executeRaw`
        UPDATE marketplace.affiliate_programs
        SET updated_at = GREATEST(clock_timestamp(), ${current.version}::timestamptz + interval '1 microsecond')
        WHERE id = ${id}::uuid
      `;
      const [stamp] = await tx.$queryRaw<{ version: string }[]>`
        SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS version
        FROM marketplace.affiliate_programs WHERE id = ${id}::uuid
      `;
      if (!stamp) throw new Error('Affiliate program version unavailable');
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.affiliate_program.update', entitySchema: 'marketplace', entityType: 'affiliate_programs', entityId: id, outcome: 'success', requestId, correlationId,
        ...(guarded ? { changes: [{ fieldName: 'status', before: current.status, after: guarded.status, redactionClass: 'public' }] } : {}),
      }, tx);
      return { ...result, version: stamp.version };
    });
  }

  async updateAffiliateOffer(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = affiliateOfferInput.partial().strict().omit({ program_id: true, market_id: true, brand_id: true, slug: true, name: true, description: true, status: true }).parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    if (input.destination_url) validateAffiliateUrl(input.destination_url);
    const current = await this.prisma.marketplaceAffiliateOffers.findUnique({ where: { id }, select: { valid_from: true, valid_until: true } });
    if (!current) throw new NotFoundException('Affiliate offer not found');
    const from = input.valid_from ? new Date(input.valid_from) : current.valid_from;
    const until = input.valid_until !== undefined ? input.valid_until ? new Date(input.valid_until) : null : current.valid_until;
    if (until && until <= from) throw new BadRequestException('Offer end must follow its start');
    const result = await this.prisma.marketplaceAffiliateOffers.update({ where: { id }, data: { ...input, ...(input.valid_from ? { valid_from: new Date(input.valid_from) } : {}), ...(input.valid_until !== undefined ? { valid_until: input.valid_until ? new Date(input.valid_until) : null } : {}), ...(input.commission_rate !== undefined ? { commission_rate: input.commission_rate ? new Prisma.Decimal(input.commission_rate) : null } : {}) }, select: { id: true, status: true, destination_url: true, valid_from: true, valid_until: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.affiliate_offer.update', entitySchema: 'marketplace', entityType: 'affiliate_offers', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async setAffiliateOfferStatus(id: string, status: 'draft' | 'active' | 'inactive', actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const offer = await this.prisma.marketplaceAffiliateOffers.findUnique({ where: { id }, select: { id: true, relatedProgramId: { select: { status: true } } } });
    if (!offer) throw new NotFoundException('Affiliate offer not found');
    if (status === 'active' && offer.relatedProgramId.status !== 'active') throw new BadRequestException('Affiliate program must be active');
    const result = await this.prisma.marketplaceAffiliateOffers.update({ where: { id }, data: { status }, select: { id: true, status: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.affiliate_offer.status', entitySchema: 'marketplace', entityType: 'affiliate_offers', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async createProviderMapping(variantId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireAnyDigitalVariant(variantId);
    const input = mappingInput.parse(raw);
    const active = canActivateDigitalMapping(input);
    const type = await this.digitalTypeForVariant(variantId);
    return this.prisma.$transaction(async tx => {
      await lockProviderMappingSource(tx, input.provider_variant_id);
      const product = await lockMappingProduct(tx, variantId, type);
      const result = await tx.integrationProviderMappings.create({ data: { internal_variant_id: variantId, provider_variant_id: input.provider_variant_id, verification_state: input.verification_state, region_match: input.region_match, input_match: input.input_match, active, reviewed_by: input.verification_state === 'verified' ? actorId : undefined, reviewed_at: input.verification_state === 'verified' ? new Date() : undefined }, select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } });
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.provider_mapping.create', entitySchema: 'integration', entityType: 'provider_mappings', entityId: result.id, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
  }

  async providerReadiness(variantId: string) {
    await this.requireAnyDigitalVariant(variantId);
    const rows = await this.prisma.integrationProviderMappings.findMany({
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
                    environment: true, status: true, read_enabled: true, live_order_enabled: true,
                    relatedProviderId: { select: { code: true, status: true } },
                    fromIntegrationProviderCapabilitiesProviderAccountId: { select: { operation: true, support_state: true, verified_at: true } },
                  },
                },
              },
            },
            fromIntegrationProviderPricesProviderVariantId: { orderBy: { observed_at: 'desc' }, take: 1, select: { cost_numeric: true, currency_code: true, pricing_basis: true, fresh_until: true } },
          },
        },
      },
    });
    return rows.map((row) => ({ ...row, relatedProviderVariantId: { ...row.relatedProviderVariantId, fromIntegrationProviderPricesProviderVariantId: row.relatedProviderVariantId.fromIntegrationProviderPricesProviderVariantId.map((price) => ({ ...price, cost_numeric: price.cost_numeric.toString() })) } }));
  }

  async updateProviderMapping(mappingId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(mappingId);
    const { active } = z.object({ active: z.boolean() }).strict().parse(raw);
    const mapping = await this.prisma.integrationProviderMappings.findUnique({ where: { id: mappingId }, select: { id: true, internal_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } });
    if (!mapping) throw new NotFoundException('Provider mapping not found');
    await this.requireAnyDigitalVariant(mapping.internal_variant_id);
    if (active && !canActivateDigitalMapping(mapping)) throw new BadRequestException('Provider mapping requires verified region and input compatibility');
    const type = await this.digitalTypeForVariant(mapping.internal_variant_id);
    return this.prisma.$transaction(async tx => {
      const product = await lockMappingProduct(tx, mapping.internal_variant_id, type);
      const result = await tx.integrationProviderMappings.update({ where: { id: mappingId, internal_variant_id: mapping.internal_variant_id,
        verification_state: mapping.verification_state, region_match: mapping.region_match, input_match: mapping.input_match, active: mapping.active },
      data: { active, reviewed_by: active ? actorId : undefined, reviewed_at: active ? new Date() : undefined },
      select: { id: true, internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true } }).catch(mappingWriteConflict);
      await finishMappingProduct(tx, this.catalog, product);
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'digital.provider_mapping.update', entitySchema: 'integration', entityType: 'provider_mappings', entityId: mappingId, outcome: 'success', requestId, correlationId }, tx);
      return result;
    });
  }

  private publicSelect(type: DigitalType, now = new Date()) {
    const variantWhere: Prisma.CatalogProductVariantsWhereInput = {
      status: 'active',
      ...(type === 'membership' ? { fromDigitalMembershipDetailsVariantId: { isNot: null } } : {}),
    };
    return {
    id: true, slug: true, name: true, description: true, market_id: true, brand_id: true,
    relatedMarketId: { select: { country_code: true } },
    fromCatalogProductCategoriesProductId: { select: { category_id: true } },
    fromCatalogProductImagesProductId: publicProductImageQuery,
    fromCatalogProductVariantsProductId: { where: variantWhere, orderBy: { sort_order: 'asc' as const }, select: {
      id: true, sku: true, name: true, quantity: true, unit_id: true, fulfillment_mode: true,
      fromDigitalMembershipDetailsVariantId: { select: { membership_brand_id: true, duration_days: true, delivery_method: true, relatedMembershipBrandId: { select: { id: true, code: true, name: true, logo_asset_id: true } } } },
      fromDigitalMobileDetailsVariantId: { select: { operator_brand_id: true, denomination_minor: true, currency_code: true, relatedOperatorBrandId: { select: { id: true, code: true, name: true, logo_asset_id: true } } } },
      fromDigitalPrepaidDetailsVariantId: { select: { denomination_minor: true, currency_code: true, redemption_terms: true, validity_days: true } },
      fromCatalogPricesVariantId: { where: { effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] }, orderBy: { effective_from: 'desc' as const }, take: 10, select: { currency_code: true, retail_minor: true } },
    } },
    } satisfies Prisma.CatalogProductsSelect;
  }

  private publicWhere(type: DigitalType, productId?: string): Prisma.CatalogProductsWhereInput {
    return { ...(productId ? { id: productId } : {}), ...catalogPublicProductWhere, product_type: type, fromCatalogProductVariantsProductId: { some: { status: 'active', ...(type === 'membership' ? { fromDigitalMembershipDetailsVariantId: { isNot: null } } : type === 'mobile' ? { fromDigitalMobileDetailsVariantId: { isNot: null } } : { fromDigitalPrepaidDetailsVariantId: { isNot: null } }) } } };
  }

  private async listProducts(type: DigitalType, raw: unknown) {
    const query = pageSchema.parse(raw);
    const brandFilter: Prisma.CatalogProductsWhereInput = query.brand && type === 'membership'
      ? { fromCatalogProductVariantsProductId: { some: { status: 'active', fromDigitalMembershipDetailsVariantId: { is: { membership_brand_id: query.brand } } } } }
      : query.brand && type === 'mobile'
        ? { fromCatalogProductVariantsProductId: { some: { status: 'active', fromDigitalMobileDetailsVariantId: { is: { operator_brand_id: query.brand } } } } }
        : query.brand ? { brand_id: query.brand } : {};
    const where: Prisma.CatalogProductsWhereInput = { ...this.publicWhere(type), ...brandFilter, ...(query.country ? { relatedMarketId: { active: true, country_code: query.country } } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}), ...(query.category ? { fromCatalogProductCategoriesProductId: { some: { category_id: query.category } } } : {}) };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.catalogProducts.count({ where }),
      this.prisma.catalogProducts.findMany({ where, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: this.publicSelect(type) }),
    ]);
    return { data: rows.map((row) => this.serializeProduct(row)), page: query.page, pageSize: query.pageSize, total };
  }

  private serializeProduct<T extends { fromCatalogProductImagesProductId: Array<{ relatedAssetId: { id: string; mime_type: string; storage_key: string; sha256: Uint8Array } }>; fromCatalogProductVariantsProductId: Array<Record<string, unknown>> }>(product: T) {
    return { ...product, fromCatalogProductImagesProductId: projectProductImages(product.fromCatalogProductImagesProductId), fromCatalogProductVariantsProductId: product.fromCatalogProductVariantsProductId.map((variant) => ({
      ...variant,
      quantity: variant.quantity?.toString(),
      fromDigitalMobileDetailsVariantId: variant.fromDigitalMobileDetailsVariantId ? { ...(variant.fromDigitalMobileDetailsVariantId as object), denomination_minor: (variant.fromDigitalMobileDetailsVariantId as { denomination_minor: bigint }).denomination_minor.toString() } : null,
      fromDigitalPrepaidDetailsVariantId: variant.fromDigitalPrepaidDetailsVariantId ? { ...(variant.fromDigitalPrepaidDetailsVariantId as object), denomination_minor: (variant.fromDigitalPrepaidDetailsVariantId as { denomination_minor: bigint }).denomination_minor.toString() } : null,
      fromCatalogPricesVariantId: ((variant.fromCatalogPricesVariantId as Array<{ retail_minor: bigint; [key: string]: unknown }> | undefined) ?? []).map((price) => ({ ...price, retail_minor: price.retail_minor.toString() })),
    })) };
  }

  private async listBrands(type: 'membership' | 'mobile' | 'prepaid') {
    const publicProduct = { ...catalogPublicProductWhere } satisfies Prisma.CatalogProductsWhereInput;
    const where: Prisma.MasterBrandsWhereInput = type === 'membership'
      ? { status: 'active', fromDigitalMembershipDetailsMembershipBrandId: { some: { relatedVariantId: { status: 'active', relatedProductId: { product_type: type, ...publicProduct } } } } }
      : type === 'mobile'
        ? { status: 'active', fromDigitalMobileDetailsOperatorBrandId: { some: { relatedVariantId: { status: 'active', relatedProductId: { product_type: type, ...publicProduct } } } } }
        : { status: 'active', fromCatalogProductsBrandId: { some: { product_type: type, ...publicProduct } } };
    return this.prisma.masterBrands.findMany({ where, orderBy: { name: 'asc' }, select: { id: true, code: true, name: true, logo_asset_id: true } });
  }

  private async requireProduct(type: DigitalType, productId: string) {
    uuid.parse(productId);
    const product = await this.prisma.catalogProducts.findUnique({ where: { id: productId }, select: { id: true, product_type: true, canonical_id: true } });
    if (!product || product.product_type !== type) throw new NotFoundException('Digital product not found');
    if (type === 'membership' && product.canonical_id.startsWith('affiliate:membership:')) throw new NotFoundException('Affiliate offers are managed separately from direct memberships');
    return product;
  }

  private async requireVariant(type: DigitalType, variantId: string, publicOnly: boolean) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, ...(publicOnly ? { status: 'active' } : {}), ...(type === 'membership' ? { fromDigitalMembershipDetailsVariantId: { isNot: null } } : type === 'mobile' ? { fromDigitalMobileDetailsVariantId: { isNot: null } } : { fromDigitalPrepaidDetailsVariantId: { isNot: null } }), relatedProductId: publicOnly ? { ...catalogPublicProductWhere, product_type: type } : { product_type: type } }, select: { id: true, product_id: true } });
    if (!variant) throw new NotFoundException('Digital product variant not found');
    return variant;
  }

  private async requirePublicVariant(type: DigitalType, variantId: string) { return this.requireVariant(type, variantId, true); }
  private async requireAnyDigitalVariant(variantId: string) {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findFirst({ where: { id: variantId, OR: [{ fromDigitalMembershipDetailsVariantId: { isNot: null } }, { fromDigitalMobileDetailsVariantId: { isNot: null } }, { fromDigitalPrepaidDetailsVariantId: { isNot: null } }] }, select: { id: true } });
    if (!variant) throw new NotFoundException('Digital product variant not found');
  }

  private async requireDigitalCodeVariant(variantId: string, db: Prisma.TransactionClient | PrismaService = this.prisma) {
    const variant = await db.catalogProductVariants.findUnique({ where: { id: variantId }, select: { fromDigitalPrepaidDetailsVariantId: { select: { variant_id: true } }, fromDigitalMembershipDetailsVariantId: { select: { delivery_method: true } } } });
    if (!variant || (!variant.fromDigitalPrepaidDetailsVariantId && variant.fromDigitalMembershipDetailsVariantId?.delivery_method !== 'code')) throw new NotFoundException('Code-based digital variant not found');
  }

  private async digitalTypeForVariant(variantId: string): Promise<DigitalType> {
    uuid.parse(variantId);
    const variant = await this.prisma.catalogProductVariants.findUnique({ where: { id: variantId }, select: { fromDigitalMembershipDetailsVariantId: { select: { variant_id: true } }, fromDigitalMobileDetailsVariantId: { select: { variant_id: true } }, fromDigitalPrepaidDetailsVariantId: { select: { variant_id: true } } } });
    if (!variant) throw new NotFoundException('Digital product variant not found');
    if (variant.fromDigitalMembershipDetailsVariantId) return 'membership';
    if (variant.fromDigitalMobileDetailsVariantId) return 'mobile';
    if (variant.fromDigitalPrepaidDetailsVariantId) return 'prepaid';
    throw new NotFoundException('Digital product variant not found');
  }
}

export type DigitalType = 'membership' | 'mobile' | 'prepaid';

function parseVariantBody(type: DigitalType, raw: unknown, partial: boolean) {
  const body = z.record(z.string(), z.unknown()).parse(raw);
  const detailKeys = type === 'membership' ? ['membership_brand_id', 'duration_days', 'delivery_method'] : type === 'mobile' ? ['operator_brand_id', 'denomination_minor', 'currency_code'] : ['denomination_minor', 'currency_code', 'redemption_terms', 'validity_days'];
  const allowed = new Set([...Object.keys(variantInput.shape), ...detailKeys, 'input_fields']);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw new BadRequestException('Digital variant contains unsupported fields');
  const variantSource = pick(body, Object.keys(variantInput.shape));
  const detailSource = pick(body, detailKeys);
  const variant = partial ? variantInput.partial().strict().parse(variantSource) : variantInput.parse(variantSource);
  const details = type === 'membership'
    ? partial ? membershipDetailsInput.partial().strict().parse(detailSource) : membershipDetailsInput.parse(detailSource)
    : type === 'mobile'
      ? partial ? mobileDetailsInput.partial().strict().parse(detailSource) : mobileDetailsInput.parse(detailSource)
      : partial ? prepaidDetailsInput.partial().strict().parse(detailSource) : prepaidDetailsInput.parse(detailSource);
  const inputFields = body.input_fields === undefined ? undefined : inputFieldsSchema.parse(body.input_fields);
  if (!partial && !inputFields && type === 'mobile') throw new BadRequestException('Mobile services require a string mobile_number input field');
  return { variant, details, inputFields };
}

function pick(source: Record<string, unknown>, keys: string[]) { return Object.fromEntries(keys.filter((key) => Object.hasOwn(source, key)).map((key) => [key, source[key]])); }

function hasConfiguredMobileNumber(fields: z.infer<typeof inputFieldsSchema> | undefined) {
  const field = fields?.find((item) => item.field_key === 'mobile_number');
  return Boolean(field && field.value_type === 'text' && field.required && typeof field.validation.pattern === 'string' && field.validation.pattern.trim().length > 0);
}

function validateAffiliateUrl(value: string) {
  if (!isSafeAffiliateUrl(value)) throw new BadRequestException('Affiliate destination must be an HTTPS URL without embedded credentials');
}
