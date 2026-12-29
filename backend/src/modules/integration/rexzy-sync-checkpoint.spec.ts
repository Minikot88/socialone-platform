import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { clearRexzySyncCheckpoint, emptyRexzySyncCheckpoint, loadRexzySyncCheckpoint, rexzyCatalogFingerprint, saveRexzySyncCheckpoint } from './rexzy-sync-checkpoint.js';

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe('Rexzy sync checkpoint', () => {
  it('creates stable fingerprints independent of provider item order', () => {
    const items = [{ company_id: '002', name: 'Second', choices_count: 3 }, { company_id: '001', name: 'First', choices_count: 2 }];
    expect(rexzyCatalogFingerprint('game-topup', 'THB', items)).toBe(rexzyCatalogFingerprint('game-topup', 'THB', [...items].reverse()));
    expect(rexzyCatalogFingerprint('game-topup', 'THB', items)).not.toBe(rexzyCatalogFingerprint('mobile-topup', 'THB', items));
  });

  it('saves and resumes exact per-product detail with restrictive local permissions', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'socialone-rexzy-checkpoint-'));
    temporaryDirectories.push(directory);
    const path = join(directory, 'provider-sync', 'rexzy.json');
    const checkpoint = emptyRexzySyncCheckpoint();
    checkpoint.startedAt = Date.now();
    const fingerprint = rexzyCatalogFingerprint('game-topup', 'THB', [{ company_id: '001', name: 'Verified game', choices_count: 1 }]);
    checkpoint.catalogs['game-topup'] = {
      fingerprint,
      currency: 'THB',
      products: { '001': { company_id: '001', name: 'Verified game', choices: [{ amount: '100', price: '12.34', description: 'Package' }] } },
    };
    await saveRexzySyncCheckpoint(path, checkpoint);

    const resumed = await loadRexzySyncCheckpoint(path);
    expect(resumed.catalogs['game-topup']?.fingerprint).toBe(fingerprint);
    expect(resumed.catalogs['game-topup']?.products['001']?.choices?.[0]).toEqual({ amount: '100', price: '12.34', description: 'Package' });
    // NTFS uses ACLs. Node's Windows mode bits do not describe POSIX permissions.
    if (process.platform !== 'win32') {
      expect((await stat(directory + '/provider-sync')).mode & 0o777).toBe(0o700);
      expect((await stat(path)).mode & 0o777).toBe(0o600);
    }

    await clearRexzySyncCheckpoint(path);
    expect(await loadRexzySyncCheckpoint(path)).toEqual(emptyRexzySyncCheckpoint());
  });

  it('fails closed on a malformed checkpoint by returning an empty state', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'socialone-rexzy-checkpoint-'));
    temporaryDirectories.push(directory);
    const path = join(directory, 'invalid.json');
    const { writeFile } = await import('node:fs/promises');
    await writeFile(path, '{bad json');
    expect(await loadRexzySyncCheckpoint(path)).toEqual(emptyRexzySyncCheckpoint());
    await writeFile(path, JSON.stringify({ version: 1, catalogs: { 'game-topup': { fingerprint: 'x', currency: 'THB', products: null } } }));
    expect(await loadRexzySyncCheckpoint(path)).toEqual(emptyRexzySyncCheckpoint());
  });

  it('does not reuse expired or future checkpoints even when the catalog fingerprint matches', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'socialone-rexzy-expiry-'));
    temporaryDirectories.push(directory);
    const path = join(directory, 'provider-sync', 'rexzy.json');
    for (const startedAt of [Date.now() - 86_400_001, Date.now() + 60_000]) {
      const checkpoint = emptyRexzySyncCheckpoint();
      checkpoint.startedAt = startedAt;
      checkpoint.catalogs['game-topup'] = { fingerprint: 'old', currency: 'THB', products: {} };
      await saveRexzySyncCheckpoint(path, checkpoint);
      expect(await loadRexzySyncCheckpoint(path)).toEqual(emptyRexzySyncCheckpoint());
    }
  });
});
