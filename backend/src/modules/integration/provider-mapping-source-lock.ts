import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';

/** Serialize ADS4U mapping creation with stored-service staging. */
export async function lockProviderMappingSource(tx: Prisma.TransactionClient, variantId: string) {
  const variant = await tx.integrationProviderVariants.findUnique({ where: { id: variantId }, select: {
    provider_product_id: true, relatedProviderProductId: { select: {
      relatedProviderAccountId: { select: { relatedProviderId: { select: { code: true } } } },
    } },
  } });
  if (!variant) throw new NotFoundException('Provider variant not found');
  if (variant.relatedProviderProductId.relatedProviderAccountId.relatedProviderId.code !== 'ads4u') return;
  const sourceId = variant.provider_product_id;
  await tx.$queryRaw`SELECT id FROM integration.provider_products WHERE id = ${sourceId}::uuid FOR UPDATE`;
  const existing = await tx.integrationProviderMappings.findFirst({
    where: { relatedProviderVariantId: { provider_product_id: sourceId } }, select: { id: true },
  });
  if (existing) throw new ConflictException('Stored service already has a catalog mapping');
}
