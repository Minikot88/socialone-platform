import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const variantId = '00000000-0000-4000-8000-000000000101';
const productId = '00000000-0000-4000-8000-000000000102';
const actorId = '00000000-0000-4000-8000-000000000103';

function fixture(mode: string | null = 'manual') {
  let committed = { items: 0, movements: 0, version: 1 };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const update = vi.fn();
  const db = {
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      const pending = { ...committed };
      const tx = {
        $queryRaw: async () => mode ? [{ product_id: productId, fulfillment_mode: mode }] : [],
        catalogInventoryItems: { create: async () => ({ id: String(++pending.items) }) },
        catalogInventoryMovements: { create: async () => { pending.movements++; } },
        catalogProducts: { update: async (args: unknown) => { update(args); pending.version++; } },
      };
      const result = await run(tx);
      committed = pending;
      return result;
    },
  };
  return { catalog: new CatalogService(db as never, audit as never), audit, update, state: () => committed };
}

describe('catalog inventory transaction', () => {
  const input = { state: 'available', quantity: 2, reason: 'Verified manual stock' };

  it('records stock, movements, product version and audit together', async () => {
    const f = fixture();
    await expect(f.catalog.setInventory(variantId, input, actorId)).resolves.toEqual({ adjusted: 2 });
    expect(f.state()).toEqual({ items: 2, movements: 2, version: 2 });
    expect(f.update).toHaveBeenCalledWith({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.inventory.adjust', entityId: variantId }), expect.any(Object));
  });

  it('rolls back stock and version if auditing fails', async () => {
    const f = fixture();
    f.audit.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(f.catalog.setInventory(variantId, input, actorId)).rejects.toThrow('audit failed');
    expect(f.state()).toEqual({ items: 0, movements: 0, version: 1 });
  });

  it('rejects missing and redirected variants without writes', async () => {
    for (const [mode, error] of [[null, NotFoundException], ['redirect', BadRequestException]] as const) {
      const f = fixture(mode);
      await expect(f.catalog.setInventory(variantId, input, actorId)).rejects.toBeInstanceOf(error);
      expect(f.state()).toEqual({ items: 0, movements: 0, version: 1 });
      expect(f.audit.record).not.toHaveBeenCalled();
    }
  });
});
