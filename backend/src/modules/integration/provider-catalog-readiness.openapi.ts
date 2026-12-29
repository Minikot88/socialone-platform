import { catalogReadinessBlockers } from './provider-catalog-readiness.js';

const count = { type: 'integer' as const, minimum: 0 };
const counts = { type: 'object' as const, additionalProperties: count };
const priceRecord = {
  type: 'object' as const, additionalProperties: false, required: ['currency_code', 'pricing_basis', 'count'],
  properties: { currency_code: { type: 'string' as const }, pricing_basis: { type: 'string' as const }, count },
};
const fields = {
  provider: { type: 'string' as const, enum: ['rexzy', 'ads4u', 'byshop'] },
  observed_at: { type: 'string' as const, format: 'date-time' },
  source: { type: 'string' as const, enum: ['stored_read_only'] },
  provider_products: count, provider_product_states: counts,
  last_complete_snapshot: {
    type: 'object' as const, nullable: true, additionalProperties: false, required: ['finished_at', 'items_seen'],
    properties: { finished_at: { type: 'string' as const, format: 'date-time', nullable: true }, items_seen: count },
  },
  provider_variants: count, provider_variant_availability: counts,
  provider_price_records: { type: 'array' as const, items: priceRecord },
  mappings: count, verified_compatible_mappings: count, active_verified_mappings: count,
  mapped_canonical_products: count, public_mapped_products: count,
  active_canonical_variants: count, priced_canonical_variants: count, public_priced_active_variants: count,
  blockers: { type: 'array' as const, items: { type: 'string' as const, enum: [...catalogReadinessBlockers] } },
  data_written: { type: 'boolean' as const, enum: [false] },
};

export const catalogReadinessOpenApi = {
  type: 'object' as const, additionalProperties: false, required: Object.keys(fields), properties: fields,
};
