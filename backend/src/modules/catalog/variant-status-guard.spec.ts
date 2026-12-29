import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const actor = '00000000-0000-4000-8000-000000000011';

function fixture(initial: string | null) {
  let committed = { status: initial, version: 7 };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const transactions: unknown[] = [];
  const prisma = {
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      const pending = { ...committed };
      const tx = {
        $queryRaw: vi.fn(async () => pending.status === null ? [] : [{ product_id: id, row_version: pending.version, status: pending.status }]),
        catalogProductVariants: {
          update: vi.fn(async ({ data }: { data: { status: string } }) => {
            pending.status = data.status;
            return { id, status: pending.status };
          }),
        },
        catalogProducts: { update: vi.fn(async () => { pending.version++; }) },
      };
      transactions.push(tx);
      const result = await run(tx);
      committed = pending;
      return result;
    },
  };
  return {
    service: new CatalogService(prisma as never, audit as never), audit, transactions,
    status: () => committed.status, version: () => committed.version,
    simulateOtherWriter: () => { committed.version += 2; },
  };
}

describe('guarded catalog variant status', () => {
  it('changes only the expected status and records the audit in the same transaction', async () => {
    const f = fixture('inactive');
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7 }, actor)).resolves.toEqual({ id, status: 'active', product_version: 8 });
    expect(f.status()).toBe('active');
    expect(f.version()).toBe(8);
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({
      changes: [{ fieldName: 'status', before: 'inactive', after: 'active', redactionClass: 'public' }],
    }), f.transactions[0]);
  });

  it('rejects stale and missing variants without an audit', async () => {
    const stale = fixture('retired');
    await expect(stale.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7 }, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(stale.audit.record).not.toHaveBeenCalled();
    const missing = fixture(null);
    await expect(missing.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7 }, actor)).rejects.toBeInstanceOf(NotFoundException);
    expect(missing.audit.record).not.toHaveBeenCalled();
  });

  it('rolls back the status when audit fails and rejects mixed-field requests', async () => {
    const f = fixture('inactive');
    f.audit.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7 }, actor)).rejects.toThrow('audit failed');
    expect(f.status()).toBe('inactive');
    expect(f.version()).toBe(7);
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7, name: 'Other' }, actor)).rejects.toThrow();
    await expect(f.service.setVariantStatus(id, { status: 'inactive', expected_status: 'inactive', expected_product_version: 7 }, actor)).rejects.toThrow();
    expect(f.audit.record).toHaveBeenCalledTimes(1);
  });

  it('rejects an ABA status cycle, including one caused by legacy writes', async () => {
    const f = fixture('inactive');
    f.simulateOtherWriter();
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 7 }, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(f.audit.record).not.toHaveBeenCalled();
    await expect(f.service.setVariantStatus(id, { status: 'active' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 9 }, actor)).resolves.toEqual({ id, status: 'active', product_version: 10 });
    await expect(f.service.setVariantStatus(id, { status: 'inactive', expected_status: 'active', expected_product_version: 10 }, actor)).resolves.toEqual({ id, status: 'inactive', product_version: 11 });
    expect(f.version()).toBe(11);
    await expect(f.service.setVariantStatus(id, { status: 'active', expected_status: 'inactive', expected_product_version: 9 }, actor)).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not retire a newly created variant after another writer changes its parent', async () => {
    const f = fixture('inactive');
    f.simulateOtherWriter();
    await expect(f.service.retireFailedVariant(id, 'inactive', 7, actor)).rejects.toBeInstanceOf(ConflictException);
    expect(f.status()).toBe('inactive');
    expect(f.version()).toBe(9);
    expect(f.audit.record).not.toHaveBeenCalled();
  });

  it('rejects unguarded status writes at the catalog admin boundary', async () => {
    const f = fixture('inactive');
    await expect(f.service.updateAdminVariant(id, { status: 'active' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(f.transactions).toHaveLength(0);
    await expect(f.service.updateAdminVariant(id, {
      status: 'active', expected_status: 'inactive', expected_product_version: 7,
    }, actor)).resolves.toEqual({ id, status: 'active', product_version: 8 });
  });

  it('creates a variant and advances the parent version with its audit in one transaction', async () => {
    const tx = {
      catalogProducts: { update: vi.fn().mockResolvedValue({ row_version: 8 }) },
      catalogProductVariants: { create: vi.fn().mockResolvedValue({ id }) },
    };
    const prisma = { $transaction: (run: (transaction: typeof tx) => Promise<unknown>) => run(tx) };
    const audit = { record: vi.fn().mockResolvedValue({}) };
    const service = new CatalogService(prisma as never, audit as never);
    await expect(service.createVariant(id, {
      sku: 'fixture', name: 'Fixture', unit_id: id, quantity: '1', fulfillment_mode: 'manual',
    }, actor)).resolves.toEqual({ id, product_version: 8 });
    expect(tx.catalogProducts.update).toHaveBeenCalledWith({ where: { id }, data: { row_version: { increment: 1 } }, select: { row_version: true, status: true } });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.variant.create' }), tx);
  });

  it('allows only one concurrent guarded request for the same product version', async () => {
    let state = { status: 'inactive', version: 7 };
    let lock = Promise.resolve();
    const prisma = { $transaction: (run: (tx: unknown) => Promise<unknown>) => {
      const result = lock.then(async () => {
        const pending = { ...state };
        const tx = {
          $queryRaw: async () => [{ product_id: id, row_version: pending.version, status: pending.status }],
          catalogProductVariants: { update: async ({ data }: { data: { status: string } }) => {
            pending.status = data.status; return { id, status: pending.status };
          } },
          catalogProducts: { update: async () => { pending.version++; } },
        };
        const value = await run(tx);
        state = pending;
        return value;
      });
      lock = result.then(() => undefined, () => undefined);
      return result;
    } };
    const service = new CatalogService(prisma as never, { record: async () => undefined } as never);
    const payload = { status: 'active', expected_status: 'inactive', expected_product_version: 7 };
    const results = await Promise.allSettled([
      service.updateAdminVariant(id, payload, actor), service.updateAdminVariant(id, payload, actor),
    ]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected' && result.reason instanceof ConflictException)).toHaveLength(1);
    expect(state).toEqual({ status: 'active', version: 8 });
  });
});
