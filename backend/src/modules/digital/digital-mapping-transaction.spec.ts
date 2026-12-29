import { expect, it, vi } from 'vitest';
import { DigitalService } from './digital.service.js';

const variantId = '00000000-0000-4000-8000-000000000301';
const providerId = '00000000-0000-4000-8000-000000000302';

it('resolves digital type before opening the mapping transaction', async () => {
  let inTransaction = false;
  const rootRead = (value: unknown) => vi.fn(async () => {
    if (inTransaction) throw new Error('Root client used inside transaction');
    return value;
  });
  const tx = {
    integrationProviderVariants: { findUnique: vi.fn().mockResolvedValue({
      relatedProviderProductId: { relatedProviderAccountId: { relatedProviderId: { code: 'rexzy' } } },
    }) },
    $queryRaw: vi.fn().mockResolvedValue([{ id: variantId, status: 'draft' }]),
    integrationProviderMappings: { create: vi.fn().mockResolvedValue({ id: providerId }) },
    catalogProducts: { update: vi.fn() },
  };
  const db = {
    catalogProductVariants: { findFirst: rootRead({ id: variantId }),
      findUnique: rootRead({ fromDigitalMembershipDetailsVariantId: { variant_id: variantId } }) },
    $transaction: async (run: (client: typeof tx) => Promise<unknown>) => {
      inTransaction = true;
      try { return await run(tx); } finally { inTransaction = false; }
    },
  };
  const audit = { record: vi.fn() };
  const service = new DigitalService(db as never, {} as never, audit as never);
  await expect(service.createProviderMapping(variantId, { provider_variant_id: providerId }, 'actor')).resolves.toEqual({ id: providerId });
  expect(tx.catalogProducts.update).toHaveBeenCalledOnce();
  expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'digital.provider_mapping.create' }), tx);
});
