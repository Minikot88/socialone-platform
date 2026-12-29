import 'dotenv/config';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { normalizeAds4uService, normalizeProviderCategory } from '../src/modules/integration/provider-category-normalization.js';

// Aggregate evidence only. The transaction is read-only and never contacts providers.
async function main() {
  if (process.env.NODE_ENV !== 'development' || process.env.DATABASE_SSL_MODE !== 'verify-full' ||
      new URL(process.env.DATABASE_URL ?? '').pathname !== '/socialone_db') {
    throw new Error('Development mode and verified TLS are required');
  }
  const db = new PrismaService();
  try {
    const result = await db.$transaction(async tx => {
      await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
      const providerProductStates = await tx.integrationProviderProducts.groupBy({ by: ['sync_state'], _count: { _all: true } });
      const providerVariants = await tx.integrationProviderVariants.count();
      const mappingStates = await tx.integrationProviderMappings.groupBy({ by: ['verification_state', 'active'], _count: { _all: true } });
      const canonicalProducts = await tx.catalogProducts.groupBy({ by: ['product_type', 'status'], _count: { _all: true } });
      const retailPriceRows = await tx.catalogPrices.count();
      // Count category identities, never emit provider labels, raw payloads, prices or identifiers.
      const categoryCoverage = [];
      for (const code of ['rexzy', 'ads4u', 'byshop'] as const) {
        let cursor: string | undefined;
        let rows = 0, matched = 0, reviewableServices = 0;
        const identities = new Set<string>();
        for (;;) {
          const batch = await tx.integrationProviderProducts.findMany({
            where: { relatedProviderAccountId: { relatedProviderId: { code } }, ...(cursor ? { id: { gt: cursor } } : {}) },
            orderBy: { id: 'asc' }, take: 500,
            select: { id: true, external_product_id: true, source_payload_redacted: true },
          });
          for (const row of batch) {
            rows++;
            const category = normalizeProviderCategory(code, row.external_product_id, row.source_payload_redacted);
            if (!category) continue;
            matched++;
            identities.add(category.identity);
            if (code === 'ads4u') {
              const service = normalizeAds4uService(row.external_product_id, row.source_payload_redacted);
              if (service?.quantity_bounds_valid && service.rate && service.service_type &&
                  service.refill !== null && service.cancel !== null) reviewableServices++;
            }
          }
          if (batch.length < 500) break;
          cursor = batch[batch.length - 1]!.id;
        }
        categoryCoverage.push({ code, rows, matched, unmatched: rows - matched, distinctIdentities: identities.size,
          ...(code === 'ads4u' ? { reviewableServices } : {}) });
      }
      return { providerProductStates, providerVariants, mappingStates, canonicalProducts, retailPriceRows, categoryCoverage };
    }, { isolationLevel: 'RepeatableRead', timeout: 30_000 });
    console.log(JSON.stringify({ source: 'development-read-only', ...result }));
  } finally {
    await db.$disconnect();
  }
}

void main().catch(() => {
  console.error('Catalog audit unavailable; connection details redacted');
  process.exitCode = 1;
});
