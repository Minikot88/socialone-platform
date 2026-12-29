import assert from 'node:assert/strict';
import test from 'node:test';
import { assertScheduledCatalogWrite, isApprovedCatalogSchedulerTarget } from './scheduled-catalog-lease.mjs';

test('requires an exact explicitly approved Aiven hostname and verified development TLS', () => {
  const env = { NODE_ENV: 'development', DATABASE_SSL_MODE: 'verify-full', DATABASE_URL: 'postgresql://approved.aivencloud.com/socialone_db' };
  assert.equal(isApprovedCatalogSchedulerTarget(env, 'approved.aivencloud.com'), true);
  assert.equal(isApprovedCatalogSchedulerTarget(env, 'other.aivencloud.com'), false);
  assert.equal(isApprovedCatalogSchedulerTarget({ ...env, DATABASE_SSL_MODE: 'disable' }, 'approved.aivencloud.com'), false);
  assert.equal(isApprovedCatalogSchedulerTarget({ ...env, NODE_ENV: 'production' }, 'approved.aivencloud.com'), false);
  assert.equal(isApprovedCatalogSchedulerTarget({ ...env, DATABASE_URL: 'postgresql://approved.aivencloud.com/postgres' }, 'approved.aivencloud.com'), false);
  assert.equal(isApprovedCatalogSchedulerTarget({ ...env, DATABASE_URL: env.DATABASE_URL + '?schema=system' }, 'approved.aivencloud.com'), true);
  for (const option of ['?host=other.aivencloud.com', '?ssl=0', '?ssl=no-verify', '?%68ost=other.aivencloud.com', '?schema=system&schema=system', '#override']) {
    assert.equal(isApprovedCatalogSchedulerTarget({ ...env, DATABASE_URL: env.DATABASE_URL + option }, 'approved.aivencloud.com'), false);
  }
});

test('locks the matching schedule row and rejects writes if the lease is missing', async () => {
  const observed = [];
  const tx = { $queryRaw: async (parts, ...values) => { observed.push([parts.join('?'), values]); return []; } };
  await assert.rejects(assertScheduledCatalogWrite(tx, 'rexzy', 'candidate-lease'), { code: 'catalog_sync_lease_lost' });
  assert.deepEqual(observed[0][1], ['provider-catalog-rexzy', 'candidate-lease']);
  assert.match(observed[0][0], /clock_timestamp\(\)[\s\S]+FOR UPDATE/u);
});
