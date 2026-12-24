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

export function paginatedResponseSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({ data: z.array(item), page: z.number().int(), pageSize: z.number().int(), total: z.number().int().nonnegative() });
}
