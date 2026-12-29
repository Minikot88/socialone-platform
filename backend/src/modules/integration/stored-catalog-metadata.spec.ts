import { describe, expect, it } from 'vitest';
import { projectStoredCatalogMetadata } from './provider-category-normalization.js';

describe('stored catalog metadata projection', () => {
  it('projects only known fields and keeps unknown values null', () => {
    expect(projectStoredCatalogMetadata({ source_endpoint: 'rexzy:game-topup:product', provider_metadata: {
      description: 'Stored description', region: 'TH', api_key: 'private', password: 'private',
    } })).toMatchObject({ description: 'Stored description', region: 'TH', publisher: null, source_endpoint: 'rexzy:game-topup:product' });
    expect(JSON.stringify(projectStoredCatalogMetadata({ provider_metadata: { description: 'password: private' } }))).not.toContain('private');
  });
  it('supports existing BYShop description without exposing arbitrary fields', () => {
    expect(projectStoredCatalogMetadata({ product_info: 'Stored terms', token: 'private' }).description).toBe('Stored terms');
    expect(projectStoredCatalogMetadata(null).description).toBeNull();
  });
});
