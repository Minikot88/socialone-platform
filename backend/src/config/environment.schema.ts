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
const optionalIp = z.preprocess((value) => value === '' ? undefined : value, z.string().ip().optional());
const optionalHttpsUrl = (host: string, path: string) => z.string().url().refine((value) => { const url = new URL(value); return url.protocol === 'https:' && url.hostname === host && url.pathname.replace(/\/$/u, '') === path && !url.username && !url.password && !url.search && !url.hash; }, `Must be an HTTPS URL on ${host}${path}`);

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
  REDIS_URL: optionalString,
  CATALOG_SYNC_CONTROL_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  WORKER_SCHEDULED_READS_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  WORKER_SCHEDULED_READS_PREFIX: z.string().regex(/^socialone-[a-z0-9-]{1,64}$/u).default('socialone-local-worker'),
  WORKER_LOCAL_HEALTH_INTERVAL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(300),
  WORKER_REXZY_BALANCE_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  WORKER_REXZY_BALANCE_INTERVAL_SECONDS: z.coerce.number().int().min(3600).max(86_400).default(21_600),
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
  DYNAMIC_INPUT_ENCRYPTION_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u, 'Dynamic input key must be 32-byte base64url').optional()),
  DYNAMIC_INPUT_ENCRYPTION_KEY_VERSION: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).default('v1'),
  DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u).optional()),
  DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).optional()),
  DIGITAL_DELIVERY_IMPORT_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  DIGITAL_DELIVERY_ENCRYPTION_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u, 'Digital delivery key must be 32-byte base64url').optional()),
  DIGITAL_DELIVERY_ENCRYPTION_KEY_VERSION: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).default('v1'),
  MARKETPLACE_CONTACT_ENCRYPTION_KEY: z.preprocess((value) => value === '' ? undefined : value, z.string().regex(/^[A-Za-z0-9_-]{43}=?$/u, 'Marketplace contact key must be 32-byte base64url').optional()),
  MARKETPLACE_CONTACT_ENCRYPTION_KEY_VERSION: z.string().regex(/^[A-Za-z0-9._-]{1,32}$/u).default('v1'),
  OWNER_BOOTSTRAP_TOKEN: optionalString,
  OWNER_BOOTSTRAP_EMAIL: optionalEmail,
  AUTH_GOOGLE_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  AUTH_FACEBOOK_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  LIVE_PURCHASE_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  CATALOG_PRICING_SCOPE_V2_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  CATALOG_PRICE_POLICY_APPROVED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  CATALOG_DISTRIBUTION_RIGHTS_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  REXZY_API_BASE_URL: optionalHttpsUrl('rexzy.app', '/api/v1').default('https://rexzy.app/api/v1'),
  REXZY_API_KEY: optionalString,
  REXZY_API_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  REXZY_PROXY_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  REXZY_PROXY_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().refine((value) => {
    const url = new URL(value);
    return url.protocol === 'socks5h:' && url.hostname === '127.0.0.1' && url.port === '1080' && !url.username && !url.password && ['', '/'].includes(url.pathname) && !url.search && !url.hash;
  }, 'Rexzy proxy must use the approved loopback SOCKS5 remote-DNS endpoint').optional()),
  REXZY_API_AUTH: z.literal('bearer').default('bearer'),
  REXZY_REQUESTS_PER_MINUTE: z.coerce.number().int().min(1).max(60).default(30),
  REXZY_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(15000),
  REXZY_READ_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(4).default(3),
  REXZY_READ_RETRY_BASE_DELAY_MS: z.coerce.number().int().min(0).max(10000).default(500),
  REXZY_READ_RETRY_MAX_DELAY_MS: z.coerce.number().int().min(500).max(30000).default(5000),
  REXZY_REGISTERED_IP: optionalIp,
  REXZY_HISTORY_READ_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  ADS4U_API_BASE_URL: optionalHttpsUrl('ads4u.co', '/api/v2').default('https://ads4u.co/api/v2'),
  ADS4U_API_KEY: optionalString,
  ADS4U_API_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  ADS4U_INTERNAL_CATALOG_READ_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  ADS4U_STATUS_READ_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  ADS4U_COMMERCIAL_API_USE_APPROVED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  BYSHOP_APIKEY: optionalString,
  BYSHOP_API_BASE_URL: optionalHttpsUrl('byshop.me', '/api').default('https://byshop.me/api'),
  BYSHOP_API_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  BYSHOP_HISTORY_READ_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  BYSHOP_LIVE_PURCHASE_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
}).superRefine((environment, context) => {
  if (Boolean(environment.OWNER_BOOTSTRAP_TOKEN) !== Boolean(environment.OWNER_BOOTSTRAP_EMAIL) || (environment.OWNER_BOOTSTRAP_TOKEN && environment.OWNER_BOOTSTRAP_TOKEN.length < 32)) {
    context.addIssue({ code: 'custom', path: ['OWNER_BOOTSTRAP_TOKEN'], message: 'Owner bootstrap requires a matching email and a high-entropy token' });
  }
  const encryptionKeys = [environment.MFA_ENCRYPTION_KEY, environment.MFA_ENCRYPTION_KEY_PREVIOUS, environment.DYNAMIC_INPUT_ENCRYPTION_KEY, environment.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS, environment.DIGITAL_DELIVERY_ENCRYPTION_KEY, environment.MARKETPLACE_CONTACT_ENCRYPTION_KEY].filter(Boolean);
  if (new Set(encryptionKeys).size !== encryptionKeys.length) {
    context.addIssue({ code: 'custom', path: ['DYNAMIC_INPUT_ENCRYPTION_KEY'], message: 'Each encryption purpose requires a distinct key' });
  }
  if (Boolean(environment.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS) !== Boolean(environment.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION) || environment.DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION === environment.DYNAMIC_INPUT_ENCRYPTION_KEY_VERSION) context.addIssue({ code: 'custom', path: ['DYNAMIC_INPUT_ENCRYPTION_KEY_PREVIOUS_VERSION'], message: 'Previous dynamic input key requires its own distinct version' });
  if (environment.DIGITAL_DELIVERY_IMPORT_ENABLED && !environment.DIGITAL_DELIVERY_ENCRYPTION_KEY) {
    context.addIssue({ code: 'custom', path: ['DIGITAL_DELIVERY_ENCRYPTION_KEY'], message: 'Encrypted stock import requires a separate digital delivery key' });
  }
  if (environment.REXZY_API_ENABLED && !environment.REXZY_API_KEY) context.addIssue({ code: 'custom', path: ['REXZY_API_KEY'], message: 'Rexzy read API cannot be enabled without a local API key' });
  if (environment.REXZY_API_ENABLED && !environment.REXZY_PROXY_ENABLED) context.addIssue({ code: 'custom', path: ['REXZY_PROXY_ENABLED'], message: 'Rexzy API requires the approved static-egress proxy; direct fallback is disabled' });
  if (environment.REXZY_PROXY_ENABLED && !environment.REXZY_PROXY_URL) context.addIssue({ code: 'custom', path: ['REXZY_PROXY_URL'], message: 'Rexzy proxy URL is required when proxy transport is enabled' });
  if (environment.WORKER_REXZY_BALANCE_ENABLED &&
    (!environment.WORKER_SCHEDULED_READS_ENABLED || environment.NODE_ENV === 'production' ||
      !environment.REXZY_API_ENABLED || !environment.REXZY_REGISTERED_IP)) {
    context.addIssue({ code: 'custom', path: ['WORKER_REXZY_BALANCE_ENABLED'], message: 'Scheduled Rexzy balance requires the local worker and Rexzy read configuration with a registered egress IP' });
  }
  if (environment.ADS4U_API_ENABLED && !environment.ADS4U_API_KEY) context.addIssue({ code: 'custom', path: ['ADS4U_API_KEY'], message: 'ADS4U read API cannot be enabled without a local API key' });
  if (environment.BYSHOP_API_ENABLED && !environment.BYSHOP_APIKEY) context.addIssue({ code: 'custom', path: ['BYSHOP_APIKEY'], message: 'BYShop read API cannot be enabled without a local API key' });
  if (environment.LIVE_PURCHASE_ENABLED) context.addIssue({ code: 'custom', path: ['LIVE_PURCHASE_ENABLED'], message: 'Live provider purchases are disabled in this development phase' });
  if (environment.BYSHOP_LIVE_PURCHASE_ENABLED) context.addIssue({ code: 'custom', path: ['BYSHOP_LIVE_PURCHASE_ENABLED'], message: 'BYShop live purchases are disabled in this development phase' });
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
