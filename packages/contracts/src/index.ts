import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  error: z.object({ code: z.string().min(1), message: z.string().min(1) }),
  requestId: z.string().optional(),
  correlationId: z.string().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.string().regex(/^[a-z][a-zA-Z0-9_]*:(asc|desc)$/).optional(),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const catalogProductSchema = z.object({ id: z.string().uuid(), canonical_id: z.string(), market_id: z.string().uuid(), product_type: z.string(), slug: z.string(), name: z.string(), description: z.string().nullable(), status: z.string() });
export type CatalogProduct = z.infer<typeof catalogProductSchema>;
export const catalogPriceSchema = z.object({ currency_code: z.string().length(3), retail_minor: z.string().regex(/^\d+$/) });
export type CatalogPrice = z.infer<typeof catalogPriceSchema>;
export const catalogAvailabilitySchema = z.object({ available: z.boolean(), stock_available: z.number().int().nonnegative().nullable() });
export type CatalogAvailability = z.infer<typeof catalogAvailabilitySchema>;
export const catalogInputValidationSchema = z.object({ valid: z.boolean(), errors: z.record(z.string(), z.string()) });
export type CatalogInputValidation = z.infer<typeof catalogInputValidationSchema>;
export const catalogProductQuerySchema = paginationQuerySchema.extend({
  market: z.string().min(1).optional(),
  category: z.string().uuid().optional(),
  brand: z.string().uuid().optional(),
  productType: z.enum(['game', 'social_service', 'gear', 'membership', 'mobile', 'prepaid']).optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.enum(['newest', 'name']).default('newest'),
});
export type CatalogProductQuery = z.infer<typeof catalogProductQuerySchema>;
export const gameQuerySchema = catalogProductQuerySchema.omit({ market: true, brand: true, productType: true }).extend({ sort: z.enum(['newest', 'name']).default('newest') });
export type GameQuery = z.infer<typeof gameQuerySchema>;
export const gameServerSchema = z.object({ id: z.string().uuid(), region_code: z.string(), server_code: z.string(), label: z.string() });
export type GameServer = z.infer<typeof gameServerSchema>;
export const gameAvailabilitySchema = z.object({ available: z.boolean(), package_count: z.number().int().nonnegative() });
export type GameAvailability = z.infer<typeof gameAvailabilitySchema>;
export const socialServiceQuerySchema = catalogProductQuerySchema.omit({ market: true, brand: true, productType: true }).extend({ platform: z.string().uuid().optional(), kind: z.string().trim().max(60).optional(), sort: z.enum(['newest', 'name']).default('newest') });
export type SocialServiceQuery = z.infer<typeof socialServiceQuerySchema>;
export const socialServiceAvailabilitySchema = z.object({ available: z.boolean(), variant_count: z.number().int().nonnegative() });
export type SocialServiceAvailability = z.infer<typeof socialServiceAvailabilitySchema>;
export const socialPricePreviewRequestSchema = z.object({ quantity: z.string().regex(/^\d{1,10}$/), currency_code: z.string().regex(/^[A-Z]{3}$/) });
export type SocialPricePreviewRequest = z.infer<typeof socialPricePreviewRequestSchema>;
export const socialPricePreviewSchema = z.object({ currency_code: z.string().length(3), quantity: z.string().regex(/^\d+$/), price_basis_quantity: z.number().int().positive(), retail_minor: z.string().regex(/^\d+$/) });
export type SocialPricePreview = z.infer<typeof socialPricePreviewSchema>;
export const gameProviderMappingInputSchema = z.object({ provider_variant_id: z.string().uuid(), verification_state: z.enum(['pending', 'verified', 'rejected']).default('pending'), region_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown'), input_match: z.enum(['exact', 'compatible', 'unknown', 'mismatch']).default('unknown') });
export const socialProviderMappingInputSchema = gameProviderMappingInputSchema;
export type SocialProviderMappingInput = z.infer<typeof socialProviderMappingInputSchema>;
export type GameProviderMappingInput = z.infer<typeof gameProviderMappingInputSchema>;

export function paginatedResponseSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({ data: z.array(item), page: z.number().int(), pageSize: z.number().int(), total: z.number().int().nonnegative() });
}
