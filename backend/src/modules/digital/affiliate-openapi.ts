import type { SchemaObject } from '@nestjs/swagger';
import { utcDateTimeOpenApi } from '../../common/openapi-datetime.js';

const uuid = { type: 'string', format: 'uuid' };
const httpsUrl = { type: 'string', format: 'uri', maxLength: 2048, description: 'HTTPS URL without embedded credentials.' };
const programStatus = { type: 'string', enum: ['inactive', 'active', 'suspended'] };
const offerStatus = { type: 'string', enum: ['draft', 'active', 'inactive'] };
const programProperties = {
  code: { type: 'string', minLength: 1, maxLength: 80 },
  name: { type: 'string', minLength: 1, maxLength: 160 },
  network: { type: 'string', minLength: 1, maxLength: 120 },
  status: programStatus,
  terms_url: httpsUrl,
};
const offerEditProperties = {
  destination_url: httpsUrl,
  commission_rate: { type: 'string', pattern: '^(0(\\.\\d{1,5})?|1(\\.0{1,5})?)$' },
  valid_from: utcDateTimeOpenApi,
  valid_until: { ...utcDateTimeOpenApi, description: `${utcDateTimeOpenApi.description} Must follow the supplied or persisted start.` },
};

export const affiliateProgramCreateBody = {
  type: 'object', additionalProperties: false, required: ['code', 'name', 'network'],
  properties: { ...programProperties, status: { ...programStatus, default: 'inactive' } },
};
export const affiliateProgramUpdateBody: SchemaObject = {
  oneOf: [
    {
      type: 'object', additionalProperties: false, required: ['status', 'expected_status', 'expected_version'],
      properties: {
        status: programStatus, expected_status: programStatus,
        expected_version: { type: 'string', description: 'Exact version returned by the admin program list. Stale values return 409.' },
      },
    },
    {
      type: 'object', additionalProperties: false, minProperties: 1,
      properties: { code: programProperties.code, name: programProperties.name, network: programProperties.network, terms_url: programProperties.terms_url },
    },
  ],
};
export const affiliateOfferCreateBody = {
  type: 'object', additionalProperties: false,
  required: ['program_id', 'market_id', 'slug', 'name', 'destination_url', 'valid_from'],
  properties: {
    program_id: { ...uuid, description: 'An active affiliate program.' }, market_id: uuid, brand_id: uuid,
    slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', maxLength: 99, description: 'Fits the canonical product ID with its affiliate membership prefix.' },
    name: { type: 'string', minLength: 1, maxLength: 240 }, description: { type: 'string', maxLength: 10000 },
    ...offerEditProperties, status: { ...offerStatus, default: 'draft' },
  },
};
export const affiliateOfferUpdateBody = {
  type: 'object', additionalProperties: false, minProperties: 1, properties: offerEditProperties,
};
export const affiliateOfferStatusBody = {
  type: 'object', additionalProperties: true, required: ['status'],
  properties: { status: { ...offerStatus, description: 'Activating an offer requires an active program.' } },
};
