// The caller holds the parent product lock and advances its version in the same transaction.
export async function upsertOwnedDraftVariant(tx, { productId, sku, name, unitId }) {
  const prior = await tx.catalogProductVariants.findUnique({ where: { sku }, select: { product_id: true } });
  if (!prior) {
    // A concurrent insert must fail the unique constraint and roll back the transaction.
    return tx.catalogProductVariants.create({
      data: { product_id: productId, sku, name, unit_id: unitId, quantity: '1', fulfillment_mode: 'manual', status: 'inactive', sort_order: 0 },
      select: { id: true },
    });
  }
  if (prior.product_id !== productId) throw new Error('BYShop variant belongs to a different product');
  const changed = await tx.catalogProductVariants.updateMany({
    where: { sku, product_id: productId },
    data: { name, fulfillment_mode: 'manual', status: 'inactive' },
  });
  if (changed.count !== 1) throw new Error('BYShop variant ownership changed');
  const result = await tx.catalogProductVariants.findUnique({ where: { sku }, select: { id: true, product_id: true } });
  if (!result || result.product_id !== productId) throw new Error('BYShop variant ownership changed');
  return { id: result.id };
}

export function ownedVariantIds(variants, expected) {
  const bySku = new Map(variants.map(item => [item.sku, item]));
  const ids = new Map();
  for (const { sku, productId } of expected) {
    const variant = bySku.get(sku);
    if (!variant || variant.product_id !== productId) throw new Error('Canonical variant belongs to a different product');
    ids.set(sku, variant.id);
  }
  return ids;
}
