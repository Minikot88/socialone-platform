import { describe, expect, it } from 'vitest';
import { DeliveryCodeCrypto } from '../digital/delivery-code-crypto.js';
import { encryptByshopDelivery, normalizeByshopHistoryState } from './byshop-delivery.js';

describe('BYShop secure delivery fixtures', () => {
  it('encrypts provider delivery info without returning plaintext', () => {
    const crypto = new DeliveryCodeCrypto(Buffer.alloc(32, 9).toString('base64url'), 'fixture-v1');
    const sealed = encryptByshopDelivery('email=user@example.test\npassword=secret', crypto);
    expect(sealed.ciphertext.toString('utf8')).not.toContain('secret');
    expect(sealed.fingerprintRef).toMatch(/^digital-code:fixture-v1:/u);
    expect(sealed.keyVersion).toBe('fixture-v1');
  });

  it('keeps reported or unresolved history in reconciliation review', () => {
    expect(normalizeByshopHistoryState({ report: 'wrong password', status_fix: 'pending' })).toBe('review_required');
    expect(normalizeByshopHistoryState({ report: '0', status_fix: 'completed' })).toBe('delivered');
  });
});
