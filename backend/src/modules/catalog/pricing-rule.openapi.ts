import type { SchemaObject } from '@nestjs/swagger';

const uuid = { type: 'string', format: 'uuid' } as const;
export const pricingRuleBodyOpenApi: SchemaObject = {
  type: 'object', additionalProperties: false, required: ['currency_code', 'rule_type'],
  properties: {
    global_scope: { type: 'boolean', default: false }, provider_id: uuid, category_id: uuid,
    market_id: uuid, product_id: uuid, variant_id: uuid,
    currency_code: { type: 'string', pattern: '^[A-Z]{3}$' },
    rule_type: { type: 'string', enum: ['markup_rate', 'markup_fixed', 'fixed_price'] },
    rate: { type: 'string', pattern: '^\\d{1,3}(\\.\\d{1,8})?$' },
    fixed_minor: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
    minimum_minor: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, default: 0 },
    priority: { type: 'integer', minimum: 0, maximum: 10000, default: 100 }, active: { type: 'boolean', default: false },
  },
  oneOf: [
    { required: ['global_scope'], properties: { global_scope: { type: 'boolean', enum: [true] } } },
    ...['provider_id', 'category_id', 'market_id', 'product_id', 'variant_id'].map(field => ({ required: [field] })),
  ],
  allOf: [{ oneOf: [
    { required: ['rate'], properties: { rule_type: { type: 'string', enum: ['markup_rate'] } } },
    { required: ['fixed_minor'], properties: { rule_type: { type: 'string', enum: ['markup_fixed', 'fixed_price'] } } },
  ] }],
};
