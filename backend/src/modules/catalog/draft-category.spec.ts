import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';

const productId = '00000000-0000-4000-8000-000000000001';
const categoryId = '00000000-0000-4000-8000-000000000002';
const actor = '00000000-0000-4000-8000-000000000003';

function fixture(status = 'draft', version = 1, active = true, linked = false) {
  let state = { version, linked, audited: false };
  const audit = { record: vi.fn(async () => undefined) };
  const transaction = vi.fn(async (run: (tx: unknown) => Promise<unknown>) => {
    const pending = { ...state };
    const tx = {
      $queryRaw: vi.fn(async () => [{ id: productId, status, row_version: pending.version }]),
      masterCategories: { findFirst: vi.fn(async () => active ? { id: categoryId } : null) },
      catalogProductCategories: {
        findFirst: vi.fn(async () => pending.linked ? { category_id: categoryId } : null),
        create: vi.fn(async () => { pending.linked = true; }),
        deleteMany: vi.fn(async () => { const count = Number(pending.linked); pending.linked = false; return { count }; }),
      },
      catalogProducts: { update: vi.fn(async () => ({ row_version: ++pending.version })) },
    };
    const result = await run(tx);
    state = pending;
    return result;
  });
  const service = new CatalogService({ $transaction: transaction } as never, audit as never);
  return { service, audit, state: () => state };
}

describe('draft category assignment', () => {
  it('links an active category and advances the draft version with an audit in the transaction', async () => {
    const f = fixture();
    await expect(f.service.addDraftCategory(productId, { category_id: categoryId, row_version: 1 }, actor))
      .resolves.toEqual({ product_id: productId, category_id: categoryId, row_version: 2 });
    expect(f.state()).toMatchObject({ version: 2, linked: true });
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.product.category.link', entityId: productId,
      changes: [{ fieldName: 'category_id', before: null, after: categoryId, redactionClass: 'public' }] }), expect.any(Object));
  });
  it('rejects stale, published, inactive and duplicate categories without changes', async () => {
    for (const [f, expected] of [[fixture('draft', 2), 409], [fixture('published'), 409], [fixture('draft', 1, false), 404], [fixture('draft', 1, true, true), 409]] as const) {
      await expect(f.service.addDraftCategory(productId, { category_id: categoryId, row_version: 1 }, actor)).rejects.toMatchObject({ status: expected });
      expect(f.audit.record).not.toHaveBeenCalled();
    }
  });
  it('rolls back on audit failure and rejects malformed input', async () => {
    const f = fixture();
    f.audit.record.mockRejectedValueOnce(new Error('audit failed') as never);
    await expect(f.service.addDraftCategory(productId, { category_id: categoryId, row_version: 1 }, actor)).rejects.toThrow('audit failed');
    expect(f.state()).toMatchObject({ version: 1, linked: false });
    await expect(f.service.addDraftCategory(productId, { category_id: categoryId, row_version: 0 }, actor)).rejects.toThrow();
  });
  it('keeps legacy category routes draft-only and increments the parent version', async () => {
    const f = fixture('draft', 1, true, true);
    await expect(f.service.unlinkProduct(productId, 'category', categoryId, actor)).resolves.toEqual({ removed: true });
    expect(f.state()).toMatchObject({ version: 2, linked: false });
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.product.category.unlink',
      changes: [{ fieldName: 'category_id', before: categoryId, after: null, redactionClass: 'public' }] }), expect.any(Object));
    await expect(fixture('published').service.linkProduct(productId, 'category', { category_id: categoryId }, actor)).rejects.toMatchObject({ status: 409 });
  });
});
