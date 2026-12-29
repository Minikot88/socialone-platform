import { mkdir, open, unlink } from 'node:fs/promises';
import process from 'node:process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

// All native checkouts for this Windows user share a temp directory. Checkpoint
// files stay private to the checkout that owns the command.
const lockDirectory = join(tmpdir(), 'socialone-catalog-sync');

// Cover the entire local command, including previews, checkpoint use and replay.
// Transaction locks still protect the database independently of this workspace.
export async function withCatalogSyncLock(providers, operation, directory = lockDirectory) {
  const names = [...new Set(providers)].sort();
  if (!names.length || names.some(name => !['rexzy', 'ads4u', 'byshop'].includes(name))) {
    throw new Error('Invalid catalog provider selector');
  }
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const owned = [];
  try {
    for (const name of names) {
      const path = join(directory, name + '.sync.lock');
      let handle;
      try {
        handle = await open(path, 'wx', 0o600);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        throw Object.assign(new Error('Catalog sync already locked for ' + name), { code: 'catalog_sync_locked' });
      }
      owned.push(path);
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, started: new Date().toISOString() }));
      } finally {
        await handle.close();
      }
    }
    return await operation();
  } finally {
    await Promise.all(owned.map(path => unlink(path)));
  }
}
