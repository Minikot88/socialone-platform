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

  it('bounds Rexzy read timeout, retries and backoff configuration', () => {
    const parsed = environmentSchema.parse(validEnvironment());
    expect(parsed.REXZY_REQUEST_TIMEOUT_MS).toBe(15000);
    expect(parsed.REXZY_READ_MAX_ATTEMPTS).toBe(3);
    expect(parsed.REXZY_READ_RETRY_BASE_DELAY_MS).toBe(500);
    expect(parsed.REXZY_READ_RETRY_MAX_DELAY_MS).toBe(5000);
    expect(environmentSchema.safeParse({ ...validEnvironment(), REXZY_READ_MAX_ATTEMPTS: '5' }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...validEnvironment(), REXZY_REQUEST_TIMEOUT_MS: '70000' }).success).toBe(false);
  });

  it('keeps both worker switches off and bounds the local and provider cadences', () => {
    const parsed = environmentSchema.parse(validEnvironment());
    expect(parsed.WORKER_SCHEDULED_READS_ENABLED).toBe(false);
    expect(parsed.WORKER_REXZY_BALANCE_ENABLED).toBe(false);
    expect(parsed.WORKER_LOCAL_HEALTH_INTERVAL_SECONDS).toBe(300);
    expect(parsed.WORKER_REXZY_BALANCE_INTERVAL_SECONDS).toBe(21_600);
    expect(environmentSchema.safeParse({ ...validEnvironment(), WORKER_LOCAL_HEALTH_INTERVAL_SECONDS: '59' }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...validEnvironment(), WORKER_REXZY_BALANCE_INTERVAL_SECONDS: '3599' }).success).toBe(false);
  });

  it('requires the local worker and complete Rexzy egress settings for a scheduled balance read', () => {
    const base = { ...validEnvironment(), WORKER_REXZY_BALANCE_ENABLED: 'true' };
    expect(environmentSchema.safeParse(base).success).toBe(false);
    const enabled = {
      ...base,
      WORKER_SCHEDULED_READS_ENABLED: 'true',
      REXZY_API_ENABLED: 'true',
      REXZY_API_KEY: 'test-only',
      REXZY_PROXY_ENABLED: 'true',
      REXZY_PROXY_URL: 'socks5h://127.0.0.1:1080',
    };
    expect(environmentSchema.safeParse(enabled).success).toBe(false);
    expect(environmentSchema.safeParse({ ...enabled, REXZY_REGISTERED_IP: '192.0.2.1' }).success).toBe(true);
  });

  it('requires the approved loopback SOCKS5 remote-DNS proxy whenever Rexzy reads are enabled', () => {
    const rexzyEnabled = { ...validEnvironment(), REXZY_API_ENABLED: 'true', REXZY_API_KEY: 'present' };
    expect(environmentSchema.safeParse(rexzyEnabled).success).toBe(false);
    expect(environmentSchema.safeParse({ ...rexzyEnabled, REXZY_PROXY_ENABLED: 'true' }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...rexzyEnabled, REXZY_PROXY_ENABLED: 'true', REXZY_PROXY_URL: 'socks5h://127.0.0.1:1080' }).success).toBe(true);
    expect(environmentSchema.safeParse({ ...rexzyEnabled, REXZY_PROXY_ENABLED: 'true', REXZY_PROXY_URL: 'socks5://127.0.0.1:1080' }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...rexzyEnabled, REXZY_PROXY_ENABLED: 'true', REXZY_PROXY_URL: 'socks5h://0.0.0.0:1080' }).success).toBe(false);
  });

  it('rejects the development masteradmin exception in production', () => {
    expect(environmentSchema.safeParse({ ...validEnvironment(), NODE_ENV: 'production' }).success).toBe(false);
  });

  it('rejects partial SMTP configuration', () => {
    expect(environmentSchema.safeParse({ ...validEnvironment(), SMTP_HOST: 'smtp.example.test' }).success).toBe(false);
  });

  it('requires the digital stock encryption key to be separate from MFA and explicit', () => {
    const key = Buffer.alloc(32, 5).toString('base64url');
    expect(environmentSchema.safeParse({ ...validEnvironment(), DIGITAL_DELIVERY_IMPORT_ENABLED: 'true' }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...validEnvironment(), DIGITAL_DELIVERY_IMPORT_ENABLED: 'true', DIGITAL_DELIVERY_ENCRYPTION_KEY: key }).success).toBe(true);
    expect(environmentSchema.safeParse({ ...validEnvironment(), DIGITAL_DELIVERY_IMPORT_ENABLED: 'true', DIGITAL_DELIVERY_ENCRYPTION_KEY: validEnvironment().MFA_ENCRYPTION_KEY }).success).toBe(false);
  });

  it('accepts optional marketplace contact encryption only with a distinct key', () => {
    const key = Buffer.alloc(32, 7).toString('base64url');
    expect(environmentSchema.safeParse({ ...validEnvironment(), MARKETPLACE_CONTACT_ENCRYPTION_KEY: key }).success).toBe(true);
    expect(environmentSchema.safeParse({ ...validEnvironment(), MARKETPLACE_CONTACT_ENCRYPTION_KEY: validEnvironment().MFA_ENCRYPTION_KEY }).success).toBe(false);
  });

  it('requires a distinct key for dynamic sensitive inputs and keeps live purchases disabled', () => {
    const key = Buffer.alloc(32, 11).toString('base64url');
    expect(environmentSchema.safeParse({ ...validEnvironment(), DYNAMIC_INPUT_ENCRYPTION_KEY: key }).success).toBe(true);
    expect(environmentSchema.safeParse({ ...validEnvironment(), DYNAMIC_INPUT_ENCRYPTION_KEY: validEnvironment().MFA_ENCRYPTION_KEY }).success).toBe(false);
    expect(environmentSchema.safeParse({ ...validEnvironment(), LIVE_PURCHASE_ENABLED: 'true' }).success).toBe(false);
    expect(environmentSchema.safeParse(validEnvironment()).data?.BYSHOP_LIVE_PURCHASE_ENABLED).toBe(false);
    expect(environmentSchema.safeParse({ ...validEnvironment(), BYSHOP_LIVE_PURCHASE_ENABLED: 'true' }).success).toBe(false);
  });
});
