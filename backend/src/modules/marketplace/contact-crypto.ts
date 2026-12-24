import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const magic = Buffer.from('SOC1');

export class MarketplaceContactCrypto {
  private readonly key: Buffer;

  constructor(keyBase64Url: string, readonly keyVersion: string) {
    const key = Buffer.from(keyBase64Url, 'base64url');
    if (key.length !== 32) throw new Error('Marketplace contact key must be 32 bytes');
    this.key = Buffer.from(hkdfSync('sha256', key, 'socialone:marketplace:v1', 'listing-contact:aes-256-gcm', 32));
  }

  encrypt(value: string): Buffer {
    const version = Buffer.from(this.keyVersion, 'utf8');
    if (version.length < 1 || version.length > 32) throw new Error('Invalid marketplace contact key version');
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce);
    cipher.setAAD(Buffer.concat([magic, version]));
    const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return Buffer.concat([magic, Buffer.from([version.length]), version, nonce, cipher.getAuthTag(), ciphertext]);
  }

  decrypt(envelope: Buffer): string {
    if (envelope.length < 33 || !envelope.subarray(0, 4).equals(magic)) throw new Error('Invalid marketplace contact envelope');
    const versionLength = envelope[4]!;
    if (versionLength < 1 || versionLength > 32 || envelope.length < 33 + versionLength) throw new Error('Invalid marketplace contact envelope');
    const version = envelope.subarray(5, 5 + versionLength);
    if (version.toString('utf8') !== this.keyVersion) throw new Error('Marketplace contact key version is unavailable');
    const nonceStart = 5 + versionLength;
    const nonce = envelope.subarray(nonceStart, nonceStart + 12);
    const tag = envelope.subarray(nonceStart + 12, nonceStart + 28);
    const ciphertext = envelope.subarray(nonceStart + 28);
    const decipher = createDecipheriv('aes-256-gcm', this.key, nonce);
    decipher.setAAD(Buffer.concat([magic, version]));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  }
}
