/* global process, console */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';

if (process.env.SOCIALONE_BYSHOP_DRAFT_CATALOG_APPROVED !== 'true') throw new Error('BYShop draft catalog provisioning requires the owner-approved local execution flag');
if (process.env.LIVE_PURCHASE_ENABLED === 'true' || process.env.BYSHOP_LIVE_PURCHASE_ENABLED === 'true') throw new Error('Live purchase flags must remain false');

const clean = (value, max = 240) => typeof value === 'string' ? value.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, max) : '';
const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
try {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext('socialone:byshop:draft-catalog:v1'))");
    const account = await tx.integrationProviderAccounts.findFirst({ where: { environment: 'production', account_code: 'development-read-only', read_enabled: true, live_order_enabled: false, relatedProviderId: { code: 'byshop' } }, select: { id: true } });
    const market = await tx.catalogMarkets.findUnique({ where: { code: 'DIGITAL_SERVICES' }, select: { id: true, active: true } });
    const unit = await tx.masterUnits.findUnique({ where: { code: 'package' }, select: { id: true } });
    if (!account || !market || !unit) throw new Error('BYShop account, DIGITAL_SERVICES market, or package unit is missing');
    if (market.active) throw new Error('DIGITAL_SERVICES market must remain disabled during draft provisioning');
    const lastRun = await tx.integrationProviderSyncRuns.findFirst({ where: { provider_account_id: account.id, sync_type: 'catalog', status: 'succeeded', complete_snapshot: true }, orderBy: { finished_at: 'desc' }, select: { id: true, items_seen: true } });
    if (!lastRun) throw new Error('A complete BYShop staging snapshot is required');
    const providerProducts = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: account.id, last_seen_run_id: lastRun.id, sync_state: 'staged' }, orderBy: { external_product_id: 'asc' }, select: { external_product_id: true, name: true, source_payload_redacted: true, fromIntegrationProviderVariantsProviderProductId: { select: { id: true, external_variant_id: true, availability: true } } } });
    if (!providerProducts.length || providerProducts.length !== lastRun.items_seen) throw new Error('BYShop staging snapshot is incomplete');
    const canonicalIds = providerProducts.map((item) => `byshop:membership:${item.external_product_id}`);
    const published = await tx.catalogProducts.count({ where: { canonical_id: { in: canonicalIds }, OR: [{ status: 'published' }, { published_at: { not: null } }] } });
    if (published) throw new Error('Existing BYShop catalog contains published products; refusing automatic changes');
    for (const provider of providerProducts) {
      const payload = provider.source_payload_redacted;
      const canonicalId = `byshop:membership:${provider.external_product_id}`;
      await tx.catalogProducts.upsert({ where: { canonical_id: canonicalId }, create: { canonical_id: canonicalId, market_id: market.id, product_type: 'membership', slug: `byshop-membership-${provider.external_product_id}`.toLowerCase().replace(/[^a-z0-9-]+/gu, '-'), name: clean(provider.name) || provider.external_product_id, description: clean(payload.product_info, 10_000) || null, status: 'draft' }, update: { name: clean(provider.name) || provider.external_product_id, description: clean(payload.product_info, 10_000) || null } });
    }
    const products = await tx.catalogProducts.findMany({ where: { canonical_id: { in: canonicalIds } }, select: { id: true, canonical_id: true } });
    const productIds = new Map(products.map((item) => [item.canonical_id, item.id]));
    for (const provider of providerProducts) {
      const productId = productIds.get(`byshop:membership:${provider.external_product_id}`);
      if (!productId) throw new Error('BYShop canonical draft product is missing');
      const sku = `byshop:${provider.external_product_id}`;
      const variant = await tx.catalogProductVariants.upsert({ where: { sku }, create: { product_id: productId, sku, name: clean(provider.name) || provider.external_product_id, unit_id: unit.id, quantity: '1', fulfillment_mode: 'manual', status: 'inactive', sort_order: 0 }, update: { name: clean(provider.name) || provider.external_product_id, fulfillment_mode: 'manual', status: 'inactive' }, select: { id: true } });
      const providerVariant = provider.fromIntegrationProviderVariantsProviderProductId.find((item) => item.external_variant_id === provider.external_product_id);
      if (!providerVariant) throw new Error('BYShop provider variant is missing');
      await tx.integrationProviderMappings.upsert({ where: { internal_variant_id_provider_variant_id: { internal_variant_id: variant.id, provider_variant_id: providerVariant.id } }, create: { internal_variant_id: variant.id, provider_variant_id: providerVariant.id, verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false }, update: { active: false } });
    }
    const draftProducts = await tx.catalogProducts.count({ where: { canonical_id: { in: canonicalIds }, status: 'draft', published_at: null } });
    const inactiveVariants = await tx.catalogProductVariants.count({ where: { sku: { startsWith: 'byshop:' }, status: 'inactive' } });
    const inactiveMappings = await tx.integrationProviderMappings.count({ where: { active: false, relatedProviderVariantId: { relatedProviderProductId: { provider_account_id: account.id } } } });
    const retailPrices = await tx.catalogPrices.count({ where: { relatedVariantId: { sku: { startsWith: 'byshop:' } } } });
    if (draftProducts !== providerProducts.length || inactiveVariants !== providerProducts.length || inactiveMappings !== providerProducts.length || retailPrices !== 0) throw new Error('BYShop draft catalog invariant failed');
    return { provider_products: providerProducts.length, draft_products: draftProducts, inactive_variants: inactiveVariants, pending_inactive_mappings: inactiveMappings, retail_prices: retailPrices, published_products: 0, active_market: false };
  }, { isolationLevel: 'Serializable', maxWait: 10_000, timeout: 120_000 });
  console.log(JSON.stringify({ status: 'applied_idempotently', ...result }));
} finally {
  await app.close();
}
