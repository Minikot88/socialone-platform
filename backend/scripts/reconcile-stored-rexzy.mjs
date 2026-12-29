import { environmentSchema } from '../dist/config/environment.schema.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';
import { withCatalogSyncLock } from './catalog-sync-lock.mjs';
import { reconcileRexzySnapshot } from './reconcile-rexzy-snapshot.mjs';

const runId = process.argv.find(arg => arg.startsWith('--run='))?.slice(6);
const apply = process.argv.includes('--apply');
if (!runId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(runId) ||
    (apply && process.env.SOCIALONE_PROVIDER_CATALOG_IMPORT_APPROVED !== 'true')) throw new Error('Explicit complete run and approval required');
const env = environmentSchema.parse(process.env);
const url = new URL(env.DATABASE_URL);
if (env.NODE_ENV !== 'development' || env.DATABASE_SSL_MODE !== 'verify-full' || url.pathname !== '/socialone_db' || !url.hostname.endsWith('.aivencloud.com')) {
  throw new Error('Unapproved database target');
}
const db = new PrismaService();
try {
  const result = await withCatalogSyncLock(['rexzy'], () => db.$transaction(async tx => {
    if (!apply) await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const [guard] = await tx.$queryRaw`SELECT current_database() = 'socialone_db' AS ok`;
    if (!guard?.ok) throw new Error('Database target mismatch');
    const run = await tx.integrationProviderSyncRuns.findUnique({ where: { id: runId }, select: {
      provider_account_id: true, status: true, complete_snapshot: true, items_seen: true, sync_type: true, started_at: true,
      relatedProviderAccountId: { select: { read_enabled: true, live_order_enabled: true, relatedProviderId: { select: { code: true } } } },
    } });
    if (!run || run.status !== 'succeeded' || !run.complete_snapshot || run.sync_type !== 'catalog' ||
        !run.relatedProviderAccountId.read_enabled || run.relatedProviderAccountId.live_order_enabled ||
        run.relatedProviderAccountId.relatedProviderId.code !== 'rexzy') throw new Error('Run is not an approved complete Rexzy snapshot');
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', `socialone-provider-catalog:rexzy:${run.provider_account_id}`);
    const latest = await tx.integrationProviderSyncRuns.findFirst({ where: { provider_account_id: run.provider_account_id,
      sync_type: 'catalog', status: { in: ['running', 'succeeded'] } }, orderBy: { started_at: 'desc' }, select: { id: true } });
    if (latest?.id !== runId) throw new Error('A newer catalog run exists');
    const items = await tx.integrationProviderSyncItems.findMany({ where: { sync_run_id: runId, entity_type: 'provider_product',
      outcome: { in: ['inserted', 'updated', 'unchanged'] } }, select: { external_id: true } });
    const products = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: run.provider_account_id,
      last_seen_run_id: runId }, select: { external_product_id: true, source_payload_redacted: true } });
    const identities = new Set(items.map(item => item.external_id));
    if (!run.items_seen || items.length !== run.items_seen || products.length !== run.items_seen ||
        products.some(product => !identities.has(product.external_product_id))) throw new Error('Stored snapshot is incomplete');
    return reconcileRexzySnapshot(tx, run.provider_account_id, products.map(product => ({
      external_product_id: product.external_product_id, payload: product.source_payload_redacted,
    })), { apply });
  }, { isolationLevel: 'Serializable', timeout: 30000 }));
  console.log(JSON.stringify(result));
} catch (error) {
  console.error(JSON.stringify({ status: 'failed', code: error?.code ?? 'reconciliation_failed' }));
  process.exitCode = 1;
} finally { await db.$disconnect(); }
