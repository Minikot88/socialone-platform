import { expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { GameService } from '../game/game.service.js';
import { MarketplaceService } from '../marketplace/marketplace.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const actor = '00000000-0000-4000-8000-000000000011';

it('advances the product version in the game and gear update transactions', async () => {
  const update = vi.fn().mockResolvedValue({});
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ status: 'draft' }]),
    catalogProducts: { update },
    gameGameDetails: { update: vi.fn().mockResolvedValue({}) },
    marketplaceGearDetails: { update: vi.fn().mockResolvedValue({}) },
  };
  const prisma = { $transaction: (run: (transaction: typeof tx) => unknown) => run(tx) };
  const audit = { record: vi.fn().mockResolvedValue({}) };
  const game = new GameService(prisma as never, {} as never, audit as never);
  const marketplace = new MarketplaceService(prisma as never, {} as never, audit as never, { get: () => undefined } as never);
  vi.spyOn(game, 'gameRecord').mockResolvedValue({ product_id: id } as never);
  vi.spyOn(game, 'adminDetail').mockResolvedValue({} as never);
  vi.spyOn(marketplace, 'adminGear').mockResolvedValue({} as never);
  await game.updateGame(id, { name: 'Fixture game' }, actor);
  await marketplace.updateGear(id, { name: 'Fixture gear' }, actor);
  expect(update).toHaveBeenCalledTimes(2);
  for (const [input] of update.mock.calls) {
    expect(input).toMatchObject({ where: { id }, data: { row_version: { increment: 1 } } });
  }
  expect(tx.gameGameDetails.update).toHaveBeenCalledOnce();
  expect(tx.marketplaceGearDetails.update).toHaveBeenCalledOnce();
});

it('revalidates published game and gear changes before auditing', async () => {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ status: 'published' }]),
    catalogProducts: { update: vi.fn().mockResolvedValue({}) },
    gameGameDetails: { update: vi.fn().mockResolvedValue({}) },
    marketplaceGearDetails: { update: vi.fn().mockResolvedValue({}) },
  };
  const prisma = { $transaction: (run: (transaction: typeof tx) => unknown) => run(tx) };
  const catalog = { assertPublicationEligible: vi.fn().mockRejectedValue(new BadRequestException('Price mismatch')) };
  const audit = { record: vi.fn() };
  const game = new GameService(prisma as never, catalog as never, audit as never);
  const gear = new MarketplaceService(prisma as never, catalog as never, audit as never, { get: () => undefined } as never);
  vi.spyOn(game, 'gameRecord').mockResolvedValue({ product_id: id } as never);
  vi.spyOn(gear, 'adminGear').mockResolvedValue({} as never);
  const change = { market_id: actor };
  await expect(game.updateGame(id, change, actor)).rejects.toBeInstanceOf(BadRequestException);
  await expect(gear.updateGear(id, change, actor)).rejects.toBeInstanceOf(BadRequestException);
  expect(catalog.assertPublicationEligible).toHaveBeenCalledTimes(2);
  expect(audit.record).not.toHaveBeenCalled();
});
