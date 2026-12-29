import type { Prisma } from '../../generated/prisma/client.js';

export function isPublicDistributionEnabled(): boolean {
  return process.env.CATALOG_DISTRIBUTION_RIGHTS_ENABLED === 'true';
}

// Public reads stay closed until the additive rights migration is applied and enabled.
export function distributionPublicWhere(): Prisma.CatalogProductsWhereInput {
  if (!isPublicDistributionEnabled()) return { AND: [{ id: { in: [] } }] };
  return { fromCatalogDistributionApprovalProductId: { is: {
    status: 'approved', OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }],
  } } };
}

export const publicProductWhere: Prisma.CatalogProductsWhereInput = {
  status: 'published',
  published_at: { not: null },
  relatedMarketId: { active: true },
  get AND() { return [distributionPublicWhere(), { OR: [
    { product_type: { not: 'social_service' } },
    { fromSocialServiceDetailsProductId: { is: { compliance_review: 'approved' } } },
  ] }]; },
};
