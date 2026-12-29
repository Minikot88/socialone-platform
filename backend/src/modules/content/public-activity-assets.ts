import { shippedArtworkUrl } from '../../common/public-artwork.js';

type ActivityAsset = {
  usage: string;
  sort_order: number;
  relatedAssetId: { id: string; mime_type: string; storage_key: string; sha256: Uint8Array };
};

export function projectPublicActivity<T extends { fromContentActivityAssetsActivityId: ActivityAsset[] }>(item: T) {
  const { fromContentActivityAssetsActivityId, ...activity } = item;
  return {
    ...activity,
    fromContentActivityAssetsActivityId: (fromContentActivityAssetsActivityId ?? []).map(({ usage, sort_order, relatedAssetId }) => {
      const artwork = shippedArtworkUrl(relatedAssetId);
      return { usage, sort_order, relatedAssetId: { id: relatedAssetId.id, mime_type: relatedAssetId.mime_type, artwork_url: artwork } };
    }),
  };
}
