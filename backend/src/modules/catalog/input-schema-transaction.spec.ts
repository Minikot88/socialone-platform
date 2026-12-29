import { NotFoundException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000401';
const field = { field_key: 'account', label: 'Account', value_type: 'text' };

function fixture(found = true) {
  let committed = 0;
  const audit = { record: vi.fn() };
  const db = { $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
    let pending = committed;
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue(found ? [{ id, status: 'draft' }] : []),
      catalogInputSchemas: { findFirst: vi.fn().mockResolvedValue({ version: 3 }),
        create: vi.fn().mockResolvedValue({ id }), findUniqueOrThrow: vi.fn().mockResolvedValue({ id, version: 4 }) },
      catalogInputSchemaFields: { createMany: vi.fn() },
      catalogProducts: { update: vi.fn(async () => { pending++; }) },
    };
    const result = await run(tx);
    committed = pending;
    return result;
  } };
  return { catalog: new CatalogService(db as never, audit as never), audit, version: () => committed };
}

it('publishes a new input version with product version and audit in one transaction', async () => {
  const f = fixture();
  await expect(f.catalog.configureInput(id, { fields: [field] }, id)).resolves.toMatchObject({ version: 4 });
  expect(f.version()).toBe(1);
  expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.input_schema.publish' }), expect.any(Object));
});

it('rolls back the version if audit fails and rejects missing variants', async () => {
  const f = fixture();
  f.audit.record.mockRejectedValueOnce(new Error('audit failed'));
  await expect(f.catalog.configureInput(id, { fields: [field] }, id)).rejects.toThrow('audit failed');
  expect(f.version()).toBe(0);
  const missing = fixture(false);
  await expect(missing.catalog.configureInput(id, { fields: [field] }, id)).rejects.toBeInstanceOf(NotFoundException);
});

it('rejects duplicate field keys before opening a transaction', async () => {
  const f = fixture();
  await expect(f.catalog.configureInput(id, { fields: [field, field] }, id)).rejects.toThrow('Input field keys must be unique');
  expect(f.audit.record).not.toHaveBeenCalled();
});
