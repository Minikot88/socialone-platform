import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogMetadata, publicCatalogImage } from './provider-catalog-metadata.mjs';

test('retains documented metadata while excluding credentials and unknown fields', () => {
  assert.deepEqual(catalogMetadata({ description: 'Game', region: 'TH', api_key: 'private',
    password: 'private', arbitrary: 'private', required_inputs: [{ field_key: 'uid', required: true, token: 'private' }] }),
  { description: 'Game', region: 'TH', required_inputs: [{ field_key: 'uid', required: true }] });
});

test('rejects secret-like text, signed URLs, oversized values and insecure images', () => {
  assert.deepEqual(catalogMetadata({ description: 'password: private', image_url: 'https://example.com/a?token=private',
    terms: 'x'.repeat(4097) }), {});
  assert.equal(publicCatalogImage('http://example.com/a.png'), null);
  assert.equal(publicCatalogImage('https://user:pass@example.com/a.png'), null);
  assert.equal(publicCatalogImage('https://example.com/a.png'), 'https://example.com/a.png');
});
