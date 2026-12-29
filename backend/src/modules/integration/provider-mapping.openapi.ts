const match = { type: 'string', enum: ['exact', 'compatible', 'unknown', 'mismatch'], default: 'unknown' };

export const createProviderMappingOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['provider_variant_id'],
  description: 'A mapping activates automatically only when verification is verified and both matches are exact or compatible.',
  properties: {
    provider_variant_id: { type: 'string', format: 'uuid' },
    verification_state: { type: 'string', enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    region_match: match,
    input_match: match,
  },
};

export const updateProviderMappingStatusOpenApi = {
  type: 'object',
  additionalProperties: false,
  required: ['active'],
  properties: {
    active: { type: 'boolean', description: 'Activation requires verified status and exact or compatible region and input matches.' },
  },
};
