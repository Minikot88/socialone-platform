/* global process, console */
import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { config as loadEnvironment } from 'dotenv';
import { ByshopReadClient, hasByshopStock } from '../dist/modules/integration/byshop-read-client.js';
import { ProviderReadError } from '../dist/modules/integration/provider-contracts.js';

loadEnvironment({ quiet: true });
if (process.env.SOCIALONE_BYSHOP_CATALOG_IMPORT_APPROVED !== 'true') throw new Error('BYShop staging sync requires the owner-approved local execution flag');
if (process.env.LIVE_PURCHASE_ENABLED === 'true' || process.env.BYSHOP_LIVE_PURCHASE_ENABLED === 'true') throw new Error('Live purchase flags must remain false');

const previewOnly = process.argv.includes('--preview');
const historyCheck = process.argv.includes('--history-check');
const verifyIdempotency = process.argv.includes('--verify-idempotency');
const client = new ByshopReadClient(new ConfigService({
  BYSHOP_API_ENABLED: process.env.BYSHOP_API_ENABLED === 'true',
  BYSHOP_HISTORY_READ_ENABLED: process.env.BYSHOP_HISTORY_READ_ENABLED === 'true',
  BYSHOP_APIKEY: process.env.BYSHOP_APIKEY,
  BYSHOP_API_BASE_URL: process.env.BYSHOP_API_BASE_URL,
}));

const stable = (value) => Array.isArray(value) ? `[${value.map(stable).join(',')}]` : value && typeof value === 'object' ? `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stable(value[key])}`).join(',')}}` : JSON.stringify(value);
const digest = (value) => createHash('sha256').update(stable(value)).digest();
const decimal = (value) => {
  const source = String(value).trim();
  if (!/^\d+(?:\.\d+)?$/u.test(source)) throw new Error('BYShop returned an invalid decimal');
  const [whole, fraction = ''] = source.split('.');
  const normalizedFraction = fraction.replace(/0+$/u, '');
  return `${whole.replace(/^0+(?=\d)/u, '')}${normalizedFraction ? `.${normalizedFraction}` : ''}`;
};
const positive = (value) => /[1-9]/u.test(decimal(value));
const payloadFor = (product) => ({ id: product.id, name: product.name, price: product.price, img: product.img ?? null, product_info: product.product_info ?? null, stock: product.stock, status: product.status, category: product.category, publication_state: 'internal_draft', purchase_enabled: false });

async function accountId(prisma) {
  const account = await prisma.integrationProviderAccounts.findFirst({ where: { environment: 'production', account_code: 'development-read-only', read_enabled: true, live_order_enabled: false, relatedProviderId: { code: 'byshop' } }, select: { id: true } });
  if (!account) throw new Error('BYShop read-only provider registry account is missing');
  return account.id;
}

async function readSnapshot() {
  const started = Date.now();
  const [balance, products] = await Promise.all([client.balance(), client.products()]);
  if (!products.length) throw new Error('BYShop returned an empty product snapshot');
  if (new Set(products.map((item) => item.id)).size !== products.length) throw new Error('BYShop returned duplicate product IDs');
  const probe = products.find((product) => product.id !== '100');
  if (!probe) throw new Error('BYShop returned no catalog product eligible for verification');
  const detail = await client.products({ id: probe.id });
  const category = await client.products({ category: probe.category });
  if (detail.length !== 1 || detail[0].id !== probe.id || !category.some((item) => item.id === probe.id) || !category.every((item) => item.category === probe.category)) {
    throw new Error('BYShop detail or category result failed verification');
  }
  let history = { status: 'not_requested', records: 0 };
  if (historyCheck) {
    try {
      const rows = await client.history();
      history = { status: 'passed_redacted', records: rows.length };
    } catch (error) {
      history = { status: 'failed', code: error instanceof ProviderReadError ? error.code : 'invalid_provider_response', records: 0 };
    }
  }
  return { balance, products, detailMatches: true, categoryMatches: true, categoryCount: new Set(products.map((item) => item.category)).size, history, latencyMs: Date.now() - started };
}

async function persist(prisma, snapshot) {
  const providerAccountId = await accountId(prisma);
  const run = await prisma.integrationProviderSyncRuns.create({ data: { provider_account_id: providerAccountId, sync_type: 'catalog', status: 'running', complete_snapshot: false } });
  const observedAt = new Date();
  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', `socialone-provider-catalog:byshop:${providerAccountId}`);
      const prior = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: providerAccountId }, select: { id: true, external_product_id: true, name: true, source_payload_redacted: true, sync_state: true } });
      if (prior.length >= 10 && snapshot.products.length < Math.floor(prior.length * 0.9)) throw new Error('BYShop snapshot is materially smaller than staging');
      const incoming = new Map(snapshot.products.map((item) => [item.id, item]));
      const priorById = new Map(prior.map((item) => [item.external_product_id, item]));
      let inserted = 0; let updated = 0; let unchanged = 0;
      for (const product of snapshot.products) {
        const payload = payloadFor(product);
        const existing = priorById.get(product.id);
        if (!existing) {
          await tx.integrationProviderProducts.create({ data: { provider_account_id: providerAccountId, external_product_id: product.id, name: product.name, source_payload_redacted: payload, sync_state: 'staged', last_seen_run_id: run.id } });
          inserted += 1;
        } else if (existing.name !== product.name || stable(existing.source_payload_redacted) !== stable(payload)) {
          await tx.integrationProviderProducts.update({ where: { id: existing.id }, data: { name: product.name, source_payload_redacted: payload, sync_state: 'staged', last_seen_run_id: run.id } });
          updated += 1;
        } else {
          await tx.integrationProviderProducts.update({ where: { id: existing.id }, data: { sync_state: 'staged', last_seen_run_id: run.id } });
          unchanged += 1;
        }
        await tx.integrationProviderSyncItems.create({ data: { sync_run_id: run.id, external_id: product.id, entity_type: 'provider_product', outcome: !existing ? 'inserted' : existing.name !== product.name || stable(existing.source_payload_redacted) !== stable(payload) ? 'updated' : 'unchanged', record_digest: digest(payload) } });
      }
      const missing = prior.filter((item) => !incoming.has(item.external_product_id));
      if (missing.length) await tx.integrationProviderProducts.updateMany({ where: { id: { in: missing.map((item) => item.id) } }, data: { sync_state: 'unavailable' } });
      for (const item of missing) await tx.integrationProviderSyncItems.create({ data: { sync_run_id: run.id, external_id: item.external_product_id, entity_type: 'provider_product', outcome: 'missing', record_digest: digest(item.source_payload_redacted) } });

      const products = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: providerAccountId, external_product_id: { in: snapshot.products.map((item) => item.id) } }, select: { id: true, external_product_id: true } });
      const productIds = new Map(products.map((item) => [item.external_product_id, item.id]));
      for (const product of snapshot.products) {
        const providerProductId = productIds.get(product.id);
        if (!providerProductId) throw new Error('BYShop product staging is incomplete');
        const variantData = {
          name: product.name,
          availability: hasByshopStock(product) ? 'available' : 'unavailable',
          input_contract: { state: 'purchase_disabled', delivery: 'provider_digital_secret', secure_delivery_required: true, test_product: product.id === '100' },
        };
        await tx.integrationProviderVariants.upsert({
          where: { provider_product_id_external_variant_id: { provider_product_id: providerProductId, external_variant_id: product.id } },
          create: { provider_product_id: providerProductId, external_variant_id: product.id, ...variantData },
          update: variantData,
        });
      }
      const variants = await tx.integrationProviderVariants.findMany({ where: { provider_product_id: { in: products.map((item) => item.id) } }, select: { id: true, external_variant_id: true } });
      const variantIds = new Map(variants.map((item) => [item.external_variant_id, item.id]));
      let pricesCreated = 0; let pricesChanged = 0; let priceHistoryCreated = 0;
      for (const product of snapshot.products) {
        if (!positive(product.price)) continue;
        const variantId = variantIds.get(product.id);
        if (!variantId) throw new Error('BYShop variant staging is incomplete');
        const current = await tx.integrationProviderPrices.findFirst({ where: { provider_variant_id: variantId }, orderBy: [{ observed_at: 'desc' }, { created_at: 'desc' }] });
        const changed = !current || decimal(current.cost_numeric) !== decimal(product.price) || current.currency_code !== 'THB' || current.pricing_basis !== 'provider_reseller_total';
        if (!current) { await tx.integrationProviderPrices.create({ data: { provider_variant_id: variantId, currency_code: 'THB', cost_numeric: product.price, pricing_basis: 'provider_reseller_total', observed_at: observedAt } }); pricesCreated += 1; }
        else { await tx.integrationProviderPrices.update({ where: { id: current.id }, data: { cost_numeric: product.price, currency_code: 'THB', pricing_basis: 'provider_reseller_total', observed_at: observedAt } }); if (changed) pricesChanged += 1; }
        if (changed) { await tx.integrationProviderPriceHistory.create({ data: { provider_variant_id: variantId, currency_code: 'THB', cost_numeric: product.price, pricing_basis: 'provider_reseller_total', observed_at: observedAt, sync_run_id: run.id } }); priceHistoryCreated += 1; }
      }
      await tx.integrationProviderBalanceSnapshots.create({ data: { provider_account_id: providerAccountId, currency_code: 'THB', balance_numeric: snapshot.balance.money, observed_at: observedAt, source_run_id: run.id } });
      await tx.integrationProviderHealth.create({ data: { provider_account_id: providerAccountId, state: 'healthy', last_success_at: observedAt, latency_ms: snapshot.latencyMs } });
      await tx.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'succeeded', complete_snapshot: true, items_seen: snapshot.products.length, finished_at: observedAt } });
      return { inserted, updated, unchanged, missing: missing.length, provider_products: snapshot.products.length, provider_variants: variants.length, prices_created: pricesCreated, prices_changed: pricesChanged, price_history_created: priceHistoryCreated };
    }, { isolationLevel: 'Serializable', maxWait: 10_000, timeout: 120_000 });
    return { sync_run_id: run.id, ...result };
  } catch (error) {
    await prisma.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'failed', error_code: error instanceof Error ? error.name : 'sync_failed', finished_at: new Date() } }).catch(() => undefined);
    throw error;
  }
}

let app;
try {
  let prisma;
  if (!previewOnly) {
    const { AppModule } = await import('../dist/app.module.js');
    const { PrismaService } = await import('../dist/infrastructure/database/prisma.service.js');
    app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
    prisma = app.get(PrismaService);
  }
  const snapshot = await readSnapshot();
  const publicSummary = { provider: 'byshop', connection: 'direct_https', balance_status: snapshot.balance.status, balance_currency: 'THB', products: snapshot.products.length, categories: snapshot.categoryCount, detail_by_id: snapshot.detailMatches, category_filter: snapshot.categoryMatches, history: snapshot.history, credentials_exposed: false, purchase_enabled: false, publication_state: 'internal_draft' };
  if (previewOnly) console.log(JSON.stringify({ status: 'read_only_preview_complete', ...publicSummary, database_written: false }));
  else {
    const first = await persist(prisma, snapshot);
    let replay;
    if (verifyIdempotency) replay = await persist(prisma, await readSnapshot());
    console.log(JSON.stringify({ status: 'staging_sync_complete', ...publicSummary, first, ...(replay ? { replay } : {}), database_written: true }));
  }
} catch (error) {
  const code = error instanceof ProviderReadError ? error.code : 'byshop_sync_failed';
  console.log(JSON.stringify({ status: 'failed', provider: 'byshop', code, credentials_exposed: false, purchase_enabled: false }));
  process.exitCode = 1;
} finally {
  await app?.close();
}
