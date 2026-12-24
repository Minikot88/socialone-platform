import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const magic = Buffer.from('SODI');
const nonceLength = 12;
const tagLength = 16;

function keyBytes(encodedKey: string) {
  if (!/^[A-Za-z0-9_-]{43}=?$/u.test(encodedKey)) throw new Error('Sensitive input encryption key is invalid');
  const key = Buffer.from(encodedKey, 'base64url');
  if (key.length !== 32) throw new Error('Sensitive input encryption key is invalid');
  return key;
}

function aad(version: string) { return Buffer.from(`socialone:dynamic-input:${version}`, 'utf8'); }

export function encryptSensitiveInput(value: Record<string, unknown>, encodedKey: string, version: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9._-]{1,32}$/u.test(version)) throw new Error('Sensitive input key version is invalid');
  const versionBytes = Buffer.from(version, 'utf8');
  const nonce = randomBytes(nonceLength);
  const cipher = createCipheriv('aes-256-gcm', keyBytes(encodedKey), nonce);
  cipher.setAAD(aad(version));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return new Uint8Array(Buffer.concat([magic, Buffer.from([versionBytes.length]), versionBytes, nonce, cipher.getAuthTag(), ciphertext]));
}

export function decryptSensitiveInput(envelope: Uint8Array, keys: { current: { key: string; version: string }; previous?: { key: string; version: string } }): Record<string, unknown> {
  const bytes = Buffer.from(envelope);
  if (bytes.length < magic.length + 1 + nonceLength + tagLength || !bytes.subarray(0, magic.length).equals(magic)) throw new Error('Sensitive input ciphertext is invalid');
  const versionLength = bytes[magic.length]!;
  const versionStart = magic.length + 1;
  const nonceStart = versionStart + versionLength;
  const tagStart = nonceStart + nonceLength;
  if (versionLength < 1 || tagStart + tagLength > bytes.length) throw new Error('Sensitive input ciphertext is invalid');
  const version = bytes.subarray(versionStart, nonceStart).toString('utf8');
  if (!/^[A-Za-z0-9._-]{1,32}$/u.test(version)) throw new Error('Sensitive input ciphertext is invalid');
  const selectedKey = keys.current.version === version ? keys.current.key : keys.previous?.version === version ? keys.previous.key : undefined;
  if (!selectedKey) throw new Error('Sensitive input key version is unavailable');
  const decipher = createDecipheriv('aes-256-gcm', keyBytes(selectedKey), bytes.subarray(nonceStart, tagStart));
  decipher.setAAD(aad(version));
  decipher.setAuthTag(bytes.subarray(tagStart, tagStart + tagLength));
  const plaintext = Buffer.concat([decipher.update(bytes.subarray(tagStart + tagLength)), decipher.final()]).toString('utf8');
  const value: unknown = JSON.parse(plaintext);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Sensitive input ciphertext is invalid');
  return value as Record<string, unknown>;
}
