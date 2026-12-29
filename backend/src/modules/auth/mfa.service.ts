import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { environmentSchema } from '../../config/environment.schema.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { encodeBase32, verifyTotp } from './totp.js';

@Injectable()
export class MfaService {
  private readonly key = Buffer.from(environmentSchema.parse(process.env).MFA_ENCRYPTION_KEY, 'base64url');
  private readonly previousKeyValue = environmentSchema.parse(process.env).MFA_ENCRYPTION_KEY_PREVIOUS;
  private readonly previousKey = this.previousKeyValue ? Buffer.from(this.previousKeyValue, 'base64url') : undefined;

  constructor(private readonly prisma: PrismaService) {
    if (this.key.length !== 32) throw new Error('MFA encryption key is invalid');
    if (this.previousKey && this.previousKey.length !== 32) throw new Error('Previous MFA encryption key is invalid');
  }

  private encrypt(secret: string): Buffer {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce);
    const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    return Buffer.concat([Buffer.from([1]), nonce, cipher.getAuthTag(), ciphertext]);
  }

  private decrypt(payload: Uint8Array): string {
    const data = Buffer.from(payload);
    if (data.length < 30 || data[0] !== 1) throw new Error('Unsupported MFA secret payload');
    const nonce = data.subarray(1, 13);
    const tag = data.subarray(13, 29);
    const decipher = createDecipheriv('aes-256-gcm', this.key, nonce);
    decipher.setAuthTag(tag);
    try { return Buffer.concat([decipher.update(data.subarray(29)), decipher.final()]).toString('utf8'); }
    catch (currentError) {
      if (!this.previousKey) throw currentError;
      const previousDecipher = createDecipheriv('aes-256-gcm', this.previousKey, nonce);
      previousDecipher.setAuthTag(tag);
      return Buffer.concat([previousDecipher.update(data.subarray(29)), previousDecipher.final()]).toString('utf8');
    }
  }

  async reencryptStoredSecrets(): Promise<number> {
    const methods = await this.prisma.identityMfaMethods.findMany({ where: { method_type: 'totp', secret_ciphertext: { not: null } }, select: { id: true, secret_ciphertext: true } });
    let updated = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const method of methods) {
        if (!method.secret_ciphertext) continue;
        const secret = this.decrypt(method.secret_ciphertext);
        await tx.identityMfaMethods.update({ where: { id: method.id }, data: { secret_ciphertext: Uint8Array.from(this.encrypt(secret)) } });
        updated += 1;
      }
    });
    return updated;
  }

  async enroll(userId: string, email: string) {
    const secret = encodeBase32(randomBytes(20));
    const method = await this.prisma.identityMfaMethods.create({ data: { user_id: userId, method_type: 'totp', label: 'Authenticator', secret_ciphertext: Uint8Array.from(this.encrypt(secret)) } });
    const issuer = 'SocialOne';
    const uri = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    return { methodId: method.id, secret, uri };
  }

  async confirmEnrollment(userId: string, methodId: string, code: string): Promise<string[]> {
    const method = await this.prisma.identityMfaMethods.findFirst({ where: { id: methodId, user_id: userId, method_type: 'totp', enabled_at: null } });
    if (!method?.secret_ciphertext || !verifyTotp(this.decrypt(method.secret_ciphertext), code)) throw new UnauthorizedException('MFA code is invalid');
    const recoveryCodes = Array.from({ length: 10 }, () => randomBytes(10).toString('hex'));
    await this.prisma.$transaction(async (tx) => {
      await tx.identityMfaMethods.update({ where: { id: method.id }, data: { enabled_at: new Date(), last_used_at: new Date() } });
      await tx.identityMfaRecoveryCodes.createMany({ data: await Promise.all(recoveryCodes.map(async (code) => ({ user_id: userId, code_hash: Uint8Array.from(Buffer.from(await argon2.hash(code, { type: argon2.argon2id }))) }))) });
      await tx.auditSecurityEvents.create({ data: { user_id: userId, event_type: 'auth.mfa_enabled', outcome: 'success', details_redacted: { method: 'totp', recovery_codes_issued: recoveryCodes.length } } });
    });
    return recoveryCodes;
  }

  async verify(userId: string, code: string): Promise<boolean> {
    const methods = await this.prisma.identityMfaMethods.findMany({ where: { user_id: userId, method_type: 'totp', enabled_at: { not: null }, secret_ciphertext: { not: null } } });
    for (const method of methods) {
      if (method.secret_ciphertext && verifyTotp(this.decrypt(method.secret_ciphertext), code)) {
        await this.prisma.identityMfaMethods.update({ where: { id: method.id }, data: { last_used_at: new Date() } });
        return true;
      }
    }
    const codes = await this.prisma.identityMfaRecoveryCodes.findMany({ where: { user_id: userId, consumed_at: null }, select: { id: true, code_hash: true } });
    for (const recovery of codes) {
      if (await argon2.verify(Buffer.from(recovery.code_hash).toString('utf8'), code)) {
        const consumed = await this.prisma.identityMfaRecoveryCodes.updateMany({ where: { id: recovery.id, consumed_at: null }, data: { consumed_at: new Date() } });
        if (consumed.count === 1) return true;
      }
    }
    return false;
  }

  async disable(userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.identityMfaMethods.updateMany({ where: { user_id: userId, method_type: 'totp', enabled_at: { not: null } }, data: { enabled_at: null } });
      await tx.identityMfaRecoveryCodes.updateMany({ where: { user_id: userId, consumed_at: null }, data: { consumed_at: new Date() } });
      await tx.identityUserSessions.updateMany({ where: { user_id: userId, revoked_at: null }, data: { revoked_at: new Date() } });
      await tx.auditSecurityEvents.create({ data: { user_id: userId, event_type: 'auth.mfa_disabled', outcome: 'success', details_redacted: { sessions_revoked: true } } });
    });
  }
}
