import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { CatalogService } from '../catalog/catalog.service.js';

/** All mapping writers serialize with publication and other product mutations. */
export async function lockMappingProduct(tx: Prisma.TransactionClient, variantId: string, type: string) {
  const [product] = await tx.$queryRaw<{ id: string; status: string }[]>`
    SELECT p.id, p.status FROM catalog.products p
    JOIN catalog.product_variants v ON v.product_id = p.id
    WHERE v.id = ${variantId}::uuid AND p.product_type = ${type} FOR UPDATE OF p, v
  `;
  if (!product) throw new NotFoundException('Product variant not found');
  return product;
}

export async function finishMappingProduct(tx: Prisma.TransactionClient, catalog: CatalogService,
  product: { id: string; status: string }) {
  await tx.catalogProducts.update({ where: { id: product.id }, data: { row_version: { increment: 1 } } });
  if (product.status === 'published') await catalog.assertPublicationEligible(tx, product.id);
}

export function mappingWriteConflict(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    throw new ConflictException('Provider mapping changed; reload before updating');
  }
  throw error;
}
