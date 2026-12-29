// Only shipped, approved artwork can be resolved without a media delivery service.
const shippedArtwork = new Set([
  'activity-rov-skin.webp', 'activity-esports-arena.webp', 'socialone-market-games.webp',
  'socialone-market-social.webp', 'socialone-hero-controller.webp', 'socialone-service-game-codes.webp',
]);

// Bind product delivery to the actual bundled bytes, not just a storage filename.
const shippedDigests: Record<string, string> = {
  'activity-rov-skin.webp': '31e7865590c0c0881980c81930ca42eb11b3446154fe4c5b4c3e6e6792f8100f',
  'activity-esports-arena.webp': '85cdeeae9937873706acf9b3973f9d00adc9b7291a8cb4d43544276758f987a2',
  'socialone-market-games.webp': 'f23aa6a7d01f6e9415febc1696c64e58cb69aa5727e089c62c33d2124a035bb0',
  'socialone-market-social.webp': 'e98587ce4d0eff9151a87a882388d50a60a261976e3a332ab8c8da11e90cedd5',
  'socialone-hero-controller.webp': 'b12f64795848598d714e846ca089b1014302c1b1d55258b741bbef4f55eb58ee',
  'socialone-service-game-codes.webp': '9b1738aaf7f07bf30f5927a3e93f3e5db75e398d5a3e37f174b7647e2fcfd0eb',
};

export const publicArtworkAssetSelect = { id: true, mime_type: true, storage_key: true, sha256: true } as const;
export const publicArtworkAssetWhere = { scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: 'image/webp' } as const;
export const bundledArtworkWhere = {
  ...publicArtworkAssetWhere,
  sha256: { in: Object.values(shippedDigests).map(digest => Buffer.from(digest, 'hex')) },
};
export const publicProductImageQuery = {
  where: { relatedAssetId: publicArtworkAssetWhere }, orderBy: { sort_order: 'asc' },
  select: { asset_id: true, alt_text: true, is_primary: true, sort_order: true, relatedAssetId: { select: publicArtworkAssetSelect } },
} as const;

export function shippedArtworkUrl(asset: { mime_type: string; storage_key: string; sha256: Uint8Array }) {
  const name = asset.storage_key.split('/').at(-1);
  return name && shippedArtwork.has(name) && asset.mime_type === 'image/webp' &&
    shippedDigests[name] === Buffer.from(asset.sha256).toString('hex') ? `/v49/${name}` : null;
}

export function projectProductImages<T extends { relatedAssetId: { id: string; mime_type: string; storage_key: string; sha256: Uint8Array } }>(images: T[] | undefined) {
  return (images ?? []).map(({ relatedAssetId, ...image }) => {
    const artwork_url = shippedArtworkUrl(relatedAssetId);
    return { ...image, artwork_url, relatedAssetId: { id: relatedAssetId.id, mime_type: relatedAssetId.mime_type, artwork_url } };
  });
}
