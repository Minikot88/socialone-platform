import { createHash } from 'node:crypto';
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export type RexzyCheckpointProduct = {
  company_id: string;
  name: string;
  image_url?: string | null;
  choices?: Array<{ amount: string | number; price: string | number; description?: string }>;
};

export type RexzySyncCheckpoint = {
  version: 1;
  startedAt: number | null;
  catalogs: Record<string, {
    fingerprint: string;
    currency: string | null;
    products: Record<string, RexzyCheckpointProduct>;
  }>;
};

export function emptyRexzySyncCheckpoint(): RexzySyncCheckpoint {
  return { version: 1, startedAt: null, catalogs: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isCheckpointProduct(value: unknown): value is RexzyCheckpointProduct {
  if (!isRecord(value) || typeof value.company_id !== 'string' || typeof value.name !== 'string') return false;
  if (value.choices === undefined) return true;
  if (!Array.isArray(value.choices)) return false;
  return value.choices.every((choice) => isRecord(choice)
    && (typeof choice.amount === 'string' || typeof choice.amount === 'number')
    && (typeof choice.price === 'string' || typeof choice.price === 'number'));
}

function isSyncCheckpoint(value: unknown): value is RexzySyncCheckpoint {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.catalogs)) return false;
  // A resumed snapshot must not silently reuse old package prices.
  if (typeof value.startedAt !== 'number' || !Number.isFinite(value.startedAt)
    || value.startedAt > Date.now() || Date.now() - value.startedAt > 24 * 60 * 60 * 1000) return false;
  return Object.values(value.catalogs).every((catalog) => isRecord(catalog)
    && typeof catalog.fingerprint === 'string'
    && (catalog.currency === null || typeof catalog.currency === 'string')
    && isRecord(catalog.products)
    && Object.values(catalog.products).every(isCheckpointProduct));
}

export function rexzyCatalogFingerprint(system: string, currency: string | undefined, items: Array<{ company_id: string; name: string; choices_count?: number }>) {
  const canonical = [...items]
    .map((item) => ({ company_id: item.company_id, name: item.name, choices_count: item.choices_count ?? null }))
    .sort((left, right) => left.company_id.localeCompare(right.company_id));
  return createHash('sha256').update(JSON.stringify({ system, currency: currency ?? null, items: canonical })).digest('hex');
}

export async function loadRexzySyncCheckpoint(path: string): Promise<RexzySyncCheckpoint> {
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'));
    if (!isSyncCheckpoint(parsed)) return emptyRexzySyncCheckpoint();
    return parsed as RexzySyncCheckpoint;
  } catch {
    return emptyRexzySyncCheckpoint();
  }
}

export async function saveRexzySyncCheckpoint(path: string, checkpoint: RexzySyncCheckpoint) {
  const directory = dirname(path);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await chmod(directory, 0o700);
  const temporaryPath = `${path}.${process.pid}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(checkpoint), { encoding: 'utf8', mode: 0o600 });
  await rename(temporaryPath, path);
  await chmod(path, 0o600);
}

export async function clearRexzySyncCheckpoint(path: string) {
  await rm(path, { force: true });
}
