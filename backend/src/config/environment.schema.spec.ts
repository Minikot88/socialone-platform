import { afterEach, describe, expect, it, vi } from 'vitest';
import { environmentSchema } from './environment.schema.js';

function validEnvironment() {
  return { NODE_ENV: 'development', DATABASE_URL: 'postgresql://masteradmin:test-only@127.0.0.1:5432/socialone_db', DATABASE_SSL_MODE: 'disable', MFA_ENCRYPTION_KEY: Buffer.alloc(32, 3).toString('base64url') };
}

describe('environment security validation', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('keeps external social login disabled and SMTP unconfigured by default', () => {
    const parsed = environmentSchema.parse(validEnvironment());
    expect(parsed.AUTH_GOOGLE_ENABLED).toBe(false);
    expect(parsed.AUTH_FACEBOOK_ENABLED).toBe(false);
    expect(parsed.SMTP_HOST).toBeUndefined();
  });

  it('rejects the development masteradmin exception in production', () => {
    expect(environmentSchema.safeParse({ ...validEnvironment(), NODE_ENV: 'production' }).success).toBe(false);
  });

  it('rejects partial SMTP configuration', () => {
    expect(environmentSchema.safeParse({ ...validEnvironment(), SMTP_HOST: 'smtp.example.test' }).success).toBe(false);
  });
});
