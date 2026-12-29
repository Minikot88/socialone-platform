// Retain historical rows and mappings. Only a complete snapshot may mark rows unavailable.
function amountKey(value) {
  const text = String(value);
  if (!/^\d+(?:\.\d+)?$/u.test(text)) throw new Error('Invalid Rexzy package identity');
  const [whole, fraction = ''] = text.split('.');
  const tail = fraction.replace(/0+$/u, '');
  return whole.replace(/^0+(?=\d)/u, '') + (tail ? `.${tail}` : '');
}

export async function reconcileRexzySnapshot(tx, accountId, snapshot, { apply = true } = {}) {
  if (!snapshot.length || snapshot.some(row => !Array.isArray(row.payload?.packages))) throw new Error('Incomplete Rexzy snapshot');
  const incoming = new Map(snapshot.map(row => [row.external_product_id, new Set(row.payload.packages.map(item => amountKey(item.amount)))]));
  if (incoming.size !== snapshot.length || snapshot.some(row => incoming.get(row.external_product_id).size !== row.payload.packages.length)) {
    throw new Error('Duplicate Rexzy snapshot identity');
  }
  const products = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: accountId },
    select: { id: true, external_product_id: true, sync_state: true } });
  const activeProducts = products.filter(row => row.sync_state !== 'unavailable').length;
  if (activeProducts >= 10 && incoming.size < Math.floor(activeProducts * 0.9)) throw new Error('Rexzy snapshot materially smaller than staging');
  const missing = products.filter(row => !incoming.has(row.external_product_id));
  const missingIds = missing.map(row => row.id);
  const present = products.filter(row => incoming.has(row.external_product_id));
  const variants = await tx.integrationProviderVariants.findMany({ where: { provider_product_id: { in: products.map(row => row.id) } },
    select: { id: true, provider_product_id: true, external_variant_id: true, availability: true } });
  const byProduct = new Map(present.map(row => [row.id, incoming.get(row.external_product_id)]));
  const absentVariants = variants.filter(row => !byProduct.get(row.provider_product_id)?.has(row.external_variant_id));
  const activeVariants = variants.filter(row => row.availability !== 'unavailable').length;
  const activeMissing = absentVariants.filter(row => row.availability !== 'unavailable').length;
  if (activeVariants >= 100 && activeMissing > Math.ceil(activeVariants * 0.1)) throw new Error('Rexzy package snapshot materially smaller than staging');
  const changedProducts = missing.filter(row => row.sync_state !== 'unavailable').map(row => row.id);
  const changedVariants = absentVariants.filter(row => row.availability !== 'unavailable').map(row => row.id);
  // The legacy importer treated a listed price as availability. The Rexzy catalog
  // contract does not establish live stock; preserve that distinction on replay.
  const listedOnly = new Set(present.filter(row => {
    const payload = snapshot.find(item => item.external_product_id === row.external_product_id)?.payload;
    return payload?.availability === 'listed_by_provider_at_sync' &&
      !payload.provider_metadata?.availability && !payload.provider_metadata?.stock;
  }).map(row => row.id));
  const unknownVariants = variants.filter(row => listedOnly.has(row.provider_product_id) &&
    byProduct.get(row.provider_product_id)?.has(row.external_variant_id) && row.availability === 'available').map(row => row.id);
  if (apply && changedProducts.length) await tx.integrationProviderProducts.updateMany({ where: { id: { in: changedProducts } }, data: { sync_state: 'unavailable' } });
  if (apply && changedVariants.length) await tx.integrationProviderVariants.updateMany({ where: { id: { in: changedVariants } }, data: { availability: 'unavailable' } });
  if (apply && unknownVariants.length) await tx.integrationProviderVariants.updateMany({ where: { id: { in: unknownVariants }, availability: 'available' }, data: { availability: 'unknown' } });
  return { missing_products: missing.length, products_to_mark_unavailable: changedProducts.length,
    missing_variants: absentVariants.length, variants_to_mark_unavailable: changedVariants.length,
    listed_variants_with_unknown_stock: unknownVariants.length, applied: apply };
}
