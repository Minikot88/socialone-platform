import { ConflictException, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { isTransactionWriteConflict } from '../finance/finance-transaction-conflict.js';
import { storedMappingReviewInput } from '../social/stored-mapping-review.js';
import { providerMappingMayActivate } from '../social/social-provider-contract.js';

const uuid = z.string().uuid();
const versionInput = z.number().int().min(1).max(2_147_483_646);
const reviewEnvelope = z.object({ expected_product_version: versionInput }).passthrough();
const activationInput = z.object({ expected_product_version: versionInput, expected_active: z.boolean(), active: z.boolean() }).strict()
  .refine(input => input.expected_active !== input.active, 'An activation change is required');

/** Review or activate a stored mapping without publishing its product. */
export async function changeStoredProviderMapping(
  prisma: PrismaService, audit: AuditService, provider: 'rexzy' | 'ads4u' | 'byshop',
  id: string, operation: 'review' | 'activation', raw: unknown, actorId: string, requestId?: string, correlationId?: string,
) {
  const mappingId = uuid.parse(id);
  const envelope = operation === 'review' ? reviewEnvelope.parse(raw) : undefined;
  const { expected_product_version: reviewVersion, ...reviewBody } = envelope ?? {};
  const review = operation === 'review' ? storedMappingReviewInput.parse(reviewBody) : undefined;
  const activation = operation === 'activation' ? activationInput.parse(raw) : undefined;
  const expectedVersion = reviewVersion ?? activation!.expected_product_version;
  return prisma.$transaction(async tx => {
    const mapping = await tx.integrationProviderMappings.findUnique({ where: { id: mappingId }, select: {
      internal_variant_id: true, provider_variant_id: true, verification_state: true, region_match: true, input_match: true, active: true,
      relatedInternalVariantId: { select: { product_id: true } },
      relatedProviderVariantId: { select: { relatedProviderProductId: { select: {
        relatedProviderAccountId: { select: { relatedProviderId: { select: { code: true } } } },
      } } } },
    } });
    if (!mapping || mapping.relatedProviderVariantId.relatedProviderProductId.relatedProviderAccountId.relatedProviderId.code !== provider) {
      throw new NotFoundException('Provider mapping not found');
    }
    const productId = mapping.relatedInternalVariantId.product_id;
    const [product] = await tx.$queryRaw<{ id: string; status: string; row_version: number }[]>`
      SELECT p.id, p.status, p.row_version FROM catalog.products p
      JOIN catalog.product_variants v ON v.product_id = p.id
      WHERE p.id = ${productId}::uuid AND v.id = ${mapping.internal_variant_id}::uuid FOR UPDATE OF p, v
    `;
    if (!product || product.status !== 'draft') throw new ConflictException('Only draft product mappings can be changed');
    if (product.row_version !== expectedVersion) throw new ConflictException('Product changed; reload before updating');
    if (review && (mapping.verification_state !== 'pending' || mapping.active)) throw new ConflictException('Mapping changed; reload before reviewing');
    if (activation && (mapping.active !== activation.expected_active ||
      (activation.active && !providerMappingMayActivate(mapping)))) {
      throw new ConflictException('Mapping is not eligible for this activation change');
    }
    const result = await tx.integrationProviderMappings.updateMany({
      where: { id: mappingId, internal_variant_id: mapping.internal_variant_id, provider_variant_id: mapping.provider_variant_id,
        verification_state: mapping.verification_state, region_match: mapping.region_match, input_match: mapping.input_match, active: mapping.active },
      data: review ? { verification_state: review.verification_state, region_match: review.region_match, input_match: review.input_match,
        reviewed_by: actorId, reviewed_at: new Date(), active: false } : { active: activation!.active },
    });
    if (result.count !== 1) throw new ConflictException('Mapping changed; reload before updating');
    await tx.catalogProducts.update({ where: { id: productId }, data: { row_version: { increment: 1 } } });
    const after = { verification_state: review?.verification_state ?? mapping.verification_state,
      region_match: review?.region_match ?? mapping.region_match, input_match: review?.input_match ?? mapping.input_match,
      active: activation?.active ?? false };
    await audit.record({ actorUserId: actorId, actorType: 'user', action: 'catalog.provider_mapping.' + operation,
      entitySchema: 'integration', entityType: 'provider_mappings', entityId: mappingId, outcome: 'success', requestId, correlationId,
      changes: (['verification_state', 'region_match', 'input_match', 'active'] as const)
        .filter(key => mapping[key] !== after[key]).map(key => ({ fieldName: key, before: String(mapping[key]), after: String(after[key]) })),
    }, tx);
    return { id: mappingId, product_id: productId, product_version: expectedVersion + 1, ...after };
  }, { isolationLevel: 'Serializable' }).catch((error: unknown) => {
    if (isTransactionWriteConflict(error)) throw new ConflictException('Product changed; reload before updating');
    throw error;
  });
}
