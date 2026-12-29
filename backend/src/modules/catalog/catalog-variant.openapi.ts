import type { SchemaObject } from '@nestjs/swagger';

const status = { type: 'string' as const, enum: ['active', 'inactive', 'retired'] };

export const catalogVariantUpdateOpenApi: SchemaObject = {
  oneOf: [
    {
      type: 'object' as const,
      additionalProperties: false,
      required: ['status', 'expected_status', 'expected_product_version'],
      description: 'Status-only update. A stale status or parent product version returns 409. The status, product version and audit event are committed together.',
      properties: { status, expected_status: status, expected_product_version: { type: 'integer', minimum: 1, maximum: 2147483646 } },
    },
    {
      type: 'object' as const,
      additionalProperties: false,
      minProperties: 1,
      description: 'Partial non-status variant update. Status changes require the guarded contract.',
      properties: {
        sku: { type: 'string' as const, minLength: 1, maxLength: 120 },
        name: { type: 'string' as const, minLength: 1, maxLength: 240 },
        unit_id: { type: 'string' as const, format: 'uuid' },
        quantity: { type: 'string' as const, pattern: '^\\d+(\\.\\d{1,8})?$' },
        fulfillment_mode: { type: 'string' as const, enum: ['automatic', 'manual', 'redirect'] },
        sort_order: { type: 'integer' as const, minimum: 0 },
      },
    },
  ],
};
