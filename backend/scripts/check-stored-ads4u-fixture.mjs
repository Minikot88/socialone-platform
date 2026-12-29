import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PrismaClient } from '../dist/generated/prisma/client.js';
import { AuditService } from '../dist/modules/audit/audit.service.js';
import { stageStoredAds4uDraft, storedAds4uOptions } from '../dist/modules/social/stored-ads4u-draft.js';
import { reviewStoredSocialMapping } from '../dist/modules/social/stored-mapping-review.js';
import { ads4uDraftSourceFingerprint } from '../dist/modules/integration/provider-category-normalization.js';
import { lockProviderMappingSource } from '../dist/modules/integration/provider-mapping-source-lock.js';

const url = new URL(process.env.SOCIALONE_FIXTURE_DATABASE_URL ?? '');
assert.equal(url.hostname, '127.0.0.1');
assert.match(url.pathname, /^\/socialone_fixture_[a-z0-9]+$/);
const require = createRequire(new URL('../package.json', import.meta.url));
const { PrismaPg } = require('@prisma/adapter-pg');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString(), ssl: false }) });
globalThis.fetch = () => { throw new Error('Outbound requests forbidden'); };
try {
  const [target] = await db.$queryRaw`SELECT current_database() AS name, host(inet_server_addr()) AS address`;
  assert.equal(target.name, url.pathname.slice(1));
  assert.equal(target.address, '127.0.0.1');
  const user = await db.identityUsers.create({ data: { email_normalized: 'fixture@example.invalid' } });
  await db.masterLanguages.create({ data: { locale: 'th-TH', name: 'Thai', native_name: 'ไทย' } });
  await db.masterCurrencies.create({ data: { code: 'THB', name: 'Thai baht', minor_unit: 2 } });
  const market = await db.catalogMarkets.create({ data: { code: 'SOCIAL_SERVICES', name: 'Social', locale: 'th-TH', currency_code: 'THB', active: false } });
  const brand = await db.masterBrands.create({ data: { code: 'fixture-platform', name: 'Fixture platform' } });
  const unit = await db.masterUnits.create({ data: { code: 'fixture-unit', name: 'Fixture unit' } });
  const provider = await db.integrationProviders.create({ data: { code: 'ads4u', name: 'Fixture', adapter_key: 'ads4u-read-only', status: 'read_only' } });
  const account = await db.integrationProviderAccounts.create({ data: { provider_id: provider.id, account_code: 'development-read-only', environment: 'production', read_enabled: true, status: 'active' } });
  const source = async (external) => db.integrationProviderProducts.create({ data: {
    provider_account_id: account.id, external_product_id: external, name: 'Fixture views', sync_state: 'staged',
    source_payload_redacted: { provider_service_id: external, category: 'Views', minimum: '10', maximum: '5000', refill: true, cancel: false },
  } });
  const first = await source('123');
  const body = { provider_product_id: first.id, source_fingerprint: ads4uDraftSourceFingerprint(first), market_id: market.id, platform_brand_id: brand.id, unit_id: unit.id,
    service_kind: 'views', quantity_step: 1, price_basis_quantity: 1000 };
  const audit = new AuditService(db);
  const options = await storedAds4uOptions(db, {});
  assert.equal(options.market.id, market.id);
  const results = await Promise.allSettled([stageStoredAds4uDraft(db, audit, body, user.id), stageStoredAds4uDraft(db, audit, body, user.id)]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(results.filter(result => result.status === 'rejected' && result.reason.getStatus?.() === 409).length, 1);
  const receipt = results.find(result => result.status === 'fulfilled').value;
  assert.equal((await db.catalogProducts.findUnique({ where: { id: receipt.product_id } })).status, 'draft');
  assert.equal((await db.catalogProductVariants.findUnique({ where: { id: receipt.variant_id } })).status, 'inactive');
  assert.equal((await db.integrationProviderMappings.findUnique({ where: { id: receipt.mapping_id } })).active, false);
  assert.equal(await db.catalogPrices.count(), 0);
  assert.equal(await db.auditEvents.count(), 1);
  const second = await source('124');
  await assert.rejects(stageStoredAds4uDraft(db, { record: async () => { throw new Error('audit failure'); } }, {
    ...body, provider_product_id: second.id, source_fingerprint: ads4uDraftSourceFingerprint(second),
  }, user.id), /audit failure/);
  assert.equal(await db.catalogProducts.count(), 1);
  assert.equal(await db.integrationProviderVariants.count(), 1);
  const review = { expected_verification_state: 'pending', verification_state: 'verified', region_match: 'exact', input_match: 'compatible' };
  await assert.rejects(reviewStoredSocialMapping(db, { record: async () => { throw new Error('review audit failure'); } }, receipt.mapping_id, review, user.id), /review audit failure/);
  assert.equal((await db.integrationProviderMappings.findUnique({ where: { id: receipt.mapping_id } })).verification_state, 'pending');
  const reviews = await Promise.allSettled([reviewStoredSocialMapping(db, audit, receipt.mapping_id, review, user.id),
    reviewStoredSocialMapping(db, audit, receipt.mapping_id, review, user.id)]);
  assert.equal(reviews.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(reviews.filter(result => result.status === 'rejected' && result.reason.getStatus?.() === 409).length, 1);
  const mapping = await db.integrationProviderMappings.findUnique({ where: { id: receipt.mapping_id } });
  assert.equal(mapping.verification_state, 'verified');
  assert.equal(mapping.active, false);
  assert.equal((await db.catalogProducts.findUnique({ where: { id: receipt.product_id } })).row_version, 2);
  assert.equal(await db.catalogPrices.count(), 0);
  const mappedSource = await source('125');
  const mappedVariant = await db.integrationProviderVariants.create({ data: {
    provider_product_id: mappedSource.id, external_variant_id: '125', name: 'Already mapped', availability: 'unknown',
  } });
  await db.integrationProviderMappings.create({ data: {
    internal_variant_id: receipt.variant_id, provider_variant_id: mappedVariant.id,
    verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false,
  } });
  await assert.rejects(stageStoredAds4uDraft(db, audit, { ...body, provider_product_id: mappedSource.id,
    source_fingerprint: ads4uDraftSourceFingerprint(mappedSource) }, user.id), /already has a catalog mapping/);
  assert.equal(await db.catalogProducts.count(), 1);
  const raceSource = await source('126');
  const raceVariant = await db.integrationProviderVariants.create({ data: {
    provider_product_id: raceSource.id, external_variant_id: '126', name: 'Race', availability: 'unknown',
  } });
  const race = await Promise.allSettled([
    stageStoredAds4uDraft(db, audit, { ...body, provider_product_id: raceSource.id,
      source_fingerprint: ads4uDraftSourceFingerprint(raceSource) }, user.id),
    db.$transaction(async tx => {
      await lockProviderMappingSource(tx, raceVariant.id);
      return tx.integrationProviderMappings.create({ data: { internal_variant_id: receipt.variant_id,
        provider_variant_id: raceVariant.id, verification_state: 'pending', region_match: 'unknown', input_match: 'unknown', active: false } });
    }),
  ]);
  assert.equal(race.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(race.filter(result => result.status === 'rejected' && result.reason.getStatus?.() === 409).length, 1);
  assert.equal(await db.integrationProviderMappings.count({ where: { provider_variant_id: raceVariant.id } }), 1);
  console.log('PASS: isolated PostgreSQL staging/review, concurrency, audit rollback, inactive mapping and no prices');
} finally {
  await db.$disconnect();
}
