import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from '../catalog/catalog.service.js';
import { GameService } from './game.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const actor = '00000000-0000-4000-8000-000000000011';

describe('game package update boundary', () => {
  it('rejects a variant outside the game domain before any write', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const setVariantStatus = vi.fn();
    const game = new GameService({ catalogProductVariants: { findFirst } } as never, { setVariantStatus } as never, {} as never);
    await expect(game.updatePackage(id, { status: 'inactive' }, actor)).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith({ where: { id, relatedProductId: { product_type: 'game' }, fromGameVariantDetailsVariantId: { isNot: null } }, select: { id: true } });
    expect(setVariantStatus).not.toHaveBeenCalled();
  });

  it('rejects unguarded status changes even for a game package', async () => {
    const prisma = { catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id }) }, $transaction: vi.fn() };
    const catalog = new CatalogService(prisma as never, {} as never);
    const game = new GameService(prisma as never, catalog, {} as never);
    await expect(game.updatePackage(id, { status: 'inactive' }, actor)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
