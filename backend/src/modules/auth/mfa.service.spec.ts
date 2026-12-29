import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MfaService } from './mfa.service.js';
import { currentTotp } from './totp.js';
import argon2 from 'argon2';

describe('MfaService', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('DATABASE_URL', 'postgresql://masteradmin:test-only@127.0.0.1:5432/socialone_db');
    vi.stubEnv('DATABASE_SSL_MODE', 'disable');
    vi.stubEnv('MFA_ENCRYPTION_KEY', Buffer.alloc(32, 7).toString('base64url'));
    vi.stubEnv('MFA_ENCRYPTION_KEY_PREVIOUS', '');
  });

  it('stores an encrypted TOTP secret and issues single-display recovery codes on confirmation', async () => {
    let savedCiphertext: Uint8Array | undefined;
    const tx = {
      identityMfaMethods: { update: vi.fn().mockResolvedValue({}) },
      identityMfaRecoveryCodes: { createMany: vi.fn().mockResolvedValue({ count: 10 }) },
      auditSecurityEvents: { create: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      identityMfaMethods: {
        create: vi.fn(async ({ data }: { data: { secret_ciphertext: Uint8Array } }) => { savedCiphertext = data.secret_ciphertext; return { id: 'method-id' }; }),
        findFirst: vi.fn(async () => ({ id: 'method-id', secret_ciphertext: savedCiphertext, enabled_at: null })),
      },
      $transaction: vi.fn(async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx)),
    };
    const service = new MfaService(prisma as never);
    const enrolled = await service.enroll('user-id', 'user@example.test');
    expect(savedCiphertext).toBeDefined();
    expect(Buffer.from(savedCiphertext!).toString('utf8')).not.toContain(enrolled.secret);
    const codes = await service.confirmEnrollment('user-id', enrolled.methodId, currentTotp(enrolled.secret));
    expect(codes).toHaveLength(10);
    expect(tx.identityMfaRecoveryCodes.createMany).toHaveBeenCalledOnce();
    vi.unstubAllEnvs();
  });

  it('consumes a matching Prisma Bytes recovery code only once', async () => {
    const recoveryHash = await argon2.hash('recovery-code-once', { type: argon2.argon2id });
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const prisma = {
      identityMfaMethods: { findMany: vi.fn().mockResolvedValue([]) },
      identityMfaRecoveryCodes: { findMany: vi.fn().mockResolvedValue([{ id: 'recovery-id', code_hash: Uint8Array.from(Buffer.from(recoveryHash, 'utf8')) }]), updateMany },
    };
    const service = new MfaService(prisma as never);
    await expect(service.verify('user-id', 'recovery-code-once')).resolves.toBe(true);
    await expect(service.verify('user-id', 'incorrect-code')).resolves.toBe(false);
    expect(updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: 'recovery-id', consumed_at: null },
      data: { consumed_at: expect.any(Date) },
    });
    await expect(service.verify('user-id', 'recovery-code-once')).resolves.toBe(false);
    expect(updateMany).toHaveBeenCalledTimes(2);
    vi.unstubAllEnvs();
  });
});
