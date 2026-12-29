import { NotFoundException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { GameController } from './game.controller.js';
import { GameService } from './game.service.js';

it('validates the package against the requested game and accepts only an active server before review', async () => {
  const gameId = '00000000-0000-4000-8000-000000000020';
  const variantId = '00000000-0000-4000-8000-000000000021';
  const game = {
    product_id: gameId,
    relatedProductId: { product_type: 'game', status: 'published', published_at: new Date(), relatedMarketId: { active: true } },
  };
  const inputFields = [
    { field_key: 'player_id', value_type: 'text', required: true, validation: {} },
    { field_key: 'server_id', value_type: 'text', required: true, validation: {} },
    { field_key: 'region_code', value_type: 'text', required: false, validation: {} },
  ];
  const findVariant = vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ id: variantId });
  const findServer = vi.fn().mockResolvedValueOnce([]).mockResolvedValue([{ id: 'server' }]);
  const prisma = {
    gameGameDetails: { findFirst: vi.fn().mockResolvedValue(game) },
    gameGameServers: { findMany: findServer },
    catalogProductVariants: { findFirst: findVariant },
    catalogInputSchemas: { findFirst: vi.fn().mockResolvedValue({ fromCatalogInputSchemaFieldsInputSchemaId: inputFields }) },
  } as unknown as PrismaService;
  const audit = {} as AuditService;
  const controller = new GameController(new GameService(prisma, new CatalogService(prisma, audit), audit));

  await expect(controller.validateInput(gameId, variantId, { player_id: '00123', server_id: '001' })).rejects.toBeInstanceOf(NotFoundException);
  expect(findServer).not.toHaveBeenCalled();
  expect(await controller.validateInput(gameId, variantId, { player_id: '00123', server_id: '002' })).toEqual({
    valid: false, errors: { server_id: 'Select an active game server and include its region if the server code is shared' },
  });
  findServer.mockResolvedValueOnce([{ id: 'th-server' }, { id: 'jp-server' }]);
  await expect(controller.validateInput(gameId, variantId, { player_id: '00123', server_id: '001' })).resolves.toMatchObject({ valid: false });
  expect(await controller.validateInput(gameId, variantId, { player_id: '00123', server_id: '001', region_code: 'JP-EAST' })).toEqual({ valid: true, errors: {} });
  expect(findServer).toHaveBeenLastCalledWith(expect.objectContaining({ where: { game_id: gameId, server_code: '001', region_code: 'JP-EAST', active: true }, take: 2 }));
  expect(findVariant).toHaveBeenCalledWith(expect.objectContaining({ where: { id: variantId, product_id: gameId, status: 'active' } }));
});
