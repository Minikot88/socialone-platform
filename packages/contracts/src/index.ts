import { z } from 'zod';

export const catalogPublicationBlockerSchema = z.enum([
  'MARKET_DISABLED', 'ACTIVE_CATEGORY_REQUIRED', 'COMPLIANCE_APPROVAL_REQUIRED',
  'EFFECTIVE_RETAIL_PRICE_REQUIRED', 'VERIFIED_AVAILABLE_VARIANT_REQUIRED', 'APPROVED_PRICE_POLICY_REQUIRED', 'PRICE_POLICY_MATCH_REQUIRED', 'DISTRIBUTION_RIGHTS_REQUIRED',
]);
export const catalogPublicationReadinessSchema = z.object({
  product_id: z.string().uuid(), eligible: z.boolean(), blockers: z.array(catalogPublicationBlockerSchema),
}).strict().refine(value => value.eligible === (value.blockers.length === 0), 'Inconsistent publication readiness');
export type CatalogPublicationReadiness = z.infer<typeof catalogPublicationReadinessSchema>;

export function isPrivateStorefrontPath(path: string): boolean {
  return /^\/(?:[a-z]{2}(?:-[a-z0-9]{2,8})*\/)?(?:account|admin|auth|cart|checkout|notifications|orders|receipts|wallet|support|loyalty|referral|check-in)(?:\/|$)/iu.test(path);
}

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.string().datetime(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const financeWalletSchema = z.object({ id: z.string().uuid(), currency_code: z.string().length(3), ledger_scope: z.string(), balance_minor: z.string().regex(/^\d+$/), available_minor: z.string().regex(/^\d+$/), reserved_minor: z.string().regex(/^\d+$/), row_version: z.string().regex(/^\d+$/), status: z.string() });
export type FinanceWallet = z.infer<typeof financeWalletSchema>;
export const financePaymentReadinessSchema = z.object({ available: z.boolean(), enabledMethodCount: z.number().int().nonnegative(), reason: z.string() });
export type FinancePaymentReadiness = z.infer<typeof financePaymentReadinessSchema>;
export const financeMoneyRecordSchema = z.object({ id: z.string().uuid(), amount_minor: z.string().regex(/^\d+$/), currency_code: z.string().length(3), status: z.string(), created_at: z.string().datetime() });
export type FinanceMoneyRecord = z.infer<typeof financeMoneyRecordSchema>;
const financeRefundFields = { amountMinor: z.string().regex(/^[1-9]\d{0,18}$/), reason: z.string().trim().min(3).max(500), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/) };
export const financeRefundRequestSchema = z.union([
  z.object({ ...financeRefundFields, paymentTransactionId: z.string().uuid() }).strict(),
  z.object({ ...financeRefundFields, orderId: z.string().uuid() }).strict(),
]);
export type FinanceRefundRequest = z.infer<typeof financeRefundRequestSchema>;
export const financeRefundResultSchema = z.object({ id: z.string().uuid(), amount_minor: z.string().regex(/^[1-9]\d*$/), currency_code: z.string().length(3), status: z.string(), created_at: z.string().datetime(), replayed: z.boolean() });
export type FinanceRefundResult = z.infer<typeof financeRefundResultSchema>;

export const providerCodeSchema = z.enum(['rexzy', 'ads4u', '24term', '24social']);
export const providerPageSchema = z.object({ page: z.number().int().positive(), pageSize: z.number().int().positive().max(100), total: z.number().int().nonnegative(), data: z.array(z.record(z.string(), z.unknown())) });
export const providerCatalogPreviewSchema = z.object({ provider: z.enum(['rexzy', 'ads4u']), system: z.string().optional(), count: z.number().int().nonnegative(), category_count: z.number().int().nonnegative().optional(), currency_hint: z.string().length(3).nullable().optional(), data_written: z.literal(false), sample: z.array(z.record(z.string(), z.unknown())) });
export type ProviderCode = z.infer<typeof providerCodeSchema>;
export type ProviderPage = z.infer<typeof providerPageSchema>;
export type ProviderCatalogPreview = z.infer<typeof providerCatalogPreviewSchema>;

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

export const digitalProductQuerySchema = paginationQuerySchema.extend({ q: z.string().trim().max(120).optional(), category: z.string().uuid().optional(), brand: z.string().uuid().optional(), country: z.string().regex(/^[A-Z]{2}$/).optional(), sort: z.enum(['newest', 'name']).default('newest') });
export type DigitalProductQuery = z.infer<typeof digitalProductQuerySchema>;
export const digitalAvailabilitySchema = z.object({ available: z.boolean(), variant_count: z.number().int().nonnegative(), fulfillment_ready: z.boolean(), catalog_available: z.boolean().optional() });
export type DigitalAvailability = z.infer<typeof digitalAvailabilitySchema>;
export const mobileTopupInputSchema = z.object({ mobile_number: z.string().min(1).max(40) });
export type MobileTopupInput = z.infer<typeof mobileTopupInputSchema>;
export const digitalPricePreviewSchema = z.object({ currency_code: z.string().length(3), retail_minor: z.string().regex(/^\d+$/) });
export type DigitalPricePreview = z.infer<typeof digitalPricePreviewSchema>;
export const digitalStockImportRequestSchema = z.object({ codes: z.array(z.string().min(1).max(512).refine((code) => code === code.trim() && ![...code].some((character) => { const point = character.codePointAt(0)!; return point <= 0x1f || point === 0x7f; }))).min(1).max(100), expires_at: z.string().datetime().optional() }).strict();
export type DigitalStockImportRequest = z.infer<typeof digitalStockImportRequestSchema>;
export const digitalStockImportResponseSchema = z.object({ imported: z.number().int().nonnegative(), duplicate_count: z.number().int().nonnegative() });
export type DigitalStockImportResponse = z.infer<typeof digitalStockImportResponseSchema>;
export const affiliateOfferSchema = z.object({ id: z.string().uuid(), destination_url: z.string().url().nullable(), valid_from: z.string().datetime(), valid_until: z.string().datetime().nullable(), relatedProgramId: z.object({ code: z.string(), name: z.string() }), relatedProductId: z.object({ id: z.string().uuid(), slug: z.string(), name: z.string(), description: z.string().nullable(), brand_id: z.string().uuid().nullable() }) });
export type AffiliateOffer = z.infer<typeof affiliateOfferSchema>;
export type GameProviderMappingInput = z.infer<typeof gameProviderMappingInputSchema>;

export const marketplaceListingQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(24), q: z.string().trim().max(120).optional(), game_id: z.string().uuid().optional(), category_id: z.string().uuid().optional(), brand_id: z.string().uuid().optional(), currency_code: z.string().regex(/^[A-Z]{3}$/).optional(), sort: z.enum(['newest', 'price_asc', 'price_desc', 'name']).default('newest') }).strict().superRefine((query, context) => { if ((query.sort === 'price_asc' || query.sort === 'price_desc') && !query.currency_code) context.addIssue({ code: 'custom', path: ['currency_code'], message: 'Price sorting requires a currency code' }); });
export type MarketplaceListingQuery = z.infer<typeof marketplaceListingQuerySchema>;
export const marketplaceGearQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(24), q: z.string().trim().max(120).optional(), category_id: z.string().uuid().optional(), brand_id: z.string().uuid().optional(), sort: z.enum(['newest', 'name']).default('newest') }).strict();
export type MarketplaceGearQuery = z.infer<typeof marketplaceGearQuerySchema>;

export const activityQuerySchema = paginationQuerySchema.extend({ q: z.string().trim().max(120).optional(), type: z.enum(['news', 'article', 'event', 'skin', 'guide', 'announcement']).optional(), category: z.string().trim().max(80).optional(), market_id: z.string().uuid().optional(), target_type: z.enum(['market', 'product', 'game']).optional(), target_id: z.string().uuid().optional(), placement: z.enum(['home_hero', 'home_banner', 'market_banner', 'game_detail_banner', 'event_banner']).optional(), featured: z.enum(['true', 'false']).transform((value) => value === 'true').optional(), sort: z.enum(['newest', 'oldest', 'start_date', 'display_order']).default('newest') }).strict().superRefine((value, context) => { if (value.target_id && !value.target_type) context.addIssue({ code: 'custom', path: ['target_type'], message: 'Target type is required with target id' }); });
export type ActivityQuery = z.infer<typeof activityQuerySchema>;
export const activityContentSchema = z.object({ title: z.string().trim().min(1).max(180), summary: z.string().trim().max(1000).optional(), content: z.string().max(30000).optional(), category: z.string().trim().max(80).optional(), target_url: z.string().max(2048).optional(), metadata: z.record(z.string(), z.unknown()).default({}) }).strict();
export const promotionEvaluationRequestSchema = z.object({ code: z.string().trim().min(1).max(64), market_id: z.string().uuid(), currency_code: z.string().regex(/^[A-Z]{3}$/), subtotal_minor: z.string().regex(/^(0|[1-9]\d{0,17})$/), items: z.array(z.object({ product_id: z.string().uuid(), variant_id: z.string().uuid().optional(), line_subtotal_minor: z.string().regex(/^(0|[1-9]\d{0,17})$/) }).strict()).min(1).max(100) }).strict();
export type PromotionEvaluationRequest = z.infer<typeof promotionEvaluationRequestSchema>;
export const promotionEvaluationResponseSchema = z.object({ eligible: z.boolean(), reason: z.string(), currency_code: z.string().optional(), discount_minor: z.string().regex(/^\d+$/).optional(), payable_minor: z.string().regex(/^\d+$/).optional(), promotion: z.object({ id: z.string().uuid(), code: z.string(), name: z.string() }).optional(), stacking: z.literal(false).optional(), redemption_reserved: z.literal(false).optional() });
export type PromotionEvaluationResponse = z.infer<typeof promotionEvaluationResponseSchema>;
const marketplaceSafeFeaturesSchema = z.record(z.string(), z.union([z.string().max(500), z.number().finite(), z.boolean()])).refine((fields) => Object.keys(fields).every((key) => /^[a-z][a-z0-9_-]{0,63}$/iu.test(key) && !/(password|token|secret|credential|authorization|api.?key|cookie|email|phone|contact)/iu.test(key)));
export const marketplaceListingInputSchema = z.object({ game_id: z.string().uuid(), title: z.string().trim().min(4).max(180), description: z.string().trim().min(20).max(8000), asking_price_minor: z.string().regex(/^[1-9]\d{0,14}$/), currency_code: z.string().regex(/^[A-Z]{3}$/), policy_accepted: z.literal(true), rank: z.string().trim().max(80).optional(), level: z.number().int().min(1).max(100000).optional(), region_code: z.string().trim().max(32).optional(), features: marketplaceSafeFeaturesSchema.default({}) }).strict();
export type MarketplaceListingInput = z.infer<typeof marketplaceListingInputSchema>;
export const marketplaceReportInputSchema = z.object({ reason_code: z.enum(['scam', 'prohibited', 'misleading', 'duplicate', 'unsafe_contact', 'other']), details: z.string().trim().max(2000).optional() }).strict();
export const marketplaceContactInputSchema = z.object({ channel: z.enum(['website', 'discord', 'telegram', 'email']), value: z.string().trim().min(3).max(500) }).strict();
export const marketplaceGearInputSchema = z.object({ market_id: z.string().uuid(), brand_id: z.string().uuid().optional(), manufacturer_brand_id: z.string().uuid().optional(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), status: z.enum(['draft', 'published', 'archived']).default('draft'), specifications: marketplaceSafeFeaturesSchema.default({}), warranty_months: z.number().int().min(0).max(1200).optional(), featured: z.boolean().default(false) }).strict();
export const marketplaceAffiliateInputSchema = z.object({ program_id: z.string().uuid(), destination_url: z.string().url().max(2048), valid_from: z.string().datetime(), valid_until: z.string().datetime().optional(), commission_rate: z.string().regex(/^(0(\.\d{1,5})?|1(\.0{1,5})?)$/).optional(), status: z.enum(['draft', 'active', 'inactive']).default('draft') }).strict();
export const marketplaceImageReferenceSchema = z.object({ id: z.string().uuid(), mime_type: z.string().startsWith('image/'), alt_text: z.string().nullable().optional(), sort_order: z.number().int().nonnegative().optional(), is_primary: z.boolean().optional() });
export const marketplaceAffiliateCardSchema = z.object({ id: z.string().uuid(), valid_from: z.string().datetime(), valid_until: z.string().datetime().nullable(), relatedProgramId: z.object({ code: z.string(), name: z.string(), network: z.string() }) });
export const marketplaceListingCardSchema = z.object({ id: z.string().uuid(), title: z.string(), description: z.string(), status: z.literal('published'), published_at: z.string().datetime().nullable(), details: z.object({ game: z.object({ slug: z.string(), name: z.string() }).nullable(), rank: z.string().nullable(), level: z.number().int().nullable(), region_code: z.string().nullable(), asking_price_minor: z.string().regex(/^[1-9]\d*$/).nullable(), currency_code: z.string().regex(/^[A-Z]{3}$/).nullable(), features: z.record(z.string(), z.unknown()) }).nullable(), images: z.array(z.object({ sort_order: z.number().int(), relatedAssetId: marketplaceImageReferenceSchema })), contact_channels: z.array(z.string()) });
export const marketplaceGearCardSchema = z.object({ id: z.string().uuid(), slug: z.string(), name: z.string(), description: z.string().nullable(), brand_id: z.string().uuid().nullable(), prices: z.array(z.object({ variant_id: z.string().uuid(), variant: z.string(), currency_code: z.string().regex(/^[A-Z]{3}$/), retail_minor: z.string().regex(/^\d+$/) })), affiliate_offers: z.array(marketplaceAffiliateCardSchema) });

export function paginatedResponseSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({ data: z.array(item), page: z.number().int(), pageSize: z.number().int(), total: z.number().int().nonnegative() });
}

export const commerceCartItemInputSchema = z.object({ variantId: z.string().uuid(), quantity: z.string().regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,8})?$/u), inputs: z.record(z.string(), z.unknown()).optional() }).strict();
export const commerceCheckoutRequestSchema = z.object({ cartId: z.string().uuid(), walletId: z.string().uuid(), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/u), promotionCode: z.string().trim().min(3).max(64).optional() }).strict();
export const commerceCheckoutPreviewQuerySchema = commerceCheckoutRequestSchema.pick({ cartId: true, promotionCode: true });
export interface CommerceCartSummary {
  cart_id: string;
  market_id: string;
  currency_code: string;
  subtotal_minor: string;
  discount_minor: string;
  total_minor: string;
  items: Array<{
    id: string;
    product_name: string;
    variant_name: string;
    quantity: string;
    line_total_minor: string;
    available: boolean;
    unlisted?: boolean;
  }>;
}
export type CommerceCartResult = CommerceCartSummary | { cart_id: null } | null;
export type CommerceCheckoutPreview = CommerceCartSummary & { promotion: PromotionEvaluationResponse | null };
export const commerceOrderSchema = z.object({ id: z.string().uuid(), order_number: z.string(), currency_code: z.string().length(3), status: z.string(), subtotal_minor: z.string().regex(/^\d+$/u), discount_minor: z.string().regex(/^\d+$/u), total_minor: z.string().regex(/^\d+$/u) }).passthrough();
export const notificationPreferenceSchema = z.object({ channel: z.literal('in_app'), notificationType: z.string().trim().min(1).max(80), enabled: z.boolean() }).strict();
export const supportTicketInputSchema = z.object({ subject: z.string().trim().min(3).max(180), body: z.string().trim().min(3).max(8000), categoryId: z.string().uuid().optional(), orderId: z.string().uuid().optional() }).strict();
export const supportReviewInputSchema = z.object({ orderItemId: z.string().uuid(), rating: z.number().int().min(1).max(5), body: z.string().trim().max(4000).optional(), imageAssetIds: z.array(z.string().uuid()).max(5).default([]) }).strict();
export const supportReviewReportInputSchema = z.object({ reasonCode: z.enum(['spam', 'harassment', 'misleading', 'privacy', 'other']), details: z.string().trim().max(1000).optional() }).strict();
export const supportReviewReportResolutionSchema = z.object({ status: z.enum(['reviewing', 'resolved', 'rejected']), moderationReason: z.string().trim().min(3).max(500), resolution: z.string().trim().min(3).max(1000).optional() }).strict();
export const reportScopeSchema = z.enum(['sales', 'orders', 'products', 'customers', 'payments', 'wallets', 'refunds', 'promotions', 'affiliates', 'support', 'audit']);
export type CommerceCartItemInput = z.infer<typeof commerceCartItemInputSchema>;
export type CommerceCheckoutRequest = z.infer<typeof commerceCheckoutRequestSchema>;
export type CommerceOrder = z.infer<typeof commerceOrderSchema>;
export type NotificationPreference = z.infer<typeof notificationPreferenceSchema>;
export type SupportTicketInput = z.infer<typeof supportTicketInputSchema>;
export type SupportReviewInput = z.infer<typeof supportReviewInputSchema>;
export type SupportReviewReportInput = z.infer<typeof supportReviewReportInputSchema>;
export type SupportReviewReportResolution = z.infer<typeof supportReviewReportResolutionSchema>;
export type ReportScope = z.infer<typeof reportScopeSchema>;
