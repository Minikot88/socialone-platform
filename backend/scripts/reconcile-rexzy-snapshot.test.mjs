import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcileRexzySnapshot } from './reconcile-rexzy-snapshot.mjs';

function fixture() {
  const calls = [];
  return { calls, tx: {
    integrationProviderProducts: {
      findMany: async () => [{ id: 'p1', external_product_id: 'a', sync_state: 'staged' }, { id: 'p2', external_product_id: 'b', sync_state: 'staged' }],
      updateMany: async value => { calls.push(value); },
    },
    integrationProviderVariants: {
      findMany: async () => [{ id: 'v1', provider_product_id: 'p1', external_variant_id: '1', availability: 'available' },
        { id: 'v2', provider_product_id: 'p1', external_variant_id: '2', availability: 'available' },
        { id: 'v3', provider_product_id: 'p2', external_variant_id: '3', availability: 'available' }],
      updateMany: async value => { calls.push(value); },
    },
  } };
}
test('marks only missing products and variants, preserving historical records', async () => {
  const { tx, calls } = fixture();
  const result = await reconcileRexzySnapshot(tx, 'account', [{ external_product_id: 'a', payload: { packages: [{ amount: '01.00' }] } }]);
  assert.equal(result.products_to_mark_unavailable, 1);
  assert.equal(result.variants_to_mark_unavailable, 2);
  assert.deepEqual(calls.map(call => call.where.id.in), [['p2'], ['v2', 'v3']]);
});
test('preview and incomplete or duplicate snapshots never write', async () => {
  const { tx, calls } = fixture();
  const row = { external_product_id: 'a', payload: { packages: [{ amount: '1' }] } };
  await reconcileRexzySnapshot(tx, 'account', [row], { apply: false });
  await assert.rejects(() => reconcileRexzySnapshot(tx, 'account', []));
  await assert.rejects(() => reconcileRexzySnapshot(tx, 'account', [row, row]));
  assert.deepEqual(calls, []);
});
test('listed prices do not establish live availability', async () => {
  const { tx, calls } = fixture();
  const result = await reconcileRexzySnapshot(tx, 'account', [{ external_product_id: 'a', payload: {
    availability: 'listed_by_provider_at_sync', packages: [{ amount: '1' }, { amount: '2' }],
  } }]);
  assert.equal(result.listed_variants_with_unknown_stock, 2);
  assert.deepEqual(calls.at(-1).data, { availability: 'unknown' });
  assert.deepEqual(calls.at(-1).where.id.in, ['v1', 'v2']);
});
