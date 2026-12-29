import type { SchemaObject } from '@nestjs/swagger';
import { catalogVariantUpdateOpenApi } from './catalog-variant.openapi.js';

const uuid = { type: 'string', format: 'uuid' };
const inputFields = {
  type: 'array', minItems: 1, maxItems: 50,
  items: {
    type: 'object', additionalProperties: false, required: ['field_key', 'label', 'value_type'],
    properties: {
      field_key: { type: 'string', pattern: '^[a-z][a-z0-9_]{0,63}$' },
      label: { type: 'string', minLength: 1, maxLength: 120 },
      value_type: { type: 'string', enum: ['text', 'integer', 'decimal', 'boolean', 'select'] },
      required: { type: 'boolean', default: true }, sensitive: { type: 'boolean', default: false },
      validation: { type: 'object', additionalProperties: true, description: 'Configured field validation rules.' },
      sort_order: { type: 'integer', minimum: 0, default: 0 },
    },
  },
};
const common = {
  sku: { type: 'string', minLength: 1, maxLength: 120 },
  name: { type: 'string', minLength: 1, maxLength: 240 }, unit_id: uuid,
  quantity: { type: 'string', pattern: "\\d+(\\.\\d{1,8})?$" },
  fulfillment_mode: { type: 'string', enum: ['automatic', 'manual', 'redirect'] },
  sort_order: { type: 'integer', minimum: 0 }, input_fields: inputFields,
};
const guarded = catalogVariantUpdateOpenApi.oneOf![0]!;
function edit(properties: NonNullable<SchemaObject['properties']>) {
  return { type: 'object', additionalProperties: false, minProperties: 1, properties } satisfies SchemaObject;
}
export const gamePackageUpdateOpenApi: SchemaObject = {
  oneOf: [guarded, edit({ ...common, game_currency: { type: 'string', maxLength: 80 }, region_code: { type: 'string', maxLength: 40 } })],
};
const currency = { type: 'string', pattern: '^[A-Z]{3}$' };
const denomination = { type: 'string', pattern: "\\d{1,18}$" };
export const digitalVariantUpdateOpenApi: SchemaObject = {
  anyOf: [
    guarded,
    edit({ ...common, membership_brand_id: uuid, duration_days: { type: 'integer', minimum: 1, maximum: 36500 }, delivery_method: { type: 'string', enum: ['code', 'account', 'manual'] } }),
    edit({ ...common, operator_brand_id: uuid, denomination_minor: denomination, currency_code: currency }),
    edit({ ...common, denomination_minor: denomination, currency_code: currency, redemption_terms: { type: 'string', maxLength: 4000 }, validity_days: { type: 'integer', minimum: 1, maximum: 36500 } }),
  ],
  description: 'Fields depend on the type path parameter. Status changes require the guarded status-only body.',
};
