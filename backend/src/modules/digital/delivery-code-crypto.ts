import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

export type EncryptedDeliveryCode = { ciphertext: Buffer; fingerprintRef: string; keyVersion: string };

export function isDigitalStockImportEnabled(flag: boolean, keyConfigured: boolean) { return flag && keyConfigured; }

export class DeliveryCodeCrypto {
  private readonly encryptionKey: Buffer;
  private readonly fingerprintKey: Buffer;

  constructor(keyBase64Url: string, readonly keyVersion: string) {
    const masterKey = Buffer.from(keyBase64Url, 'base64url');
    if (masterKey.length !== 32) throw new Error('Digital delivery key must be 32 bytes');
    this.encryptionKey = Buffer.from(hkdfSync('sha256', masterKey, 'socialone:digital-delivery:v1', 'aes-256-gcm', 32));
    this.fingerprintKey = Buffer.from(hkdfSync('sha256', masterKey, 'socialone:digital-delivery:v1', 'duplicate-fingerprint', 32));
  }

  encrypt(code: string): EncryptedDeliveryCode {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, nonce);
    const encrypted = Buffer.concat([cipher.update(code, 'utf8'), cipher.final()]);
    const ciphertext = Buffer.concat([nonce, cipher.getAuthTag(), encrypted]);
    const digest = createHmac('sha256', this.fingerprintKey).update(code, 'utf8').digest('hex');
    return { ciphertext, fingerprintRef: `digital-code:${this.keyVersion}:${digest}`, keyVersion: this.keyVersion };
  }

  decrypt(ciphertext: Uint8Array, keyVersion: string): string {
    if (keyVersion !== this.keyVersion || ciphertext.length <= 28) throw new Error('Invalid delivery code envelope');
    const decipher = createDecipheriv('aes-256-gcm', this.encryptionKey, ciphertext.subarray(0, 12));
    decipher.setAuthTag(ciphertext.subarray(12, 28));
    return Buffer.concat([decipher.update(ciphertext.subarray(28)), decipher.final()]).toString('utf8');
  }
}
