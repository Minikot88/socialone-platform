/* global process, console */
import 'reflect-metadata';
import { withCatalogSyncLock } from './catalog-sync-lock.mjs';
import { catalogMetadata, publicCatalogImage } from './provider-catalog-metadata.mjs';
import { reconcileRexzySnapshot } from './reconcile-rexzy-snapshot.mjs';
import { assertScheduledCatalogWrite, withScheduledCatalogLease } from './scheduled-catalog-lease.mjs';
import { finalizeStagedRexzy, rexzyObservation, shouldRecordRexzyPrice } from './rexzy-observation.mjs';
import { createHash } from 'node:crypto';
import { fileURLToPath, URL } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from '../dist/app.module.js';
import { environmentSchema } from '../dist/config/environment.schema.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';
import { Ads4uReadClient } from '../dist/modules/integration/ads4u-read-client.js';
import { RexzyReadClient } from '../dist/modules/integration/rexzy-read-client.js';
import { createRexzyTransport } from '../dist/modules/integration/rexzy-transport.js';
import { ProviderReadError } from '../dist/modules/integration/provider-contracts.js';
import { clearRexzySyncCheckpoint, loadRexzySyncCheckpoint, rexzyCatalogFingerprint, saveRexzySyncCheckpoint } from '../dist/modules/integration/rexzy-sync-checkpoint.js';

if (process.env.SOCIALONE_PROVIDER_CATALOG_IMPORT_APPROVED !== 'true') throw new Error('Provider catalog import requires the owner-approved local execution flag');
const verifyIdempotency = process.argv.includes('--verify-idempotency');
const previewOnly = process.argv.includes('--preview');
const reconcilePreview = process.argv.includes('--reconcile-preview');
const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
const prisma = app.get(PrismaService);
const config = app.get(ConfigService);
const checkpointName = process.env.SOCIALONE_REXZY_CHECKPOINT_NAME ?? 'rexzy';
if (!/^[a-zA-Z0-9_-]{1,80}$/u.test(checkpointName)) throw new Error('Invalid checkpoint name');
const rexzyCheckpointPath = fileURLToPath(new URL(`../.local-cache/provider-sync/${checkpointName}.json`, import.meta.url));
const requestCounts = { rexzy: 0, ads4u: 0 };
const scheduledLease = process.env.SOCIALONE_CATALOG_SCHEDULER_LEASE_ID;
let assertCurrentLease;

const countRequests = (provider, transport) => (url, init) => {
  assertCurrentLease?.();
  requestCounts[provider]++;
  return transport(url, init);
};

function digest(payload) {
  return createHash('sha256').update(JSON.stringify(payload)).digest();
}

function catalogErrorCode(error) {
  if (error instanceof ProviderReadError) return error.code;
  if (typeof error?.code === 'string') return error.code;
  if (error instanceof Error && /transaction.*(?:closed|timeout|expired)/iu.test(error.message)) return 'database_transaction_timeout';
  if (error instanceof Error && /constraint/iu.test(error.message)) return 'database_constraint_failed';
  if (error?.name === 'ZodError') return 'invalid_provider_response';
  if (typeof error?.catalogStage === 'string') return `catalog_sync_failed_${error.catalogStage}`;
  return error instanceof Error ? `catalog_sync_failed_${error.name.toLowerCase()}` : 'catalog_sync_failed';
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

function classifySnapshot(existing, snapshot) {
  const existingById = new Map(existing.map((item) => [item.external_product_id, item]));
  const incomingById = new Map(snapshot.map((item) => [item.external_product_id, item]));
  const added = snapshot.filter((item) => !existingById.has(item.external_product_id));
  const removed = existing.filter((item) => !incomingById.has(item.external_product_id));
  const changed = snapshot.filter((item) => {
    const previous = existingById.get(item.external_product_id);
    return previous && (previous.name !== item.name || stableJson(previous.source_payload_redacted) !== stableJson(item.payload));
  });
  const changedIds = new Set(changed.map((item) => item.external_product_id));
  const unchanged = snapshot.filter((item) => existingById.has(item.external_product_id) && !changedIds.has(item.external_product_id));
  return { added, removed, changed, unchanged };
}

function decimalKey(value) {
  const source = String(value);
  if (!/^\d+(?:\.\d+)?$/u.test(source)) throw new Error('Provider decimal is invalid');
  const [whole, fraction = ''] = source.split('.');
  const canonicalFraction = fraction.replace(/0+$/u, '');
  return `${whole.replace(/^0+(?=\d)/u, '')}${canonicalFraction ? `.${canonicalFraction}` : ''}`;
}

function decimalIsPositive(value) {
  return /[1-9]/u.test(decimalKey(value));
}

function isProviderCostRepresentable(value) {
  const [whole, fraction = ''] = decimalKey(value).split('.');
  const wholeDigits = whole === '0' ? 0 : whole.length;
  return fraction.length <= 8 && wholeDigits + fraction.length <= 20 && wholeDigits <= 12;
}

function sameDecimal(left, right) {
  return decimalKey(left) === decimalKey(right);
}

function rexzyInputContract(system) {
  if (system === 'mobile-topup') return { state: 'verified', source: 'rexzy-mobile-order-contract', fields: [{ name: 'phone', type: 'string', required: true, pattern: '^0[0-9]{9}$' }] };
  if (system === 'game-topup') return { state: 'partial', source: 'rexzy-game-order-contract', fields: [{ name: 'account', type: 'string', required: true }, { name: 'server', type: 'string', required: 'per_product_unverified' }] };
  return { state: 'verified_no_extra_fields', source: 'rexzy-cash-card-order-contract', fields: [] };
}

async function syncRexzyPackageData(tx, accountId, runId, snapshot, stagedReplay = false) {
  const providerProducts = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: accountId, external_product_id: { in: snapshot.map((item) => item.external_product_id) } }, select: { id: true, external_product_id: true } });
  const productByExternalId = new Map(providerProducts.map((item) => [item.external_product_id, item.id]));
  const desiredVariants = [];
  for (const product of snapshot) {
    const providerProductId = productByExternalId.get(product.external_product_id);
    if (!providerProductId) throw new Error('Rexzy provider product persistence is incomplete');
    const amountKeys = new Set();
    for (const choice of product.payload.packages ?? []) {
      const amount = decimalKey(choice.amount);
      if (amountKeys.has(amount)) throw new Error('Rexzy package amount is ambiguous within a product');
      amountKeys.add(amount);
      const amountIsPositive = decimalIsPositive(choice.amount);
      const costIsPositive = decimalIsPositive(choice.provider_cost);
      const costIsRepresentable = isProviderCostRepresentable(choice.provider_cost);
      desiredVariants.push({
        provider_product_id: providerProductId,
        external_variant_id: amount,
        name: choice.description?.trim() || amount,
        // A listed, priced choice does not establish live stock or fulfillment availability.
        availability: amountIsPositive && costIsPositive && costIsRepresentable ? 'unknown' : 'unavailable',
        input_contract: rexzyInputContract(product.payload.system),
      });
    }
  }

  let variantsCreated = 0;
  for (let offset = 0; offset < desiredVariants.length; offset += 250) {
    const result = await tx.integrationProviderVariants.createMany({ data: desiredVariants.slice(offset, offset + 250), skipDuplicates: true });
    variantsCreated += result.count;
  }
  for (let offset = 0; offset < desiredVariants.length; offset += 250) {
    await tx.$executeRawUnsafe(
      `UPDATE integration.provider_variants AS target
          SET name = incoming.name,
              availability = incoming.availability,
              input_contract = incoming.input_contract,
              updated_at = now()
         FROM jsonb_to_recordset($1::jsonb) AS incoming(provider_product_id uuid, external_variant_id text, name text, availability text, input_contract jsonb)
        WHERE target.provider_product_id = incoming.provider_product_id
          AND target.external_variant_id = incoming.external_variant_id`,
      JSON.stringify(desiredVariants.slice(offset, offset + 250)),
    );
  }

  const variants = await tx.integrationProviderVariants.findMany({ where: { provider_product_id: { in: providerProducts.map((item) => item.id) } }, select: { id: true, provider_product_id: true, external_variant_id: true } });
  const variantIdByIdentity = new Map(variants.map((item) => [`${item.provider_product_id}\u0000${item.external_variant_id}`, item.id]));
  const desiredPrices = [];
  for (const product of snapshot) {
    const providerProductId = productByExternalId.get(product.external_product_id);
    for (const choice of product.payload.packages ?? []) {
      if (!decimalIsPositive(choice.amount) || !decimalIsPositive(choice.provider_cost) || !isProviderCostRepresentable(choice.provider_cost)) continue;
      const providerVariantId = variantIdByIdentity.get(`${providerProductId}\u0000${decimalKey(choice.amount)}`);
      if (!providerVariantId) throw new Error('Rexzy provider variant persistence is incomplete');
      desiredPrices.push({ provider_variant_id: providerVariantId, currency_code: 'THB', cost_numeric: String(choice.provider_cost),
        pricing_basis: 'provider_package_total', observed_at: product.observedAt });
    }
  }

  const existingPrices = await tx.integrationProviderPrices.findMany({ where: { provider_variant_id: { in: desiredPrices.map((item) => item.provider_variant_id) } }, orderBy: [{ observed_at: 'desc' }, { created_at: 'desc' }], select: { id: true, provider_variant_id: true, currency_code: true, cost_numeric: true, pricing_basis: true, observed_at: true } });
  const latestPriceByVariant = new Map();
  for (const item of existingPrices) if (!latestPriceByVariant.has(item.provider_variant_id)) latestPriceByVariant.set(item.provider_variant_id, item);
  const currentCreates = [];
  const currentUpdates = [];
  const historyCreates = [];
  for (const price of desiredPrices) {
    const current = latestPriceByVariant.get(price.provider_variant_id);
    const changed = !current || current.currency_code !== price.currency_code || current.pricing_basis !== price.pricing_basis || !sameDecimal(current.cost_numeric, price.cost_numeric);
    if (!shouldRecordRexzyPrice(current, price.observed_at, changed, stagedReplay)) continue;
    if (!current) currentCreates.push(price);
    else currentUpdates.push({ id: current.id, cost_numeric: price.cost_numeric, observed_at: price.observed_at });
    if (changed) historyCreates.push({ ...price, sync_run_id: runId });
  }
  for (let offset = 0; offset < currentCreates.length; offset += 500) await tx.integrationProviderPrices.createMany({ data: currentCreates.slice(offset, offset + 500), skipDuplicates: true });
  for (let offset = 0; offset < currentUpdates.length; offset += 250) {
    await tx.$executeRawUnsafe(
      `UPDATE integration.provider_prices AS target
          SET cost_numeric = incoming.cost_numeric::numeric,
              currency_code = 'THB',
              pricing_basis = 'provider_package_total',
              observed_at = incoming.observed_at::timestamptz,
              updated_at = now()
         FROM jsonb_to_recordset($1::jsonb) AS incoming(id uuid, cost_numeric text, observed_at text)
        WHERE target.id = incoming.id`,
      JSON.stringify(currentUpdates.slice(offset, offset + 250)),
    );
  }
  for (let offset = 0; offset < historyCreates.length; offset += 500) await tx.integrationProviderPriceHistory.createMany({ data: historyCreates.slice(offset, offset + 500), skipDuplicates: true });
  return { provider_variants_created: variantsCreated, provider_variants: desiredVariants.length, provider_prices_created: currentCreates.length, provider_price_history_created: historyCreates.length, provider_prices_refreshed: currentUpdates.length, unpriced_choices: desiredVariants.length - desiredPrices.length };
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
  let failureStage = 'transaction_start';
  try {
    const result = await prisma.$transaction(async (tx) => {
      failureStage = 'advisory_lock';
      await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', `socialone-provider-catalog:${providerCode}:${accountId}`);
      if (scheduledLease) {
        assertCurrentLease();
        await assertScheduledCatalogWrite(tx, providerCode, scheduledLease);
      }
      const ids = snapshot.map((item) => item.external_product_id);
      failureStage = 'load_existing';
      const prior = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: accountId, ...(providerCode === 'ads4u' ? {} : { external_product_id: { in: ids } }) }, select: { id: true, external_product_id: true, name: true, source_payload_redacted: true, sync_state: true } });
      failureStage = 'classify_snapshot';
      if (providerCode === 'ads4u' && prior.length >= 100 && snapshot.length < Math.floor(prior.length * 0.9)) throw new Error('ADS4U snapshot is materially smaller than staging; refusing lifecycle reconciliation');
      const { added: creates, removed, changed: updates, unchanged } = classifySnapshot(prior, snapshot);
      const priorByExternalId = new Map(prior.map((row) => [row.external_product_id, row]));
      for (let offset = 0; offset < creates.length; offset += 250) {
        failureStage = 'insert_products';
        const chunk = creates.slice(offset, offset + 250);
        await tx.integrationProviderProducts.createMany({ data: chunk.map((item) => ({ provider_account_id: accountId, external_product_id: item.external_product_id, name: item.name, source_payload_redacted: item.payload, sync_state: 'staged', last_seen_run_id: run.id })), skipDuplicates: true });
      }
      for (let offset = 0; offset < updates.length; offset += 250) {
        failureStage = 'update_products';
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
      for (let offset = 0; offset < unchanged.length; offset += 500) {
        failureStage = 'refresh_unchanged';
        const externalIds = unchanged.slice(offset, offset + 500).map((item) => item.external_product_id);
        await tx.integrationProviderProducts.updateMany({ where: { provider_account_id: accountId, external_product_id: { in: externalIds } }, data: { last_seen_run_id: run.id, sync_state: 'staged' } });
      }
      const updatedIds = new Set(updates.map((item) => item.external_product_id));
      const newlyUnavailable = removed.filter((item) => item.sync_state !== 'unavailable');
      failureStage = 'mark_unavailable';
      if (providerCode === 'ads4u' && removed.length) await tx.integrationProviderProducts.updateMany({ where: { provider_account_id: accountId, external_product_id: { in: removed.map((item) => item.external_product_id) } }, data: { sync_state: 'unavailable' } });
      const syncItems = [
        ...snapshot.map((item) => ({ sync_run_id: run.id, external_id: item.external_product_id, entity_type: 'provider_product', outcome: !priorByExternalId.has(item.external_product_id) ? 'inserted' : updatedIds.has(item.external_product_id) ? 'updated' : 'unchanged', record_digest: digest(item.payload) })),
        ...removed.map((item) => ({ sync_run_id: run.id, external_id: item.external_product_id, entity_type: 'provider_product', outcome: 'missing', record_digest: digest(item.source_payload_redacted) })),
      ];
      failureStage = 'record_sync_items';
      for (let offset = 0; offset < syncItems.length; offset += 500) await tx.integrationProviderSyncItems.createMany({ data: syncItems.slice(offset, offset + 500), skipDuplicates: true });
      failureStage = 'provider_details';
      const packageData = providerCode === 'rexzy' ? await syncRexzyPackageData(tx, accountId, run.id, snapshot) : { provider_variants_created: 0, provider_variants: 0, provider_prices_created: 0, provider_price_history_created: 0, provider_prices_refreshed: 0, unpriced_choices: 0 };
      const lifecycle = providerCode === 'rexzy' ? await reconcileRexzySnapshot(tx, accountId, snapshot) : undefined;
      failureStage = 'finalize_run';
      await tx.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'succeeded', complete_snapshot: true, items_seen: snapshot.length, finished_at: new Date() } });
      return { created: creates.length, updated: updates.length, unchanged: unchanged.length, removed: removed.length, newly_unavailable: newlyUnavailable.length, provider_products: snapshot.length, ...packageData, ...(lifecycle ? { lifecycle } : {}) };
    }, { isolationLevel: 'Serializable', maxWait: 5000, timeout: 120000 });
    return { provider: providerCode, run_id: run.id, ...details, ...result, mappings_created: 0 };
  } catch (error) {
    if (error instanceof Error && !('catalogStage' in error)) Object.assign(error, { catalogStage: failureStage });
    await prisma.integrationProviderSyncRuns.update({ where: { id: run.id }, data: { status: 'failed', complete_snapshot: false, error_code: catalogErrorCode(error), finished_at: new Date() } }).catch(() => undefined);
    throw error;
  }
}

async function fetchRexzy() {
  const transport = createRexzyTransport(config.get('REXZY_PROXY_ENABLED') ? config.get('REXZY_PROXY_URL') : undefined);
  const client = new RexzyReadClient(config, countRequests('rexzy', transport));
  const checkpoint = await loadRexzySyncCheckpoint(rexzyCheckpointPath);
  checkpoint.startedAt ??= Date.now();
  const products = [];
  let packageCount = 0;
  const currencies = new Set();
  for (const system of ['game-topup', 'mobile-topup', 'cash-card']) {
    const catalog = await client.products(system);
    if (catalog.currency) currencies.add(catalog.currency);
    const fingerprint = rexzyCatalogFingerprint(system, catalog.currency, catalog.items);
    let systemCheckpoint = checkpoint.catalogs[system];
    if (!systemCheckpoint || systemCheckpoint.fingerprint !== fingerprint) {
      systemCheckpoint = { fingerprint, currency: catalog.currency ?? null, products: {} };
      checkpoint.catalogs[system] = systemCheckpoint;
      await saveRexzySyncCheckpoint(rexzyCheckpointPath, checkpoint);
    }
    for (const item of catalog.items) {
      const matchesChoiceCount = (detail) => item.choices_count === undefined || (detail.choices?.length ?? 0) === item.choices_count;
      let detail = systemCheckpoint.products[item.company_id];
      if (!detail || detail.company_id !== item.company_id || typeof detail.name !== 'string' ||
          (detail.choices !== undefined && !Array.isArray(detail.choices)) || !matchesChoiceCount(detail)) {
        const response = await client.product(system, item.company_id);
        detail = { company_id: response.company_id, name: response.name, image_url: publicCatalogImage(response.image_url),
          choices: (response.choices ?? []).map(choice => {
            decimalKey(choice.amount);
            decimalKey(choice.price);
            const metadata = catalogMetadata(choice);
            return { amount: choice.amount, price: choice.price, description: metadata.description, provider_metadata: metadata };
          }), provider_metadata: catalogMetadata(response), observedAtMs: Date.now() };
        if (detail.company_id !== item.company_id) throw new Error('Rexzy product ID mismatch');
        if (!matchesChoiceCount(detail)) throw new ProviderReadError('invalid_response');
        systemCheckpoint.products[item.company_id] = detail;
        await saveRexzySyncCheckpoint(rexzyCheckpointPath, checkpoint);
      }
      const choices = (detail.choices ?? []).map((choice) => ({ amount: String(choice.amount), provider_cost: String(choice.price), description: choice.description ?? null,
        ...(choice.provider_metadata ? { provider_metadata: choice.provider_metadata } : {}) }));
      packageCount += choices.length;
      products.push({ external_product_id: item.company_id, name: detail.name, observedAt: rexzyObservation(detail, checkpoint.startedAt), payload: { system, company_id: item.company_id, name: detail.name, image_url: publicCatalogImage(detail.image_url), currency: catalog.currency ?? null, package_identity_state: 'verified_company_id_amount_composite', availability: 'listed_by_provider_at_sync', required_inputs: system === 'mobile-topup' ? 'verified_phone_string_10_digits_starting_0' : system === 'cash-card' ? 'verified_no_additional_order_input' : 'partially_verified_account_string_server_unverified', canonical_mapping_state: 'not_mapped', packages: choices,
        provider_metadata: detail.provider_metadata ?? catalogMetadata(detail), source_endpoint: `rexzy:${system}:product` } });
    }
  }
  if (!products.length || currencies.size !== 1 || [...currencies][0] !== 'THB') throw new Error('Rexzy catalog completeness or currency validation failed');
  if (new Set(products.map((item) => item.external_product_id)).size !== products.length) throw new Error('Rexzy external product IDs collide across systems');
  return { products, details: { systems: 3, currency: [...currencies][0], product_count: products.length, package_count: packageCount, package_identity_state: 'verified_company_id_amount_composite', provider_costs_retained_as_exact_decimal_strings: true } };
}

async function fetchAds4u() {
  const services = await new Ads4uReadClient(config, countRequests('ads4u', fetch)).services();
  if (!services.length) throw new Error('ADS4U service response is empty; refusing to treat it as a complete snapshot');
  const products = services.map((service) => {
    const externalId = String(service.service);
    return { external_product_id: externalId, name: service.name, payload: { provider_service_id: externalId, name: service.name, service_type: service.type, category: service.category, rate: String(service.rate), minimum: String(service.min), maximum: String(service.max), rate_currency: null, rate_unit: null, currency_state: 'not_verified', rate_unit_state: 'not_verified', required_inputs: 'not_verified', availability: 'unknown', refill: service.refill ?? null, cancel: service.cancel ?? null, publication_state: 'internal_unpublished', provider_metadata: catalogMetadata(service), source_endpoint: 'ads4u:services' } };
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
    await prisma.integrationProviderSyncRuns.create({ data: { provider_account_id: accountId, sync_type: 'catalog', status: 'failed', complete_snapshot: false, items_seen: 0, error_code: catalogErrorCode(error), finished_at: new Date() } }).catch(() => undefined);
    throw error;
  }
  const first = await persistSnapshot(providerCode, accountId, snapshot.products, snapshot.details);
  if (!verifyIdempotency) {
    if (providerCode === 'rexzy') await clearRexzySyncCheckpoint(rexzyCheckpointPath);
    return first;
  }
  const second = await persistSnapshot(providerCode, accountId, snapshot.products, snapshot.details);
  if (providerCode === 'rexzy') await clearRexzySyncCheckpoint(rexzyCheckpointPath);
  return { ...first, idempotency_replay: { created: second.created, updated: second.updated, unchanged: second.unchanged, provider_products: second.provider_products, provider_variants_created: second.provider_variants_created, provider_prices_created: second.provider_prices_created, provider_price_history_created: second.provider_price_history_created }, duplicate_provider_products_after_replay: second.created !== 0 || second.updated !== 0 || second.provider_variants_created !== 0 || second.provider_prices_created !== 0 };
}

async function runCatalogCommand(selectedArg) {
  if (reconcilePreview) {
    if (selectedArg !== 'ads4u') throw new Error('Reconciliation preview is available only for ADS4U');
    const accountId = await accountFor('ads4u');
    const snapshot = await fetchAds4u();
    const existing = await prisma.integrationProviderProducts.findMany({ where: { provider_account_id: accountId }, orderBy: { external_product_id: 'asc' }, select: { external_product_id: true, name: true, source_payload_redacted: true, sync_state: true } });
    if (existing.length >= 100 && snapshot.products.length < Math.floor(existing.length * 0.9)) throw new Error('ADS4U snapshot is materially smaller than staging; refusing reconciliation preview');
    const comparison = classifySnapshot(existing, snapshot.products);
    console.log(JSON.stringify({ status: 'reconciliation_preview_complete', provider: 'ads4u', connection: 'direct', database_written: false, snapshot_complete_candidate: true, staged: existing.length, incoming: snapshot.products.length, categories: snapshot.details.category_count, added: comparison.added.length, removed: comparison.removed.length, changed: comparison.changed.length, unchanged: comparison.unchanged.length, added_ids: comparison.added.map((item) => item.external_product_id), removed_ids: comparison.removed.map((item) => item.external_product_id), changed_ids: comparison.changed.map((item) => item.external_product_id), publication_state: 'internal_unpublished', live_purchase_enabled: false }));
  } else if (previewOnly) {
    if (!['rexzy', 'ads4u'].includes(selectedArg)) throw new Error('Read-only provider preview must explicitly select one provider');
    if (selectedArg === 'ads4u') {
      const client = new Ads4uReadClient(config);
      let balanceCheck;
      try {
        const balance = await client.balance();
        balanceCheck = { status: 'passed', currency: balance.currency };
      } catch (error) {
        balanceCheck = { status: 'failed', code: error instanceof ProviderReadError ? error.code : 'provider_read_failed' };
      }
      const snapshot = await fetchAds4u();
      console.log(JSON.stringify({ status: balanceCheck.status === 'passed' ? 'internal_read_preview_complete' : 'internal_read_preview_partial', provider: 'ads4u', connection: 'direct', balance_check: balanceCheck, services: snapshot.products.length, categories: snapshot.details.category_count, currency: 'not_verified', rate_unit: 'not_verified', publication_state: 'internal_unpublished', database_written: false, commercial_use_approved: false, live_purchase_enabled: false }));
    } else {
    const balanceClient = new RexzyReadClient(config);
    const balanceChecks = [];
    for (const system of ['game-topup', 'mobile-topup', 'cash-card']) {
      try {
        const result = await balanceClient.balance(system);
        balanceChecks.push({ system, status: 'passed', currency: result.currency });
      } catch (error) {
        balanceChecks.push({ system, status: 'failed', code: error instanceof ProviderReadError ? error.code : 'provider_read_failed' });
      }
    }
    const snapshot = await fetchRexzy();
    const choices = snapshot.products.flatMap((product) => product.payload.packages ?? []);
    const priced = choices.filter((choice) => decimalIsPositive(choice.amount) && decimalIsPositive(choice.provider_cost) && isProviderCostRepresentable(choice.provider_cost));
    console.log(JSON.stringify({ status: balanceChecks.every((item) => item.status === 'passed') ? 'read_only_preview_complete' : 'read_only_preview_partial', provider: 'rexzy', balance_checks: balanceChecks, systems: snapshot.details.systems, currency: snapshot.details.currency, provider_products: snapshot.products.length, package_choices: choices.length, provider_prices: priced.length, invalid_or_unavailable_choices: choices.length - priced.length, product_ids_unique: new Set(snapshot.products.map((item) => item.external_product_id)).size === snapshot.products.length, database_written: false, live_purchase_enabled: false }));
    }
  } else if (process.argv.includes('--finalize-staged-rexzy')) {
    const accountId = await accountFor('rexzy');
    const result = await finalizeStagedRexzy(prisma, accountId, syncRexzyPackageData);
    console.log(JSON.stringify({ status: 'staged_catalog_finalized', ...result, canonical_products_created: 0, mappings_created: 0, live_purchase_enabled: false }));
  } else {
  const selected = selectedArg === 'all' ? ['rexzy', 'ads4u'] : [selectedArg];
  if (selected.some((provider) => !['rexzy', 'ads4u'].includes(provider))) throw new Error('Invalid provider selector');
  const results = [];
  for (const providerCode of selected) {
    try {
      const result = providerCode === 'rexzy' ? await sync('rexzy', fetchRexzy) : await sync('ads4u', fetchAds4u);
      results.push({ provider: providerCode, status: 'succeeded', ...result, provider_requests: requestCounts[providerCode] });
    } catch (error) {
      const diagnostic = catalogErrorCode(error);
      results.push({ provider: providerCode, status: 'failed', code: diagnostic, provider_requests: requestCounts[providerCode] });
      process.exitCode = 1;
    }
  }
  console.log(JSON.stringify({ status: results.every((result) => result.status === 'succeeded') ? 'completed' : 'partial', live_purchase_enabled: false, catalog_rows_only: true, results }));
  }
}

try {
  const selected = process.argv.find(arg => arg.startsWith('--provider='))?.slice('--provider='.length) ?? 'all';
  const finalize = !previewOnly && !reconcilePreview && process.argv.includes('--finalize-staged-rexzy');
  const providers = finalize ? ['rexzy'] : selected === 'all' ? ['rexzy', 'ads4u'] : [selected];
  await withCatalogSyncLock(providers, async () => {
    if (!scheduledLease) return runCatalogCommand(selected);
    if (previewOnly || reconcilePreview || finalize || verifyIdempotency || providers.length !== 1) throw new Error('Scheduled catalog scope is invalid');
    return withScheduledCatalogLease(environmentSchema.parse(process.env), selected, scheduledLease, assertLease => {
      assertCurrentLease = assertLease;
      return runCatalogCommand(selected);
    });
  });
} catch (error) {
  if (error?.code !== 'catalog_sync_locked') throw error;
  console.log(JSON.stringify({ status: 'skipped', code: error.code, database_written: false }));
  process.exitCode = 1;
} finally {
  await app.close();
}
