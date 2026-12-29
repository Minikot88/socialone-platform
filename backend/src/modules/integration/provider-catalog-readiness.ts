import type { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { publicProductWhere } from '../catalog/catalog-public-policy.js';

export const catalogReadinessBlockers = [
  'NO_STAGED_PRODUCTS', 'NO_COMPLETE_CATALOG_SNAPSHOT', 'NO_STORED_PROVIDER_VARIANTS',
  'NO_CANONICAL_MAPPINGS', 'MAPPING_REVIEW_REQUIRED', 'MAPPING_ACTIVATION_REQUIRED',
  'PUBLICATION_OR_MARKET_APPROVAL_REQUIRED', 'NO_ACTIVE_CANONICAL_VARIANTS', 'NO_EFFECTIVE_RETAIL_PRICES',
] as const;
type CatalogReadinessBlocker = typeof catalogReadinessBlockers[number];

/** Stored evidence only. This does not call a provider or change publication state. */
export async function providerCatalogReadiness(db: PrismaService | Prisma.TransactionClient, accountId: string, now = new Date()) {
  const providerVariant = { relatedProviderProductId: { provider_account_id: accountId } };
  const mapping = { relatedProviderVariantId: providerVariant };
  const mappedVariant = { fromIntegrationProviderMappingsInternalVariantId: { some: mapping } };
  const effectivePrice = { effective_from: { lte: now }, OR: [{ effective_until: null }, { effective_until: { gt: now } }] };
  const compatible = { in: ['exact', 'compatible'] };
  const productStates = await db.integrationProviderProducts.groupBy({ by: ['sync_state'], where: { provider_account_id: accountId }, _count: { _all: true } });
  const stock = await db.integrationProviderVariants.groupBy({ by: ['availability'], where: providerVariant, _count: { _all: true } });
  const providerPrices = await db.integrationProviderPrices.groupBy({ by: ['currency_code', 'pricing_basis'], where: { relatedProviderVariantId: providerVariant }, _count: { _all: true } });
  const lastSnapshot = await db.integrationProviderSyncRuns.findFirst({ where: { provider_account_id: accountId, sync_type: 'catalog', status: 'succeeded', complete_snapshot: true }, orderBy: [{ finished_at: 'desc' }, { id: 'desc' }], select: { finished_at: true, items_seen: true } });
  const mappings = await db.integrationProviderMappings.count({ where: mapping });
  const verifiedMappings = await db.integrationProviderMappings.count({ where: { ...mapping, verification_state: 'verified', region_match: compatible, input_match: compatible } });
  const activeMappings = await db.integrationProviderMappings.count({ where: { ...mapping, active: true, verification_state: 'verified', region_match: compatible, input_match: compatible } });
  const canonicalProducts = await db.catalogProducts.count({ where: { fromCatalogProductVariantsProductId: { some: mappedVariant } } });
  const publicProducts = await db.catalogProducts.count({ where: { ...publicProductWhere, fromCatalogProductVariantsProductId: { some: mappedVariant } } });
  const activeVariants = await db.catalogProductVariants.count({ where: { ...mappedVariant, status: 'active' } });
  const pricedVariants = await db.catalogProductVariants.count({ where: { ...mappedVariant, fromCatalogPricesVariantId: { some: effectivePrice } } });
  const publicPricedVariants = await db.catalogProductVariants.count({ where: { ...mappedVariant, status: 'active', relatedProductId: publicProductWhere, fromCatalogPricesVariantId: { some: effectivePrice } } });
  const products = productStates.reduce((total, row) => total + row._count._all, 0);
  const variants = stock.reduce((total, row) => total + row._count._all, 0);
  const blockers: CatalogReadinessBlocker[] = [];
  if (!products) blockers.push('NO_STAGED_PRODUCTS');
  if (!lastSnapshot) blockers.push('NO_COMPLETE_CATALOG_SNAPSHOT');
  if (products && !variants) blockers.push('NO_STORED_PROVIDER_VARIANTS');
  if (!mappings) blockers.push('NO_CANONICAL_MAPPINGS');
  if (verifiedMappings < mappings) blockers.push('MAPPING_REVIEW_REQUIRED');
  if (activeMappings < verifiedMappings) blockers.push('MAPPING_ACTIVATION_REQUIRED');
  if (canonicalProducts > publicProducts) blockers.push('PUBLICATION_OR_MARKET_APPROVAL_REQUIRED');
  if (mappings && !activeVariants) blockers.push('NO_ACTIVE_CANONICAL_VARIANTS');
  if (mappings && !pricedVariants) blockers.push('NO_EFFECTIVE_RETAIL_PRICES');
  return {
    observed_at: now.toISOString(), source: 'stored_read_only' as const,
    provider_products: products,
    provider_product_states: Object.fromEntries(productStates.map(row => [row.sync_state, row._count._all])),
    last_complete_snapshot: lastSnapshot, provider_variants: variants,
    provider_variant_availability: Object.fromEntries(stock.map(row => [row.availability, row._count._all])),
    provider_price_records: providerPrices.map(row => ({ currency_code: row.currency_code, pricing_basis: row.pricing_basis, count: row._count._all })),
    mappings, verified_compatible_mappings: verifiedMappings, active_verified_mappings: activeMappings,
    mapped_canonical_products: canonicalProducts, public_mapped_products: publicProducts,
    active_canonical_variants: activeVariants, priced_canonical_variants: pricedVariants,
    public_priced_active_variants: publicPricedVariants, blockers,
    data_written: false as const,
  };
}
