import { ConflictException, NotFoundException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import type { CatalogService } from '../catalog/catalog.service.js';
import { GameService } from './game.service.js';

const id = '10000000-0000-4000-8000-000000000001';
const actorId = '10000000-0000-4000-8000-000000000002';
const gameScope = {
  id,
  relatedInternalVariantId: {
    relatedProductId: { product_type: 'game' },
    fromGameVariantDetailsVariantId: { isNot: null },
  },
};
const compatible = { internal_variant_id: id, verification_state: 'verified', region_match: 'exact', input_match: 'compatible', active: false };

function fixture() {
  const findUnique = vi.fn().mockResolvedValue(compatible);
  const update = vi.fn().mockResolvedValue({ id, active: true });
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id, status: 'draft' }]),
    catalogProducts: { update: vi.fn() }, integrationProviderMappings: { findUnique, update } } as unknown as Prisma.TransactionClient;
  const run = vi.fn((callback: (client: Prisma.TransactionClient) => unknown) => callback(tx));
  const record = vi.fn();
  const service = new GameService(
    { $transaction: run } as unknown as PrismaService,
    {} as CatalogService,
    { record } as unknown as AuditService,
  );
  return { service, tx, run, findUnique, update, record };
}

it('requires current Game product type and game details before a Game mapping can change', async () => {
  const { service, findUnique, update, record } = fixture();
  findUnique.mockResolvedValueOnce(null);

  await expect(service.updateProviderMapping(id, { active: true }, actorId)).rejects.toBeInstanceOf(NotFoundException);
  expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: gameScope }));
  expect(update).not.toHaveBeenCalled();
  expect(record).not.toHaveBeenCalled();
});

it('changes an eligible Game mapping and its audit in a single transaction', async () => {
  const { service, tx, run, update, record } = fixture();

  await expect(service.updateProviderMapping(id, { active: true }, actorId)).resolves.toEqual({ id, active: true });
  expect(run).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith(expect.objectContaining({ where: { ...gameScope, active: false,
    verification_state: 'verified', region_match: 'exact', input_match: 'compatible' } }));
  expect(record).toHaveBeenCalledWith(expect.objectContaining({
    actorUserId: actorId, entityId: id, action: 'game.provider_mapping.activate',
    changes: [{ fieldName: 'active', before: false, after: true }],
  }), tx);
});

it('reports a changed mapping as a conflict without auditing an update', async () => {
  const { service, update, record } = fixture();
  update.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Fixture write predicate changed', {
    code: 'P2025', clientVersion: 'fixture',
  }));

  await expect(service.updateProviderMapping(id, { active: true }, actorId)).rejects.toBeInstanceOf(ConflictException);
  expect(record).not.toHaveBeenCalled();
});
