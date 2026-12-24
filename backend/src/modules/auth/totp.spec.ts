import { describe, expect, it } from 'vitest';
import { currentTotp, encodeBase32, verifyTotp } from './totp.js';

describe('TOTP', () => {
  it('matches the RFC 6238 SHA-1 vector at 59 seconds', () => {
    const secret = encodeBase32(Buffer.from('12345678901234567890', 'ascii'));
    expect(currentTotp(secret, 59_000)).toBe('287082');
    expect(verifyTotp(secret, '287082', 59_000)).toBe(true);
    expect(verifyTotp(secret, '000000', 59_000)).toBe(false);
  });
});
