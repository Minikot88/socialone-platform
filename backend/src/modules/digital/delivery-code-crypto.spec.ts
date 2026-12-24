import { describe, expect, it } from 'vitest';
import { DeliveryCodeCrypto, isDigitalStockImportEnabled } from './delivery-code-crypto.js';

describe('digital delivery code security', () => {
  it('encrypts code content with randomized ciphertext and stable keyed duplicate reference', () => {
    const crypto = new DeliveryCodeCrypto(Buffer.alloc(32, 17).toString('base64url'), 'test-v1');
    const first = crypto.encrypt('ABCD-1234-SECRET');
    const second = crypto.encrypt('ABCD-1234-SECRET');
    expect(first.ciphertext.toString('utf8')).not.toContain('ABCD-1234-SECRET');
    expect(first.ciphertext.equals(second.ciphertext)).toBe(false);
    expect(first.fingerprintRef).toBe(second.fingerprintRef);
    expect(first.keyVersion).toBe('test-v1');
  });

  it('keeps import disabled unless both explicit enablement and a key are present', () => {
    expect(isDigitalStockImportEnabled(false, true)).toBe(false);
    expect(isDigitalStockImportEnabled(true, false)).toBe(false);
    expect(isDigitalStockImportEnabled(true, true)).toBe(true);
  });
});
