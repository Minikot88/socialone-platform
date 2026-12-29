import { describe, expect, it } from 'vitest';
import { projectPublicActivity } from './public-activity-assets.js';

describe('public activity artwork projection', () => {
  it('resolves shipped artwork and omits storage details and unrelated asset fields', () => {
    const result = projectPublicActivity({
      id: 'activity',
      fromContentActivityAssetsActivityId: [{
        usage: 'thumbnail', sort_order: 1,
        relatedAssetId: {
          id: 'asset', mime_type: 'image/webp',
          storage_key: 'private/fixture/activity-rov-skin.webp',
          sha256: Buffer.from('31e7865590c0c0881980c81930ca42eb11b3446154fe4c5b4c3e6e6792f8100f', 'hex'),
          internal_reference: 'not-public',
        },
      }],
    });
    expect(result).toEqual({
      id: 'activity',
      fromContentActivityAssetsActivityId: [{
        usage: 'thumbnail', sort_order: 1,
        relatedAssetId: { id: 'asset', mime_type: 'image/webp', artwork_url: '/v49/activity-rov-skin.webp' },
      }],
    });
    expect(JSON.stringify(result)).not.toContain('private/');
  });

  it.each([
    ['unknown.webp', 'image/webp'],
    ['activity-rov-skin.webp', 'application/octet-stream'],
    ['activity-rov-skin.webp', 'image/webp'],
    ['https://example.invalid/unknown.webp', 'image/webp'],
  ])('does not expose an unapproved delivery path for %s', (storage_key, mime_type) => {
    const result = projectPublicActivity({
      fromContentActivityAssetsActivityId: [{
        usage: 'banner', sort_order: 0, relatedAssetId: { id: 'asset', mime_type, storage_key, sha256: Buffer.alloc(32) },
      }],
    });
    expect(result.fromContentActivityAssetsActivityId[0]?.relatedAssetId.artwork_url).toBeNull();
    expect(JSON.stringify(result)).not.toContain(storage_key);
  });
});
