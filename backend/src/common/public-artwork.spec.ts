import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectProductImages, publicProductImageQuery, shippedArtworkUrl } from './public-artwork.js';

describe('public product artwork', () => {
  it('projects only a shipped URL and never returns storage details', () => {
    const images = projectProductImages([{ asset_id: 'asset', alt_text: 'Artwork', is_primary: true, sort_order: 0,
      relatedAssetId: { id: 'asset', mime_type: 'image/webp', storage_key: 'private/bucket/socialone-market-games.webp',
        sha256: Buffer.from('f23aa6a7d01f6e9415febc1696c64e58cb69aa5727e089c62c33d2124a035bb0', 'hex') } }]);
    expect(images).toEqual([{ asset_id: 'asset', alt_text: 'Artwork', is_primary: true, sort_order: 0,
      artwork_url: '/v49/socialone-market-games.webp', relatedAssetId: { id: 'asset', mime_type: 'image/webp', artwork_url: '/v49/socialone-market-games.webp' } }]);
    expect(JSON.stringify(images)).not.toContain('private/');
  });

  it('returns no URL for unknown names or mismatched MIME and filters approval in the query', () => {
    expect(shippedArtworkUrl({ storage_key: 'private/unknown.webp', mime_type: 'image/webp', sha256: Buffer.alloc(32) })).toBeNull();
    expect(shippedArtworkUrl({ storage_key: 'socialone-market-games.webp', mime_type: 'text/html', sha256: Buffer.alloc(32) })).toBeNull();
    expect(projectProductImages([{ relatedAssetId: { id: 'asset', mime_type: 'image/webp',
      storage_key: 'socialone-market-games.webp', sha256: Buffer.alloc(32) } }])[0]?.artwork_url).toBeNull();
    expect(publicProductImageQuery.where.relatedAssetId).toEqual({
      scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: 'image/webp',
    });
  });

  it.each(['activity-rov-skin.webp', 'activity-esports-arena.webp', 'socialone-market-games.webp',
    'socialone-market-social.webp', 'socialone-hero-controller.webp', 'socialone-service-game-codes.webp'])(
    'matches the shipped bytes for %s', (name) => {
      const bytes = readFileSync(resolve(process.cwd(), '../frontend/public/v49', name));
      const sha256 = createHash('sha256').update(bytes).digest();
      const image = projectProductImages([{ relatedAssetId: { id: 'asset', mime_type: 'image/webp', storage_key: `private/${name}`, sha256 } }]);
      expect(image[0]?.artwork_url).toBe(`/v49/${name}`);
    },
  );
});
