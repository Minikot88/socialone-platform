import { z } from 'zod';

const postgresUrl = z.string().url().refine((value) => {
  try {
    return ['postgres:', 'postgresql:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, 'Must be a standard PostgreSQL connection URL');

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
}).superRefine((environment, context) => {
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
