import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { promisify } from 'node:util';
import { pathToFileURL, URL } from 'node:url';
import { withCatalogSyncLock } from './catalog-sync-lock.mjs';
import { finalizeStagedRexzy, rexzyObservation, shouldRecordRexzyPrice } from './rexzy-observation.mjs';

async function scratch(t) {
  const path = await mkdtemp(join(tmpdir(), 'socialone-sync-'));
  t.after(() => rmdir(path));
  return path;
}

for (const provider of ['rexzy', 'ads4u', 'byshop']) {
  test(provider + ' rejects a second process before it reaches the snapshot reader', async t => {
    const directory = await scratch(t);
    const url = new URL('./catalog-sync-lock.mjs', import.meta.url);
    await withCatalogSyncLock([provider], async () => {
      const script = `
        import { withCatalogSyncLock } from ${JSON.stringify(url.href)};
        try {
          await withCatalogSyncLock([process.argv[1]], () => console.log('unexpected fetch'), process.argv[2]);
        } catch (error) { console.log(error.code); }
      `;
      const { stdout } = await promisify(execFile)(process.execPath,
        ['--input-type=module', '-e', script, provider, directory], { windowsHide: true });
      assert.equal(stdout.trim(), 'catalog_sync_locked');
      assert.deepEqual(await readdir(directory), [provider + '.sync.lock']);
    }, directory);
    assert.deepEqual(await readdir(directory), []);
  });
}

test('default native lock spans separate checkouts with the same user temp root', async t => {
  const shared = await scratch(t);
  const first = await scratch(t);
  const second = await scratch(t);
  const files = [first, second].map(directory => join(directory, 'catalog-sync-lock.mjs'));
  for (const file of files) await copyFile(new URL('./catalog-sync-lock.mjs', import.meta.url), file);
  const script = `
    import { withCatalogSyncLock as first } from ${JSON.stringify(pathToFileURL(files[0]).href)};
    import { withCatalogSyncLock as second } from ${JSON.stringify(pathToFileURL(files[1]).href)};
    import assert from 'node:assert/strict';
    for (const provider of ['rexzy','ads4u','byshop']) {
      await first([provider], () => assert.rejects(second([provider], () => assert.fail('unexpected fetch')),
        { code: 'catalog_sync_locked' }));
      await second([provider], () => {});
    }
  `;
  try {
    await promisify(execFile)(process.execPath, ['--input-type=module', '-e', script], {
      env: { ...process.env, TEMP: shared, TMP: shared, TMPDIR: shared }, windowsHide: true,
    });
  } finally {
    for (const file of files) await unlink(file);
    await rmdir(join(shared, 'socialone-catalog-sync'));
  }
});

test('partial multi-provider acquisition releases only locks acquired by the losing invocation', async t => {
  const directory = await scratch(t);
  await withCatalogSyncLock(['rexzy'], async () => {
    await assert.rejects(withCatalogSyncLock(['rexzy', 'ads4u'], () => assert.fail('unexpected fetch'), directory),
      { code: 'catalog_sync_locked' });
    assert.deepEqual(await readdir(directory), ['rexzy.sync.lock']);
    await withCatalogSyncLock(['ads4u'], async () => {}, directory);
  }, directory);
});

test('a failed read releases the lock and never schedules another attempt', async t => {
  const directory = await scratch(t);
  let calls = 0;
  await assert.rejects(withCatalogSyncLock(['ads4u'], async () => { calls++; throw new Error('offline'); }, directory), /offline/);
  assert.equal(calls, 1);
  await withCatalogSyncLock(['ads4u'], async () => { calls++; }, directory);
  assert.equal(calls, 2);
});

test('retains the original detail time on resume and uses the start time for legacy checkpoints', () => {
  const detail = { observedAtMs: 2000 };
  assert.equal(rexzyObservation(detail, 1000, 3000).getTime(), 2000);
  assert.equal(rexzyObservation(detail, 1000, 6000).getTime(), 2000);
  assert.equal(rexzyObservation({}, 1000, 6000).getTime(), 1000);
  for (const observedAtMs of [500, 3001, '2000']) {
    assert.throws(() => rexzyObservation({ observedAtMs }, 1000, 3000), /Invalid or expired/);
  }
  assert.throws(() => rexzyObservation(detail, 1000, 86_402_001), /expired/);
});

test('replays never refresh an existing observation or overwrite newer prices', () => {
  const current = { observed_at: new Date(3000) };
  assert.equal(shouldRecordRexzyPrice(current, new Date(4000), false, true), false);
  assert.equal(shouldRecordRexzyPrice(current, new Date(3000), false, false), false);
  assert.equal(shouldRecordRexzyPrice(current, new Date(4000), true, false), true);
  assert.throws(() => shouldRecordRexzyPrice(current, new Date(2000), false, false), /conflicts/);
  assert.throws(() => shouldRecordRexzyPrice(current, new Date(3000), true, false), /conflicts/);
  assert.throws(() => shouldRecordRexzyPrice(current, undefined, true, true), /verified matching/);
  assert.throws(() => shouldRecordRexzyPrice(undefined, undefined, true, true), /verified matching/);
});

test('finalize holds the account lock across the staged read and application', async () => {
  const seen = [];
  const tx = {
    $executeRawUnsafe: async (sql, key) => {
      assert.match(sql, /pg_advisory_xact_lock/);
      assert.equal(key, 'socialone-provider-catalog:rexzy:account');
      seen.push('lock');
    },
    integrationProviderSyncRuns: { findFirst: async () => {
      seen.push('run');
      return { id: 'latest', finished_at: new Date(), items_seen: 1 };
    } },
    integrationProviderProducts: { findMany: async ({ where }) => {
      seen.push('items');
      assert.deepEqual(where, { provider_account_id: 'account', last_seen_run_id: 'latest' });
      return [{ external_product_id: 'unit', source_payload_redacted: {} }];
    } },
  };
  const db = { $transaction: (fn, options) => {
    assert.equal(options.isolationLevel, 'ReadCommitted');
    return fn(tx);
  } };
  await finalizeStagedRexzy(db, 'account', async (client, account, run, snapshot, replay) => {
    assert.equal(client, tx);
    assert.equal(account, 'account');
    assert.equal(run, 'latest');
    assert.equal(snapshot[0].observedAt, undefined);
    assert.equal(replay, true);
    seen.push('apply');
  });
  assert.deepEqual(seen, ['lock', 'run', 'items', 'apply']);
  tx.integrationProviderProducts.findMany = async () => [];
  await assert.rejects(finalizeStagedRexzy(db, 'account', () => assert.fail()), /Incomplete/);
});
