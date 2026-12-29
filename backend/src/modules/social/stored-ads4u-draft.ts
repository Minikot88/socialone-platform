import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { ads4uDraftSourceFingerprint, normalizeAds4uService } from '../integration/provider-category-normalization.js';

export const storedAds4uDraftInput = z.object({
  provider_product_id: z.string().uuid(),
  source_fingerprint: z.string().regex(/^[a-f0-9]{64}$/u),
  market_id: z.string().uuid(),
  platform_brand_id: z.string().uuid(),
  unit_id: z.string().uuid(),
  service_kind: z.string().trim().min(1).max(80),
  quantity_step: z.number().int().min(1).max(1_000_000_000),
  price_basis_quantity: z.number().int().min(1).max(1_000_000_000),
}).strict();

export const storedAds4uOptionsQuery = z.object({
  brand_page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  unit_page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  q: z.string().trim().max(120).default(''),
}).strict();

export const storedAds4uBatchInput = z.object({
  items: z.array(storedAds4uDraftInput).min(2).max(20)
    .refine(items => new Set(items.map(item => item.provider_product_id)).size === items.length, 'Duplicate provider products'),
}).strict();

export async function storedAds4uOptions(prisma: PrismaService, raw: unknown) {
  const query = storedAds4uOptionsQuery.parse(raw);
  const term = query.q.replace(/[\\%_]/gu, '\\$&');
  const brands = { status: 'active', ...(term ? { name: { contains: term, mode: 'insensitive' as const } } : {}) };
  const [market, brandRows, brandCount, units, unitCount] = await Promise.all([
    prisma.catalogMarkets.findUnique({ where: { code: 'SOCIAL_SERVICES' }, select: { id: true, code: true, name: true, active: true } }),
    prisma.masterBrands.findMany({ where: brands, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (query.brand_page - 1) * 50, take: 50, select: { id: true, name: true, code: true } }),
    prisma.masterBrands.count({ where: brands }),
    prisma.masterUnits.findMany({ orderBy: [{ code: 'asc' }, { id: 'asc' }], skip: (query.unit_page - 1) * 50, take: 50, select: { id: true, code: true, name: true } }),
    prisma.masterUnits.count(),
  ]);
  return { market, brands: brandRows, brand_count: brandCount, units, unit_count: unitCount, page_size: 50 };
}

/** Create an internal draft from one stored service. No provider transport or publication. */
export async function stageStoredAds4uDraft(prisma: PrismaService, audit: AuditService, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
  const input = storedAds4uDraftInput.parse(raw);
  return prisma.$transaction(tx => stageStoredAds4uDraftInTransaction(tx, audit, input, actorId, requestId, correlationId));
}

/** The whole explicitly selected batch rolls back if any source or choice is stale. */
export async function stageStoredAds4uBatch(prisma: PrismaService, audit: AuditService, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
  const { items } = storedAds4uBatchInput.parse(raw);
  return prisma.$transaction(async tx => {
    const receipts = [];
    for (const item of [...items].sort((a, b) => a.provider_product_id.localeCompare(b.provider_product_id))) {
      receipts.push({ provider_product_id: item.provider_product_id,
        ...await stageStoredAds4uDraftInTransaction(tx, audit, item, actorId, requestId, correlationId) });
    }
    return { items: receipts };
  // Match the source-lock protocol used by single staging and mapping writers.
  // Read Committed rechecks mappings after a competing source lock is released.
  }, { isolationLevel: 'ReadCommitted', timeout: 60_000 });
}

async function stageStoredAds4uDraftInTransaction(tx: Prisma.TransactionClient, audit: AuditService,
  input: z.infer<typeof storedAds4uDraftInput>, actorId: string, requestId?: string, correlationId?: string) {
    await tx.$queryRaw`SELECT id FROM integration.provider_products WHERE id = ${input.provider_product_id}::uuid FOR UPDATE`;
    const source = await tx.integrationProviderProducts.findUnique({
      where: { id: input.provider_product_id },
      include: { relatedProviderAccountId: { include: { relatedProviderId: true } } },
    });
    if (!source) throw new NotFoundException('Stored provider product not found');
    const account = source.relatedProviderAccountId;
    if (account.relatedProviderId.code !== 'ads4u' || account.relatedProviderId.status !== 'read_only' || account.account_code !== 'development-read-only' ||
      account.environment !== 'production' || account.status !== 'active' || !account.read_enabled ||
      account.live_order_enabled || !['staged', 'validated'].includes(source.sync_state)) {
      throw new BadRequestException('An active read-only ADS4U source is required');
    }
    if (ads4uDraftSourceFingerprint(source) !== input.source_fingerprint) {
      throw new ConflictException('Stored service changed; reload before staging');
    }
    const metadata = normalizeAds4uService(source.external_product_id, source.source_payload_redacted);
    const name = source.name.trim();
    if (!metadata?.quantity_bounds_valid || !metadata.minimum || !metadata.maximum ||
      metadata.refill === null || metadata.cancel === null || !name || name.length > 240 ||
      /[<>]/u.test(name) || [...name].some(char => {
        const point = char.codePointAt(0)!;
        return point < 32 || point === 127;
      })) {
      throw new BadRequestException('Stored service metadata requires review');
    }
    const minimum = Number(metadata.minimum), maximum = Number(metadata.maximum);
    if (minimum < 1 || maximum > 1_000_000_000 || input.quantity_step > maximum) {
      throw new BadRequestException('Invalid service quantity bounds');
    }
    const market = await tx.catalogMarkets.findUnique({ where: { id: input.market_id }, select: { code: true } });
    const brand = await tx.masterBrands.findUnique({ where: { id: input.platform_brand_id }, select: { status: true } });
    const unit = await tx.masterUnits.findUnique({ where: { id: input.unit_id }, select: { id: true } });
    if (market?.code !== 'SOCIAL_SERVICES' || brand?.status !== 'active' || !unit) {
      throw new BadRequestException('A social market, active platform and existing unit are required');
    }
    const canonical = `ads4u:service:${metadata.service_id}`;
    const mappedSource = await tx.integrationProviderMappings.findFirst({
      where: { relatedProviderVariantId: { provider_product_id: source.id } }, select: { id: true },
    });
    if (mappedSource) throw new ConflictException('Stored service already has a catalog mapping');
    if (await tx.catalogProducts.findUnique({ where: { canonical_id: canonical }, select: { id: true } })) {
      throw new ConflictException('Stored service already has a catalog draft');
    }
    const existing = await tx.integrationProviderVariants.findUnique({
      where: { provider_product_id_external_variant_id: { provider_product_id: source.id, external_variant_id: metadata.service_id } },
      select: { id: true },
    });
    const providerVariant = existing ?? await tx.integrationProviderVariants.create({ data: {
      provider_product_id: source.id, external_variant_id: metadata.service_id, name,
      availability: 'unknown', input_contract: { state: 'unverified', source: 'ads4u-service-id' },
    }, select: { id: true } });
    const product = await tx.catalogProducts.create({ data: {
      canonical_id: canonical, market_id: input.market_id, brand_id: input.platform_brand_id,
      product_type: 'social_service', slug: `ads4u-service-${metadata.service_id}`, name, status: 'draft',
    }, select: { id: true } });
    await tx.socialServiceDetails.create({ data: {
      product_id: product.id, platform_brand_id: input.platform_brand_id, service_kind: input.service_kind,
      min_quantity: minimum, max_quantity: maximum, refill_supported: metadata.refill,
      cancel_supported: metadata.cancel, compliance_review: 'pending',
    } });
    const variant = await tx.catalogProductVariants.create({ data: {
      product_id: product.id, sku: canonical, name, unit_id: input.unit_id,
      quantity: input.price_basis_quantity, fulfillment_mode: 'manual', status: 'inactive',
    }, select: { id: true } });
    await tx.socialVariantDetails.create({ data: {
      variant_id: variant.id, min_quantity: minimum, max_quantity: maximum,
      quantity_step: input.quantity_step, input_constraints: { price_basis_quantity: input.price_basis_quantity },
    } });
    const mapping = await tx.integrationProviderMappings.create({ data: {
      internal_variant_id: variant.id, provider_variant_id: providerVariant.id,
      verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false,
    }, select: { id: true } });
    await audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.service.stage_stored_ads4u',
      entitySchema: 'catalog', entityType: 'products', entityId: product.id, outcome: 'success', requestId, correlationId }, tx);
    return { product_id: product.id, variant_id: variant.id, mapping_id: mapping.id, status: 'draft' as const };
}
