import { describe, expect, it } from 'vitest';
import { MarketplaceContactCrypto } from './contact-crypto.js';

describe('marketplace contact encryption', () => {
  it('encrypts contacts with authenticated randomized envelopes and round trips them', () => {
    const crypto = new MarketplaceContactCrypto(Buffer.alloc(32, 19).toString('base64url'), 'test-v1');
    const first = crypto.encrypt('https://discord.example.test/name');
    const second = crypto.encrypt('https://discord.example.test/name');
    expect(first.equals(second)).toBe(false);
    expect(first.toString('utf8')).not.toContain('discord.example.test');
    expect(crypto.decrypt(first)).toBe('https://discord.example.test/name');
  });

  it('rejects modified or unavailable-key-version envelopes', () => {
    const crypto = new MarketplaceContactCrypto(Buffer.alloc(32, 21).toString('base64url'), 'test-v1');
    const encrypted = crypto.encrypt('contact');
    encrypted[encrypted.length - 1] = encrypted[encrypted.length - 1]! ^ 1;
    expect(() => crypto.decrypt(encrypted)).toThrow();
    expect(() => new MarketplaceContactCrypto(Buffer.alloc(32, 21).toString('base64url'), 'test-v2').decrypt(crypto.encrypt('contact'))).toThrow();
  });
});
