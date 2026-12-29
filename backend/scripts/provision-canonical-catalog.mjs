/* global console */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';
import { ownedVariantIds } from './guarded-catalog-variant.mjs';

const marketDefinitions = [
  { code: 'GAME_TOPUP', name: 'เติมเกม', active: false },
  { code: 'SOCIAL_SERVICES', name: 'บริการโซเชียลมีเดีย', active: false },
  { code: 'GAME_ACCOUNTS', name: 'ตลาดไอดีเกม', active: false },
  { code: 'GAMING_GEAR', name: 'อุปกรณ์เกมมิ่ง', active: false },
  { code: 'DIGITAL_SERVICES', name: 'สมาชิกดิจิทัลและบริการ', active: false },
  { code: 'MOBILE_TOPUP', name: 'เติมเงินมือถือ', active: false },
  { code: 'PREPAID_CARDS', name: 'บัตรเติมเงิน', active: false },
].map((market) => ({ ...market, locale: 'th', currency_code: 'THB', country_code: 'TH', settings: { readiness: 'disabled_until_verified_catalog_and_pricing', public_catalog: false } }));

const asSlug = (value) => value.toLowerCase().replace(/[^a-z0-9-]+/gu, '-').replace(/^-+|-+$/gu, '').slice(0, 140);
const cleanText = (value) => typeof value === 'string' ? value.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 240) : '';
const systemData = {
  'game-topup': { market: 'GAME_TOPUP', productType: 'game' },
  'mobile-topup': { market: 'MOBILE_TOPUP', productType: 'mobile' },
  'cash-card': { market: 'PREPAID_CARDS', productType: 'prepaid' },
};

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
try {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext('socialone:phase09:canonical-catalog:v1'))");
    const currency = await tx.masterCurrencies.findUnique({ where: { code: 'THB' }, select: { code: true } });
    const language = await tx.masterLanguages.findUnique({ where: { locale: 'th' }, select: { locale: true } });
    const country = await tx.masterCountries.findUnique({ where: { code: 'TH' }, select: { code: true } });
    const unit = await tx.masterUnits.findUnique({ where: { code: 'package' }, select: { id: true, code: true } });
    const account = await tx.integrationProviderAccounts.findFirst({ where: { environment: 'production', account_code: 'development-read-only', read_enabled: true, live_order_enabled: false, relatedProviderId: { code: 'rexzy' } }, select: { id: true } });
    if (!currency || !account) throw new Error('Required THB reference or development read-only Rexzy account is missing');
    if (!language) await tx.masterLanguages.create({ data: { locale: 'th', name: 'Thai', native_name: 'ไทย', active: true } });
    if (!country) await tx.masterCountries.create({ data: { code: 'TH', name: 'Thailand', active: true } });
    const packageUnit = unit ?? await tx.masterUnits.create({ data: { code: 'package', name: 'แพ็กเกจ', quantity_scale: 8 } });
    for (const market of marketDefinitions) await tx.catalogMarkets.upsert({ where: { code: market.code }, create: market, update: {} });

    const providerProducts = await tx.integrationProviderProducts.findMany({
      where: { provider_account_id: account.id },
      orderBy: { external_product_id: 'asc' },
      select: { id: true, external_product_id: true, name: true, source_payload_redacted: true, fromIntegrationProviderVariantsProviderProductId: { orderBy: { external_variant_id: 'asc' }, select: { id: true, external_variant_id: true, name: true, availability: true, input_contract: true } } },
    });
    if (providerProducts.length !== 73) throw new Error('Stored Rexzy snapshot count changed; refusing to provision an incomplete snapshot');
    const markets = await tx.catalogMarkets.findMany({ where: { code: { in: marketDefinitions.map((item) => item.code) } }, select: { id: true, code: true } });
    const marketId = new Map(markets.map((item) => [item.code, item.id]));
    const productRows = providerProducts.map((provider) => {
      const payload = provider.source_payload_redacted;
      const system = payload.system;
      const target = systemData[system];
      if (!target || typeof payload.company_id !== 'string' || payload.company_id !== provider.external_product_id) throw new Error('Stored provider product identity or system contract is invalid');
      return { provider, system, ...target, marketId: marketId.get(target.market), canonicalId: 'rexzy:' + system + ':' + provider.external_product_id, slug: asSlug('rexzy-' + system + '-' + provider.external_product_id) };
    });
    if (productRows.some((item) => !item.marketId || !item.slug)) throw new Error('Canonical market or stable product slug is unavailable');
    await tx.catalogProducts.createMany({ data: productRows.map((row) => ({ canonical_id: row.canonicalId, market_id: row.marketId, product_type: row.productType, slug: row.slug, name: cleanText(row.provider.name) || row.provider.external_product_id, description: null, status: 'draft' })), skipDuplicates: true });
    const existingProducts = await tx.catalogProducts.findMany({ where: { canonical_id: { in: productRows.map((row) => row.canonicalId) } }, select: { id: true, canonical_id: true } });
    const productId = new Map(existingProducts.map((item) => [item.canonical_id, item.id]));
    const allProviderVariants = productRows.flatMap((row) => row.provider.fromIntegrationProviderVariantsProviderProductId.map((providerVariant) => ({ row, providerVariant })));
    const unavailableZeroAmount = allProviderVariants.filter(({ providerVariant }) => providerVariant.external_variant_id === '0');
    if (unavailableZeroAmount.length !== 6 || unavailableZeroAmount.some(({ providerVariant }) => providerVariant.availability !== 'unavailable')) throw new Error('Stored zero-amount package set changed; refusing to infer canonical quantities');
    const variantRows = allProviderVariants.filter(({ providerVariant }) => providerVariant.external_variant_id !== '0').map(({ row, providerVariant }) => {
      const amount = providerVariant.external_variant_id;
      if (!/^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/u.test(amount)) throw new Error('Stored provider package identity is not a supported exact decimal');
      return { row, providerVariant, sku: 'rexzy:' + row.provider.external_product_id + ':' + amount, quantity: amount };
    });
    const existingVariants = await tx.catalogProductVariants.findMany({ where: { sku: { in: variantRows.map((item) => item.sku) } }, select: { sku: true, product_id: true } });
    const existingBySku = new Map(existingVariants.map((item) => [item.sku, item.product_id]));
    if (variantRows.some(({ row, sku }) => existingBySku.has(sku) && existingBySku.get(sku) !== productId.get(row.canonicalId))) throw new Error('Canonical variant belongs to a different product');
    const newVariants = variantRows.filter(({ sku }) => !existingBySku.has(sku));
    if (newVariants.length) await tx.catalogProducts.updateMany({
      where: { id: { in: [...new Set(newVariants.map(({ row }) => productId.get(row.canonicalId)))] } },
      data: { row_version: { increment: 1 } },
    });
    await tx.catalogProductVariants.createMany({ data: newVariants.map(({ row, providerVariant, sku, quantity }) => ({
      product_id: productId.get(row.canonicalId), sku, name: cleanText(providerVariant.name) || quantity, unit_id: packageUnit.id, quantity,
      fulfillment_mode: 'manual', status: 'inactive', sort_order: 0,
    })), skipDuplicates: true });
    const canonicalVariants = await tx.catalogProductVariants.findMany({ where: { sku: { in: variantRows.map((item) => item.sku) } }, select: { id: true, sku: true, product_id: true } });
    const canonicalVariantId = ownedVariantIds(canonicalVariants, variantRows.map(({ row, sku }) => ({ sku, productId: productId.get(row.canonicalId) })));
    const mappingRows = variantRows.map(({ providerVariant, sku }) => ({ internal_variant_id: canonicalVariantId.get(sku), provider_variant_id: providerVariant.id, verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false }));
    await tx.integrationProviderMappings.createMany({ data: mappingRows, skipDuplicates: true });

    const mobileVariants = variantRows.filter(({ row }) => row.system === 'mobile-topup');
    await tx.catalogInputSchemas.createMany({ data: mobileVariants.map(({ sku }) => ({ variant_id: canonicalVariantId.get(sku), version: 1, schema_key: 'rexzy-mobile-phone-v1', status: 'draft' })), skipDuplicates: true });
    const mobileSchemaVariants = await tx.catalogInputSchemas.findMany({ where: { schema_key: 'rexzy-mobile-phone-v1', variant_id: { in: mobileVariants.map(({ sku }) => canonicalVariantId.get(sku)) } }, select: { id: true } });
    const mobileSchemaIds = mobileSchemaVariants.map((item) => item.id);
    if (mobileSchemaIds.length) await tx.catalogInputSchemaFields.createMany({ data: mobileSchemaIds.map((input_schema_id) => ({ input_schema_id, field_key: 'phone', label: 'หมายเลขโทรศัพท์', value_type: 'text', required: true, sensitive: true, validation: { pattern: '^0[0-9]{9}$', source: 'rexzy-mobile-order-contract' }, sort_order: 0 })), skipDuplicates: true });

    const createdProducts = await tx.catalogProducts.count({ where: { canonical_id: { startsWith: 'rexzy:' } } });
    const createdVariants = await tx.catalogProductVariants.count({ where: { sku: { startsWith: 'rexzy:' } } });
    const createdMappings = await tx.integrationProviderMappings.count({ where: { relatedProviderVariantId: { relatedProviderProductId: { provider_account_id: account.id } } } });
    const inputSchemas = await tx.catalogInputSchemas.count({ where: { schema_key: 'rexzy-mobile-phone-v1' } });
    const activeMarkets = await tx.catalogMarkets.count({ where: { code: { in: marketDefinitions.map((item) => item.code) }, active: true } });
    const pricedCanonical = await tx.catalogPrices.count({ where: { relatedVariantId: { sku: { startsWith: 'rexzy:' } } } });
    if (createdProducts !== 73 || createdVariants !== 863 || createdMappings !== 863 || activeMarkets !== 0 || pricedCanonical !== 0) throw new Error('Post-write invariants failed; transaction will roll back');
    return { markets: marketDefinitions.length, languages: 1, countries: 1, units: 1, products: createdProducts, provider_variants: allProviderVariants.length, canonical_variants: createdVariants, unavailable_zero_amount_variants_unmapped: unavailableZeroAmount.length, mappings: createdMappings, mobile_input_schema_references: inputSchemas, published_products: 0, retail_prices: pricedCanonical, active_markets: activeMarkets };
  }, { isolationLevel: 'Serializable', maxWait: 8000, timeout: 120000 });
  console.log(JSON.stringify(result));
} finally {
  await app.close();
}
