import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CatalogService } from './catalog.service.js';
import { GameService } from '../game/game.service.js';
import { DigitalService } from '../digital/digital.service.js';
import { SocialService } from '../social/social.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const actor = '00000000-0000-4000-8000-000000000011';

describe('domain variant status updates', () => {
  it.each(['game', 'digital', 'social'] as const)('%s forwards guarded updates and rejects stale versions', async domain => {
    let status = 'inactive';
    let version = 7;
    const audit = { record: vi.fn().mockResolvedValue({}) };
    const tx = {
      $queryRaw: vi.fn(async () => [{ product_id: id, row_version: version, status }]),
      catalogProductVariants: { update: vi.fn(async ({ data }: { data: { status: string } }) => { status = data.status; return { id, status }; }) },
      catalogProducts: { update: vi.fn(async () => { version++; }) },
    };
    const prisma = {
      $transaction: (run: (value: typeof tx) => Promise<unknown>) => run(tx),
      catalogProductVariants: { findFirst: vi.fn().mockResolvedValue({ id, product_id: id }) },
      socialVariantDetails: { findUniqueOrThrow: vi.fn().mockResolvedValue({ min_quantity: 1, max_quantity: 10 }) },
    };
    const catalog = new CatalogService(prisma as never, audit as never);
    const game = new GameService(prisma as never, catalog, audit as never);
    const digital = new DigitalService(prisma as never, catalog, audit as never);
    const social = new SocialService(prisma as never, catalog, audit as never);
    const update = (body: unknown) => domain === 'game' ? game.updatePackage(id, body, actor)
      : domain === 'digital' ? digital.updateVariant('membership', id, body, actor) : social.updateVariant(id, body, actor);
    const body = { status: 'active', expected_status: 'inactive', expected_product_version: 7 };
    await expect(update(body)).resolves.toMatchObject({ id, status: 'active', product_version: 8 });
    await expect(update(body)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogProductVariants.update).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledTimes(1);
  });
});
