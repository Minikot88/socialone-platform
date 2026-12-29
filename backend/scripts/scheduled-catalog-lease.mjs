import { readFileSync } from 'node:fs';
import pg from 'pg';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu;
const keyFor = provider => `provider-catalog-${provider}`;

export function isApprovedCatalogSchedulerTarget(env, approvedHost) {
  const url = new URL(env.DATABASE_URL);
  const options = [...url.searchParams];
  const safeOptions = options.length === 0 || (options.length === 1 && options[0][0] === 'schema' && options[0][1] === 'system');
  return env.NODE_ENV === 'development' && env.DATABASE_SSL_MODE === 'verify-full' &&
    safeOptions && !url.hash && url.pathname === '/socialone_db' &&
    url.hostname.endsWith('.aivencloud.com') && url.hostname === approvedHost;
}

export async function withScheduledCatalogLease(env, provider, leaseId, operation) {
  if (!['rexzy', 'ads4u'].includes(provider) || !uuid.test(leaseId) ||
      !env.CATALOG_SYNC_CONTROL_ENABLED || env.LIVE_PURCHASE_ENABLED || env.BYSHOP_LIVE_PURCHASE_ENABLED ||
      process.env.SOCIALONE_CATALOG_SCHEDULER_EXECUTION_APPROVED !== 'true' ||
      !isApprovedCatalogSchedulerTarget(env, process.env.SOCIALONE_CATALOG_SCHEDULER_APPROVED_HOST)) {
    throw new Error('Invalid scheduled catalog lease context');
  }
  const target = new URL(env.DATABASE_URL);
  const client = new pg.Client({
    host: target.hostname, port: Number(target.port || 5432), database: 'socialone_db',
    user: decodeURIComponent(target.username), password: decodeURIComponent(target.password),
    ssl: { ca: readFileSync(env.DATABASE_CA_CERT_PATH, 'utf8'), rejectUnauthorized: true, servername: target.hostname },
    connectionTimeoutMillis: env.DATABASE_CONNECTION_TIMEOUT_MS,
    query_timeout: env.DATABASE_QUERY_TIMEOUT_MS,
    application_name: 'socialone-catalog-sync-lock',
  });
  let connected = false;
  client.on('error', () => { connected = false; });
  client.on('end', () => { connected = false; });
  try {
    await client.connect();
    connected = true;
    const { rows: [row] } = await client.query(`SELECT pg_try_advisory_lock(hashtext($1)) AS locked,
        current_database() = 'socialone_db' AS authorized_database`, [`socialone-catalog-scheduled-fetch:${provider}`]);
    if (!row?.locked || !row.authorized_database) throw Object.assign(new Error('Scheduled catalog sync already locked'), { code: 'catalog_sync_locked' });
    const { rows: [owner] } = await client.query(`SELECT payload #>> '{lease,until}' AS until
        FROM system.scheduled_jobs WHERE job_key = $1 AND job_type = 'provider_catalog_snapshot' AND payload #>> '{lease,id}' = $2`,
      [keyFor(provider), leaseId]);
    const expiresAt = Date.parse(owner?.until ?? '');
    const assertCurrent = () => {
      if (!connected || !Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
        throw Object.assign(new Error('Scheduled catalog lease ended'), { code: 'catalog_sync_lease_lost' });
      }
    };
    assertCurrent();
    return await operation(assertCurrent);
  } finally { await client.end(); }
}

export async function assertScheduledCatalogWrite(tx, provider, leaseId) {
  const [row] = await tx.$queryRaw`SELECT id FROM system.scheduled_jobs
    WHERE job_key = ${keyFor(provider)} AND job_type = 'provider_catalog_snapshot'
    AND payload #>> '{lease,id}' = ${leaseId}
    AND (payload #>> '{lease,until}')::timestamptz > clock_timestamp()
    FOR UPDATE`;
  if (!row) throw Object.assign(new Error('Scheduled catalog lease lost before persistence'), { code: 'catalog_sync_lease_lost' });
}
