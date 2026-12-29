import type { SchemaObject } from '@nestjs/swagger';
import { catalogPublicationBlockerSchema } from '@socialone/contracts';

export const publicationBlockers = catalogPublicationBlockerSchema.options;

export const publicationReadinessOpenApi: SchemaObject = {
  type: 'object', additionalProperties: false, required: ['product_id', 'eligible', 'blockers'],
  properties: {
    product_id: { type: 'string', format: 'uuid' }, eligible: { type: 'boolean' },
    blockers: { type: 'array', items: { type: 'string', enum: [...publicationBlockers] } },
  },
};
