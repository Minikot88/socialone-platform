import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../generated/prisma/client.js';
import { CatalogService } from './catalog.service.js';

const productId = 'a0000000-0000-4000-a000-000000000001';
const assetId = 'a0000000-0000-4000-a000-000000000002';
const actorId = 'a0000000-0000-4000-a000-000000000003';
const asset = {
  mime_type: 'image/webp',
  storage_key: 'approved/socialone-market-games.webp',
  sha256: Buffer.from('f23aa6a7d01f6e9415febc1696c64e58cb69aa5727e089c62c33d2124a035bb0', 'hex'),
};

function fixture() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: productId, status: 'draft', row_version: 3 }]),
    mediaAssets: { findFirst: vi.fn().mockResolvedValue(asset) },
    catalogProductImages: { create: vi.fn().mockResolvedValue({ id: 'image-link' }), updateMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
    catalogProducts: { update: vi.fn().mockResolvedValue({}) },
  };
  const db = { $transaction: vi.fn((operation: (client: typeof tx) => unknown) => operation(tx)) };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  return { tx, db, audit, catalog: new CatalogService(db as never, audit as never) };
}

describe('Catalog product artwork attachment', () => {
  it('offers only resolved images and never exposes bucket paths or digests', async () => {
    const db = {
      catalogProducts: { findUnique: vi.fn().mockResolvedValue({ id: productId }) },
      mediaAssets: { findMany: vi.fn().mockResolvedValue([
        { ...asset, id: assetId, alt_text: 'Art' }, { ...asset, storage_key: 'other.webp' },
      ]) },
    };
    const service = new CatalogService(db as never, {} as never);
    expect(await service.adminProduct(productId)).toEqual({ id: productId, artwork_options: [
      { asset_id: assetId, alt_text: 'Art', artwork_url: '/v49/socialone-market-games.webp' },
    ] });
    expect(db.mediaAssets.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
      visibility: 'public', rights_status: 'approved', scan_status: 'clean', mime_type: 'image/webp',
    }) }));
  });

  it('switches the primary without deleting the previous image or overwriting its metadata', async () => {
    const { catalog, tx, audit } = fixture();
    await expect(catalog.setDraftPrimaryImage(productId, { asset_id: assetId, row_version: 3 }, actorId))
      .resolves.toEqual({ product_id: productId, asset_id: assetId, row_version: 4 });
    expect(tx.catalogProductImages.updateMany).toHaveBeenCalledWith({
      where: { product_id: productId, is_primary: true, asset_id: { not: assetId } }, data: { is_primary: false },
    });
    expect(tx.catalogProductImages.upsert).toHaveBeenCalledWith({
      where: { product_id_asset_id: { product_id: productId, asset_id: assetId } },
      create: { product_id: productId, asset_id: assetId, is_primary: true }, update: { is_primary: true },
    });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: 'catalog.product.image.primary' }), tx);
  });

  it('blocks stale, unapproved and unversioned primary requests before changing the current selection', async () => {
    const { catalog, tx, audit } = fixture();
    await expect(catalog.setDraftPrimaryImage(productId, { asset_id: assetId }, actorId)).rejects.toThrow();
    await expect(catalog.setDraftPrimaryImage(productId, { asset_id: assetId, row_version: 2 }, actorId)).rejects.toBeInstanceOf(ConflictException);
    tx.mediaAssets.findFirst.mockResolvedValueOnce(null);
    await expect(catalog.setDraftPrimaryImage(productId, { asset_id: assetId, row_version: 3 }, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.catalogProductImages.updateMany).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('keeps published artwork immutable through all image paths', async () => {
    const { catalog, tx, audit } = fixture();
    tx.$queryRaw.mockResolvedValue([{ status: 'published', row_version: 3 }]);
    await expect(catalog.linkProduct(productId, 'image', { asset_id: assetId }, actorId)).rejects.toBeInstanceOf(ConflictException);
    await expect(catalog.unlinkProduct(productId, 'image', assetId, actorId)).rejects.toBeInstanceOf(ConflictException);
    await expect(catalog.setDraftPrimaryImage(productId, { asset_id: assetId, row_version: 3 }, actorId)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogProductImages.deleteMany).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('scopes unlink to the draft and only versions a link actually removed', async () => {
    const { catalog, tx, audit } = fixture();
    tx.catalogProductImages.deleteMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    await expect(catalog.unlinkProduct(productId, 'image', assetId, actorId)).rejects.toBeInstanceOf(NotFoundException);
    await expect(catalog.unlinkProduct(productId, 'image', assetId, actorId)).resolves.toEqual({ removed: true });
    expect(tx.catalogProductImages.deleteMany).toHaveBeenCalledWith({ where: { product_id: productId, id: assetId } });
    expect(tx.catalogProducts.update).toHaveBeenCalledTimes(1);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'catalog.product.image.unlink' }), tx);
  });

  it('links only deliverable public artwork and versions and audits the product transactionally', async () => {
    const { catalog, tx, audit, db } = fixture();
    const input = { asset_id: assetId, alt_text: 'Game controller', is_primary: true, sort_order: 1 };
    await expect(catalog.linkProduct(productId, 'image', input, actorId)).resolves.toEqual({ id: 'image-link' });
    expect(tx.mediaAssets.findFirst).toHaveBeenCalledExactlyOnceWith({
      where: { id: assetId, scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: 'image/webp' },
      select: { mime_type: true, storage_key: true, sha256: true },
    });
    expect(tx.catalogProductImages.create).toHaveBeenCalledExactlyOnceWith({ data: { product_id: productId, ...input } });
    expect(tx.catalogProducts.update).toHaveBeenCalledExactlyOnceWith({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ action: 'catalog.product.image.link', actorUserId: actorId }), tx);
    expect(db.$transaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { isolationLevel: 'Serializable' });
  });

  it.each([
    null, { ...asset, sha256: Buffer.alloc(32) }, { ...asset, storage_key: 'unknown.webp' },
  ])('rejects unapproved or unresolvable artwork without mutation', async unavailable => {
    const { catalog, tx, audit } = fixture();
    tx.mediaAssets.findFirst.mockResolvedValueOnce(unavailable);
    await expect(catalog.linkProduct(productId, 'image', { asset_id: assetId }, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.catalogProductImages.create).not.toHaveBeenCalled();
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rejects a missing product and a duplicate attachment', async () => {
    const { catalog, tx, audit } = fixture();
    tx.$queryRaw.mockResolvedValueOnce([]);
    await expect(catalog.linkProduct(productId, 'image', { asset_id: assetId }, actorId)).rejects.toBeInstanceOf(NotFoundException);
    tx.catalogProductImages.create.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Duplicate', { code: 'P2002', clientVersion: 'test' }));
    await expect(catalog.linkProduct(productId, 'image', { asset_id: assetId }, actorId)).rejects.toThrow('Product already links this artwork');
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('reports concurrent product lock conflicts before linking any artwork', async () => {
    const { catalog, tx, audit } = fixture();
    tx.$queryRaw.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Conflict', {
      code: 'P2010', clientVersion: 'test', meta: { driverAdapterError: { cause: { kind: 'TransactionWriteConflict' } } },
    }));
    await expect(catalog.linkProduct(productId, 'image', { asset_id: assetId }, actorId)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogProductImages.create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('reports a primary-image collision without claiming the requested artwork is already linked', async () => {
    const { catalog, tx, audit } = fixture();
    tx.catalogProductImages.create.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('Unique primary', { code: 'P2002', clientVersion: 'test' }));
    const result = catalog.linkProduct(productId, 'image', { asset_id: assetId, is_primary: true }, actorId);
    await expect(result).rejects.toBeInstanceOf(ConflictException);
    await expect(result).rejects.toThrow('Artwork already linked or product already has a primary image');
    expect(tx.catalogProducts.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});
