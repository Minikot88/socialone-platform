import { BadRequestException, NotFoundException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { finishMappingProduct, lockMappingProduct } from './mapping-product-lock.js';

const id = '00000000-0000-4000-8000-000000000201';

it('locks the typed product and rechecks publication after incrementing its version', async () => {
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id, status: 'published' }]),
    catalogProducts: { update: vi.fn() } };
  const catalog = { assertPublicationEligible: vi.fn().mockRejectedValue(new BadRequestException('Not ready')) };
  const product = await lockMappingProduct(tx as never, id, 'game');
  await expect(finishMappingProduct(tx as never, catalog as never, product)).rejects.toBeInstanceOf(BadRequestException);
  expect(tx.catalogProducts.update).toHaveBeenCalledWith({ where: { id }, data: { row_version: { increment: 1 } } });
  expect(catalog.assertPublicationEligible).toHaveBeenCalledWith(tx, id);
});

it('rejects a missing or mismatched product before mapping changes', async () => {
  const tx = { $queryRaw: vi.fn().mockResolvedValue([]) };
  await expect(lockMappingProduct(tx as never, id, 'game')).rejects.toBeInstanceOf(NotFoundException);
});
