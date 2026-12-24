import { z } from 'zod';

const postgresUrl = z.string().url().refine((value) => {
  try {
    return ['postgres:', 'postgresql:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, 'Must be a standard PostgreSQL connection URL');
const optionalString = z.preprocess((value) => value === '' ? undefined : value, z.string().min(1).optional());
const optionalPort = z.preprocess((value) => value === '' ? undefined : value, z.coerce.number().int().min(1).max(65535).optional());
const optionalEmail = z.preprocess((value) => value === '' ? undefined : value, z.string().email().optional());

export const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  HOST: z.string().ip().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  FRONTEND_ORIGIN: z.string().url().default('http://127.0.0.1:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: postgresUrl,
  DATABASE_SSL_MODE: z.enum(['disable', 'verify-full']).default('verify-full'),
  DATABASE_CA_CERT_PATH: z.string().optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(5).default(3),
  DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(5000),
  DATABASE_QUERY_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
  API_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10000).default(120),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3600000).default(60000),
  SMTP_HOST: optionalString,
  SMTP_PORT: optionalPort,
  SMTP_SECURE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  SMTP_USER: optionalString,
  SMTP_PASSWORD: optionalString,
  SMTP_FROM: optionalEmail,
  MFA_ENCRYPTION_KEY: z.string().regex(/^[A-Za-z0-9_-]{43}=?$/, 'MFA key must be 32-byte base64url'),
  MFA_ENCRYPTION_KEY_PREVIOUS: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u).optional()),
  DIGITAL_DELIVERY_IMPORT_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  DIGITAL_DELIVERY_ENCRYPTION_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u, 'Digital delivery key must be 32-byte base64url').optional()),
  DIGITAL_DELIVERY_ENCRYPTION_KEY_VERSION: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).default('v1'),
  MARKETPLACE_CONTACT_ENCRYPTION_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u, 'Marketplace contact key must be 32-byte base64url').optional()),
  MARKETPLACE_CONTACT_ENCRYPTION_KEY_VERSION: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).default('v1'),
  OWNER_BOOTSTRAP_TOKEN: optionalString,
  OWNER_BOOTSTRAP_EMAIL: optionalEmail,
  AUTH_GOOGLE_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  AUTH_FACEBOOK_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
}).superRefine((environment, context) => {
  if (Boolean(environment.OWNER_BOOTSTRAP_TOKEN) !== Boolean(environment.OWNER_BOOTSTRAP_EMAIL) || (environment.OWNER_BOOTSTRAP_TOKEN && environment.OWNER_BOOTSTRAP_TOKEN.length < 32)) {
    context.addIssue({ code: 'custom', path: ['OWNER_BOOTSTRAP_TOKEN'], message: 'Owner bootstrap requires a matching email and a high-entropy token' });
  }
  if (environment.DIGITAL_DELIVERY_ENCRYPTION_KEY === environment.MFA_ENCRYPTION_KEY || (environment.DIGITAL_DELIVERY_IMPORT_ENABLED && !environment.DIGITAL_DELIVERY_ENCRYPTION_KEY)) {
    context.addIssue({ code: 'custom', path: ['DIGITAL_DELIVERY_ENCRYPTION_KEY'], message: 'Encrypted stock import requires a separate digital delivery key' });
  }
  if (environment.MARKETPLACE_CONTACT_ENCRYPTION_KEY && (environment.MARKETPLACE_CONTACT_ENCRYPTION_KEY === environment.MFA_ENCRYPTION_KEY || environment.MARKETPLACE_CONTACT_ENCRYPTION_KEY === environment.DIGITAL_DELIVERY_ENCRYPTION_KEY)) {
    context.addIssue({ code: 'custom', path: ['MARKETPLACE_CONTACT_ENCRYPTION_KEY'], message: 'Marketplace contact encryption requires its own key' });
  }
  const smtpValues = [environment.SMTP_HOST, environment.SMTP_PORT, environment.SMTP_USER, environment.SMTP_PASSWORD, environment.SMTP_FROM];
  if (smtpValues.some((value) => value !== undefined) && smtpValues.some((value) => value === undefined)) {
    context.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'SMTP configuration must include host, port, user, password, and from address' });
  }
  const url = new URL(environment.DATABASE_URL);
  const username = decodeURIComponent(url.username);
  const developmentMasteradminException = username === 'masteradmin' && environment.NODE_ENV === 'development';
  if (username !== 'socialone_app' && !developmentMasteradminException) {
    context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'Runtime must use socialone_app; masteradmin is allowed only in development mode' });
  }

  const localHosts = new Set(['127.0.0.1', 'localhost', '::1', 'postgres']);
  if (!localHosts.has(url.hostname) && environment.DATABASE_SSL_MODE !== 'verify-full') {
    context.addIssue({ code: 'custom', path: ['DATABASE_SSL_MODE'], message: 'Remote databases require verify-full TLS' });
  }
  if (environment.DATABASE_SSL_MODE === 'verify-full' && !environment.DATABASE_CA_CERT_PATH) {
    context.addIssue({ code: 'custom', path: ['DATABASE_CA_CERT_PATH'], message: 'A CA certificate path is required for verify-full TLS' });
  }
  if (url.searchParams.has('sslmode') || url.searchParams.has('sslrootcert')) {
    context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'Runtime TLS is configured separately from DATABASE_URL' });
  }
});

export type AppEnvironment = z.infer<typeof environmentSchema>;
