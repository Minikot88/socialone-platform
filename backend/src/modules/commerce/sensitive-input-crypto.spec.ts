import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptSensitiveInput, encryptSensitiveInput } from './sensitive-input-crypto.js';

describe('sensitive input encryption', () => {
  const key = randomBytes(32).toString('base64url');
  it('round trips values with an authenticated, versioned envelope', () => {
    const encrypted = encryptSensitiveInput({ account: '00123' }, key, 'v1');
    expect(Buffer.from(encrypted).includes(Buffer.from('00123'))).toBe(false);
    expect(decryptSensitiveInput(encrypted, { current: { key, version: 'v1' } })).toEqual({ account: '00123' });
  });
  it('rejects tampering, a wrong key and malformed versions', () => {
    const encrypted = encryptSensitiveInput({ phone: '0812345678' }, key, 'v2');
    const tampered = Uint8Array.from(encrypted); tampered[tampered.length - 1] ^= 1;
    expect(() => decryptSensitiveInput(tampered, { current: { key, version: 'v2' } })).toThrow();
    expect(() => decryptSensitiveInput(encrypted, { current: { key: randomBytes(32).toString('base64url'), version: 'v2' } })).toThrow();
    expect(() => encryptSensitiveInput({}, key, 'invalid version')).toThrow();
  });
});
