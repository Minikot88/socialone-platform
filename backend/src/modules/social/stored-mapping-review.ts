import { ConflictException, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';

export const storedMappingReviewInput = z.object({
  expected_verification_state: z.literal('pending'),
  verification_state: z.enum(['verified', 'rejected']),
  region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']),
  input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']),
}).strict().refine(input => input.verification_state !== 'verified' ||
  (['exact', 'compatible'].includes(input.region_match) && ['exact', 'compatible'].includes(input.input_match)),
'Verified mappings require compatible region and input');

const versionedSocialReviewInput = z.object({
  expected_product_version: z.number().int().min(1).max(2147483646),
  expected_verification_state: z.literal('pending'),
  verification_state: z.enum(['verified', 'rejected']),
  region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']),
  input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']),
}).strict();

/** Review a pending social mapping without activating or publishing it. */
export async function reviewStoredSocialMapping(prisma: PrismaService, audit: AuditService, id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
  const mappingId = z.string().uuid().parse(id);
  const { expected_product_version, ...body } = versionedSocialReviewInput.parse(raw);
  const input = storedMappingReviewInput.parse(body);
  return prisma.$transaction(async tx => {
    const mapping = await tx.integrationProviderMappings.findUnique({ where: { id: mappingId }, select: {
      region_match: true, input_match: true, internal_variant_id: true, provider_variant_id: true,
      relatedInternalVariantId: { select: { product_id: true, relatedProductId: { select: { product_type: true } } } },
    } });
    if (!mapping || mapping.relatedInternalVariantId.relatedProductId.product_type !== 'social_service') throw new NotFoundException('Social mapping not found');
    const productId = mapping.relatedInternalVariantId.product_id;
    const [product] = await tx.$queryRaw<{ id: string; status: string; row_version: number }[]>`SELECT id, status, row_version FROM catalog.products WHERE id = ${productId}::uuid FOR UPDATE`;
    if (!product || product.status !== 'draft' || product.row_version !== expected_product_version) throw new ConflictException('Product changed; reload before reviewing');
    const result = await tx.integrationProviderMappings.updateMany({
      where: { id: mappingId, internal_variant_id: mapping.internal_variant_id, provider_variant_id: mapping.provider_variant_id,
        verification_state: input.expected_verification_state, active: false },
      data: { verification_state: input.verification_state, region_match: input.region_match, input_match: input.input_match,
        reviewed_by: actorId, reviewed_at: new Date(), active: false },
    });
    if (!result.count) throw new ConflictException('Mapping changed; reload before reviewing');
    await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    await audit.record({ actorUserId: actorId, actorType: 'user', action: 'social.provider_mapping.review',
      entitySchema: 'integration', entityType: 'provider_mappings', entityId: mappingId, outcome: 'success', requestId, correlationId,
      changes: [{ fieldName: 'verification_state', before: 'pending', after: input.verification_state },
        { fieldName: 'region_match', before: mapping.region_match, after: input.region_match },
        { fieldName: 'input_match', before: mapping.input_match, after: input.input_match }] }, tx);
    return { id: mappingId, product_id: productId, product_version: expected_product_version + 1, verification_state: input.verification_state,
      region_match: input.region_match, input_match: input.input_match, active: false };
  });
}
