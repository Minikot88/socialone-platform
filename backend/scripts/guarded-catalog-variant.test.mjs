import assert from 'node:assert/strict';
import test from 'node:test';
import { ownedVariantIds, upsertOwnedDraftVariant } from './guarded-catalog-variant.mjs';

const input = { productId: 'product-a', sku: 'sku', name: 'Fixture', unitId: 'unit' };

test('a concurrent insert cannot turn a create into an update', async () => {
  const duplicate = new Error('unique conflict');
  const tx = { catalogProductVariants: {
    findUnique: async () => null,
    create: async () => { throw duplicate; },
    updateMany: async () => { throw new Error('unexpected update'); },
  } };
  await assert.rejects(upsertOwnedDraftVariant(tx, input), error => error === duplicate);
});

test('a changed owner aborts the update and foreign rows cannot be mapped', async () => {
  const tx = { catalogProductVariants: {
    findUnique: async () => ({ product_id: input.productId }),
    updateMany: async ({ where }) => {
      assert.deepEqual(where, { sku: input.sku, product_id: input.productId });
      return { count: 0 };
    },
  } };
  await assert.rejects(upsertOwnedDraftVariant(tx, input), /ownership changed/u);
  assert.throws(() => ownedVariantIds([{ id: 'foreign', sku: input.sku, product_id: 'product-b' }], [input]), /different product/u);
  assert.throws(() => ownedVariantIds([], [input]), /different product/u);
});

test('only an owned variant is returned', async () => {
  const tx = { catalogProductVariants: {
    findUnique: async () => ({ id: 'variant', product_id: input.productId }),
    updateMany: async () => ({ count: 1 }),
  } };
  assert.deepEqual(await upsertOwnedDraftVariant(tx, input), { id: 'variant' });
  assert.equal(ownedVariantIds([{ id: 'variant', sku: input.sku, product_id: input.productId }], [input]).get(input.sku), 'variant');
});
