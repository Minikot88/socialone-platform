import type { SchemaObject } from '@nestjs/swagger';
import { catalogVariantUpdateOpenApi } from '../catalog/catalog-variant.openapi.js';
import { utcDateTimeOpenApi as utcDateTime } from '../../common/openapi-datetime.js';

const uuid = { type: 'string', format: 'uuid' };
const boundedQuantity = { type: 'integer', minimum: 1, maximum: 1_000_000_000 };

function trimmedString(maximum: number, optionalEmpty = false) {
  const nonempty = `\\S(?:[\\s\\S]{0,${maximum - 2}}\\S)?`;
  return {
    type: 'string',
    pattern: `^\\s*(?:${nonempty})${optionalEmpty ? '?' : ''}\\s*$`,
    description: `The server trims whitespace and accepts ${optionalEmpty ? '0' : '1'} to ${maximum} characters after trimming.`,
  };
}

const serviceProperties = {
  market_id: uuid,
  platform_brand_id: uuid,
  service_kind: trimmedString(80),
  slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', maxLength: 160 },
  name: trimmedString(240),
  description: { type: 'string', maxLength: 10000 },
  min_quantity: boundedQuantity,
  max_quantity: { ...boundedQuantity, description: 'Must be at least the minimum quantity.' },
  refill_supported: { type: 'boolean' },
  cancel_supported: { type: 'boolean' },
  compliance_review: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
  status: { type: 'string', enum: ['draft', 'published', 'archived'], description: 'Publishing requires approved compliance review.' },
};

export const socialAdminListOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['data', 'page', 'pageSize', 'total'],
  properties: {
    page: { type: 'integer', minimum: 1 },
    pageSize: { type: 'integer', minimum: 1, maximum: 100 },
    total: { type: 'integer', minimum: 0 },
    data: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'slug', 'name', 'status', 'created_at', 'published_at', 'fromSocialServiceDetailsProductId'],
        properties: {
          id: uuid, slug: { type: 'string' }, name: { type: 'string' },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] },
          created_at: { type: 'string', format: 'date-time' },
          published_at: { type: 'string', format: 'date-time', nullable: true },
          fromSocialServiceDetailsProductId: {
            type: 'object',
            additionalProperties: false,
            required: ['platform_brand_id', 'service_kind', 'compliance_review'],
            properties: {
              platform_brand_id: uuid, service_kind: { type: 'string' },
              compliance_review: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
            },
          },
        },
      },
    },
  },
};

export const socialServiceCreateOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['market_id', 'platform_brand_id', 'service_kind', 'slug', 'name', 'min_quantity', 'max_quantity'],
  properties: {
    ...serviceProperties,
    refill_supported: { ...serviceProperties.refill_supported, default: false },
    cancel_supported: { ...serviceProperties.cancel_supported, default: false },
    compliance_review: { ...serviceProperties.compliance_review, default: 'pending' },
    status: { ...serviceProperties.status, default: 'draft' },
  },
};

export const socialServiceUpdateOpenApi = {
  type: 'object',
  additionalProperties: false,
  minProperties: 1,
  description: 'Omitted fields retain their current values. Review and publication require the current expected_version. A changed review on a published service returns it to draft; publish separately after approval. Stale versions return 409.',
  properties: { ...serviceProperties, expected_version: { type: 'integer', minimum: 1, maximum: 2147483647 } },
};

const inputFields = {
  type: 'array',
  minItems: 1,
  maxItems: 50,
  description: 'Field keys and labels must not request Social account credentials.',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['field_key', 'label', 'value_type'],
    properties: {
      field_key: { type: 'string', pattern: '^[a-z][a-z0-9_]{0,63}$' },
      label: { type: 'string', minLength: 1, maxLength: 120 },
      value_type: { type: 'string', enum: ['text', 'integer', 'decimal', 'boolean', 'select'] },
      required: { type: 'boolean', default: true },
      sensitive: { type: 'boolean', default: false },
      validation: {
        type: 'object', additionalProperties: true, default: {},
        description: 'Configured validation values for this field. Supported runtime rules include min, max, pattern and options.',
      },
      sort_order: { type: 'integer', minimum: 0, default: 0 },
    },
  },
};

const variantProperties = {
  sku: trimmedString(120),
  name: trimmedString(240),
  unit_id: uuid,
  quantity: { type: 'string', pattern: '^\\d+(\\.\\d{1,8})?$' },
  fulfillment_mode: { type: 'string', enum: ['automatic', 'manual', 'redirect'] },
  status: { type: 'string', enum: ['active', 'inactive', 'retired'] },
  min_quantity: boundedQuantity,
  max_quantity: { ...boundedQuantity, description: 'Must be at least the minimum quantity.' },
  quantity_step: boundedQuantity,
  price_basis_quantity: boundedQuantity,
  estimated_delivery: trimmedString(300, true),
  conditions: trimmedString(2000, true),
  sort_order: { type: 'integer', minimum: 0 },
  input_fields: inputFields,
};

export const socialVariantCreateOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['sku', 'name', 'unit_id', 'quantity', 'min_quantity', 'max_quantity', 'price_basis_quantity', 'input_fields'],
  properties: {
    ...variantProperties,
    fulfillment_mode: { ...variantProperties.fulfillment_mode, default: 'automatic' },
    status: { ...variantProperties.status, default: 'active' },
    quantity_step: { ...variantProperties.quantity_step, default: 1 },
    sort_order: { ...variantProperties.sort_order, default: 0 },
  },
};

export const socialVariantUpdateOpenApi: SchemaObject = {
  oneOf: [catalogVariantUpdateOpenApi.oneOf![0]!, {
  type: 'object' as const,
  additionalProperties: false,
  description: 'Omitted fields retain their current values. Status changes require the guarded status-only body. The resulting maximum quantity must be at least the resulting minimum quantity.',
  properties: { sku: variantProperties.sku, name: variantProperties.name, unit_id: variantProperties.unit_id, quantity: variantProperties.quantity,
    fulfillment_mode: variantProperties.fulfillment_mode, min_quantity: variantProperties.min_quantity, max_quantity: variantProperties.max_quantity,
    quantity_step: variantProperties.quantity_step, price_basis_quantity: variantProperties.price_basis_quantity, estimated_delivery: variantProperties.estimated_delivery,
    conditions: variantProperties.conditions, sort_order: variantProperties.sort_order, input_fields: variantProperties.input_fields },
  }],
};

export const socialVariantPriceOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['currency_code', 'retail_minor', 'effective_from'],
  properties: {
    currency_code: { type: 'string', pattern: '^[A-Z]{3}$' },
    retail_minor: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
    effective_from: utcDateTime,
    effective_until: { ...utcDateTime, description: `${utcDateTime.description} Must follow effective_from.` },
  },
};
