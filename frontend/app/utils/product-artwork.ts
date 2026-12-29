// Only URLs projected by SocialOne for approved, bundled artwork are accepted.
const approved = new Set([
  '/v49/activity-rov-skin.webp',
  '/v49/activity-esports-arena.webp',
  '/v49/socialone-market-games.webp',
  '/v49/socialone-market-social.webp',
  '/v49/socialone-hero-controller.webp',
  '/v49/socialone-service-game-codes.webp',
])

export type ProductArtworkSource = {
  fromCatalogProductImagesProductId?: Array<{ artwork_url?: string | null; is_primary?: boolean }>
}

export function productArtwork(product?: ProductArtworkSource | null): string | undefined {
  const images = product?.fromCatalogProductImagesProductId ?? []
  const valid = images.filter(image => typeof image.artwork_url === 'string' && approved.has(image.artwork_url))
  const image = valid.find(item => item.is_primary) ?? valid[0]
  return image?.artwork_url ?? undefined
}
