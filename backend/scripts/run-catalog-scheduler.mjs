/* global process, console */
import 'reflect-metadata';
import { execFile } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { environmentSchema } from '../dist/config/environment.schema.js';
import { ProviderCatalogScheduler, scheduledCatalogProviders } from '../dist/modules/integration/provider-catalog-scheduler.js';
import { isApprovedCatalogSchedulerTarget } from './scheduled-catalog-lease.mjs';

const env = environmentSchema.parse(process.env);
const selected = process.argv[2];
if (!['--once', '--watch'].includes(selected) || process.argv.length !== 3 ||
    !env.CATALOG_SYNC_CONTROL_ENABLED || process.env.SOCIALONE_PROVIDER_CATALOG_IMPORT_APPROVED !== 'true' ||
    process.env.SOCIALONE_CATALOG_SCHEDULER_EXECUTION_APPROVED !== 'true' || env.LIVE_PURCHASE_ENABLED ||
    env.BYSHOP_LIVE_PURCHASE_ENABLED || !isApprovedCatalogSchedulerTarget(env, process.env.SOCIALONE_CATALOG_SCHEDULER_APPROVED_HOST)) {
  throw new Error('Catalog scheduler execution requires the authorized development target and explicit approval');
}

const execute = promisify(execFile);
const shutdown = new AbortController();
const backend = fileURLToPath(new URL('../', import.meta.url));
const importer = fileURLToPath(new URL('./sync-provider-catalog.mjs', import.meta.url));
const safeCount = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const allowed = provider => provider === 'rexzy'
  ? env.REXZY_API_ENABLED && env.REXZY_PROXY_ENABLED && !!env.REXZY_REGISTERED_IP
  : env.ADS4U_API_ENABLED && env.ADS4U_INTERNAL_CATALOG_READ_ENABLED;

async function runImport(provider, lease) {
  let stdout;
  try {
    ({ stdout } = await execute(process.execPath, [importer, `--provider=${provider}`], {
      cwd: backend, timeout: 15 * 60_000, maxBuffer: 64_000, windowsHide: true, signal: shutdown.signal,
      env: { ...process.env, SOCIALONE_REXZY_CHECKPOINT_NAME: 'scheduled-rexzy', SOCIALONE_CATALOG_SCHEDULER_LEASE_ID: lease },
    }));
  } catch (error) {
    stdout = error?.stdout;
  }
  let summary;
  try { summary = JSON.parse(stdout); } catch { /* A stopped process may have no accounting summary. */ }
  const record = Array.isArray(summary?.results) && summary.results.length === 1 ? summary.results[0] : null;
  const matches = record?.provider === provider && summary.catalog_rows_only === true && summary.live_purchase_enabled === false;
  const succeeded = matches && record.status === 'succeeded' && summary.status === 'completed';
  const changeCounts = succeeded ? [record.created, record.updated,
    record.lifecycle?.products_to_mark_unavailable ?? record.newly_unavailable].map(safeCount) : [];
  const reason = matches && typeof record.code === 'string' && /^[a-zA-Z0-9_]{1,80}$/u.test(record.code) ? record.code : 'catalog_import_incomplete';
  return { status: succeeded ? 'succeeded' : 'failed', error_code: succeeded ? null : reason,
    requests: matches ? safeCount(record.provider_requests) : null,
    changed_records: succeeded && changeCounts.every(value => value !== null) ? changeCounts.reduce((a, b) => a + b, 0) : null,
    failed_records: succeeded ? 0 : null };
}

let app;
const stop = () => shutdown.abort();
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
try {
  app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
  const scheduler = app.get(ProviderCatalogScheduler);
  do {
    for (const provider of scheduledCatalogProviders) {
      if (shutdown.signal.aborted) break;
      if (!allowed(provider)) continue;
      const lease = await scheduler.claim(provider);
      if (!lease) continue;
      const result = await runImport(provider, lease);
      await scheduler.finish(provider, lease, result);
      console.log(JSON.stringify({ provider, ...result }));
      if (result.status === 'failed' && selected === '--once') process.exitCode = 1;
    }
    if (selected === '--watch' && !shutdown.signal.aborted) {
      await delay(30_000, undefined, { signal: shutdown.signal }).catch(error => {
        if (!shutdown.signal.aborted) throw error;
      });
    }
  } while (selected === '--watch' && !shutdown.signal.aborted);
} catch {
  console.error('Catalog scheduler stopped; inspect the protected sync history');
  process.exitCode = 1;
} finally {
  await app?.close();
  process.removeListener('SIGINT', stop);
  process.removeListener('SIGTERM', stop);
}
