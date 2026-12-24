/* global process, console */
import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../dist/app.module.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';
import { Ads4uReadClient } from '../dist/modules/integration/ads4u-read-client.js';
import { RexzyReadClient } from '../dist/modules/integration/rexzy-read-client.js';
import { ProviderReadError } from '../dist/modules/integration/provider-contracts.js';

if (process.env.SOCIALONE_PROVIDER_CATALOG_IMPORT_APPROVED !== 'true') throw new Error('Provider catalog import requires the owner-approved local execution flag');
const verifyIdempotency = process.argv.includes('--verify-idempotency');
const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
const config = app.get(ConfigService);

function digest(payload) {
  return createHash('sha256').update(JSON.stringify(payload)).digest();
}

async function accountFor(providerCode) {
  const account = await prisma.integrationProviderAccounts.findFirst({
    where: { environment: 'production', account_code: 'development-read-only', read_enabled: true, live_order_enabled: false, relatedProviderId: { code: providerCode } },
    select: { id: true },
  });
  if (!account) throw new Error('Approved development read-only provider account is missing');
  return account.id;
}

async function persistSnapshot(providerCode, accountId, snapshot, details) {
  const run = await prisma.integrationProviderSyncRuns.create({ data: { provider_account_id: accountId, sync_type: 'catalog', status: 'running', complete_snapshot: false, items_seen: 0 } });
  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', `socialone-provider-catalog:${providerCode}:${accountId}`);
      const ids = snapshot.map((item) => item.external_product_id);
      const prior = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: accountId, external_product_id: { in: ids } }, select: { id: true, external_product_id: true } });
      const priorByExternalId = new Map(prior.map((row) => [row.external_product_id, row.id]));
      const creates = snapshot.filter((item) => !priorByExternalId.has(item.external_product_id));
      const updates = snapshot.filter((item) => priorByExternalId.has(item.external_product_id));
      for (let offset = 0; offset < creates.length; offset += 250) {
        const chunk = creates.slice(offset, offset + 250);
        await tx.integrationProviderProducts.createMany({ data: chunk.map((item) => ({ provider_account_id: accountId, external_product_id: item.external_product_id, name: item.name, source_payload_redacted: item.payload, sync_state: 'staged', last_seen_run_id: run.id })), skipDuplicates: true });
      }
      for (let offset = 0; offset < updates.length; offset += 250) {
        const chunk = updates.slice(offset, offset + 250).map(({ external_product_id, name, payload }) => ({ external_product_id, name, payload }));
        await tx.$executeRawUnsafe(
          `UPDATE integration.provider_products AS target
             SET name = incoming.name,
                 source_payload_redacted = incoming.payload,
                 sync_state = 'staged',
                 last_seen_run_id = $3::uuid,
                 updated_at = now()
            FROM jsonb_to_recordset($1::jsonb) AS incoming(external_product_id text, name text, payload jsonb)
           WHERE target.provider_account_id = $2::uuid
             AND target.external_product_id = incoming.external_product_id`,
          JSON.stringify(chunk), accountId, run.id,
        );
      }
      const syncItems = snapshot.map((item) => ({ sync_run_id: run.id, external_id: item.external_product_id, entity_type: 'provider_product', outcome: priorByExternalId.has(item.external_product_id) ? 'updated' : 'inserted', record_digest: digest(item.payload) }));
      for (let offset = 0; offset < syncItems.length; offset += 500) await tx.integrationProviderSyncItems.createMany({ data: syncItems.slice(offset, offset + 500), skipDuplicates: true });
      await tx.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'succeeded', complete_snapshot: true, items_seen: snapshot.length, finished_at: new Date() } });
      return { created: creates.length, updated: updates.length, provider_products: snapshot.length };
    }, { isolationLevel: 'Serializable', maxWait: 5000, timeout: 120000 });
    return { provider: providerCode, run_id: run.id, ...details, ...result, provider_variants_created: 0, provider_price_rows_created: 0, mappings_created: 0 };
  } catch (error) {
    await prisma.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'failed', complete_snapshot: false, error_code: error instanceof ProviderReadError ? error.code : 'catalog_sync_failed', finished_at: new Date() } }).catch(() => undefined);
    throw error;
  }
}

async function fetchRexzy() {
  const client = new RexzyReadClient(config);
  const products = [];
  let packageCount = 0;
  const currencies = new Set();
  for (const system of ['game-topup', 'mobile-topup', 'cash-card']) {
    const catalog = await client.products(system);
    if (catalog.currency) currencies.add(catalog.currency);
    for (const item of catalog.items) {
      const detail = await client.product(system, item.company_id);
      if (detail.company_id !== item.company_id) throw new Error('Rexzy product ID mismatch');
      const choices = (detail.choices ?? []).map((choice) => ({ amount: String(choice.amount), provider_cost: String(choice.price), description: choice.description ?? null }));
      packageCount += choices.length;
      products.push({ external_product_id: item.company_id, name: detail.name, payload: { system, company_id: item.company_id, name: detail.name, image_url: detail.image_url ?? null, currency: catalog.currency ?? null, package_identity_state: 'not_verified', availability: 'unknown', required_inputs: 'not_verified', canonical_mapping_state: 'not_mapped', packages: choices } });
    }
  }
  if (!products.length || currencies.size !== 1) throw new Error('Rexzy catalog completeness or currency validation failed');
  if (new Set(products.map((item) => item.external_product_id)).size !== products.length) throw new Error('Rexzy external product IDs collide across systems');
  return { products, details: { systems: 3, currency: [...currencies][0], product_count: products.length, package_count: packageCount, package_identity_state: 'not_verified', provider_costs_retained_as_exact_decimal_strings: true } };
}

async function fetchAds4u() {
  const services = await new Ads4uReadClient(config).services();
  if (!services.length) throw new Error('ADS4U service response is empty; refusing to treat it as a complete snapshot');
  const products = services.map((service) => {
    const externalId = String(service.service);
    return { external_product_id: externalId, name: service.name, payload: { provider_service_id: externalId, name: service.name, service_type: service.type, category: service.category, rate: String(service.rate), minimum: String(service.min), maximum: String(service.max), rate_currency: null, rate_unit: null, currency_state: 'not_verified', rate_unit_state: 'not_verified', required_inputs: 'not_verified', availability: 'unknown', refill: service.refill ?? null, cancel: service.cancel ?? null, publication_state: 'internal_unpublished' } };
  });
  if (new Set(products.map((item) => item.external_product_id)).size !== products.length) throw new Error('ADS4U service IDs are not unique');
  return { products, details: { service_count: products.length, category_count: new Set(services.map((item) => item.category)).size, rate_currency: 'not_verified', rate_unit: 'not_verified', required_inputs: 'not_verified', publication_state: 'internal_unpublished' } };
}

async function sync(providerCode, fetchSnapshot) {
  const accountId = await accountFor(providerCode);
  let snapshot;
  try {
    snapshot = await fetchSnapshot();
  } catch (error) {
    await prisma.integrationProviderSyncRuns.create({ data: { provider_account_id: accountId, sync_type: 'catalog', status: 'failed', complete_snapshot: false, items_seen: 0, error_code: error instanceof ProviderReadError ? error.code : 'catalog_sync_failed', finished_at: new Date() } }).catch(() => undefined);
    throw error;
  }
  const first = await persistSnapshot(providerCode, accountId, snapshot.products, snapshot.details);
  if (!verifyIdempotency) return first;
  const second = await persistSnapshot(providerCode, accountId, snapshot.products, snapshot.details);
  return { ...first, idempotency_replay: { created: second.created, updated: second.updated, provider_products: second.provider_products }, duplicate_provider_products_after_replay: second.created !== 0 };
}

try {
  const selectedArg = process.argv.find((arg) => arg.startsWith('--provider='))?.slice('--provider='.length) ?? 'all';
  const selected = selectedArg === 'all' ? ['rexzy', 'ads4u'] : [selectedArg];
  if (selected.some((provider) => !['rexzy', 'ads4u'].includes(provider))) throw new Error('Invalid provider selector');
  const results = [];
  for (const providerCode of selected) {
    try {
      const result = providerCode === 'rexzy' ? await sync('rexzy', fetchRexzy) : await sync('ads4u', fetchAds4u);
      results.push({ provider: providerCode, status: 'succeeded', ...result });
    } catch (error) {
      const diagnostic = error instanceof ProviderReadError ? error.code : typeof error?.code === 'string' ? error.code : error?.name === 'ZodError' ? 'invalid_provider_response' : 'catalog_sync_failed';
      results.push({ provider: providerCode, status: 'failed', code: diagnostic });
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify({ status: results.every((result) => result.status === 'succeeded') ? 'completed' : 'partial', live_purchase_enabled: false, catalog_rows_only: true, results }));
} finally {
  await app.close();
}
