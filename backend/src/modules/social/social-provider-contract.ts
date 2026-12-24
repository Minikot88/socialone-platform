export type SocialProviderServiceIdentity = {
  providerCode: string;
  externalServiceId: string;
  internalProductId: string;
  externalVariantId: string;
  internalVariantId: string;
  providerRate: string;
  currencyCode: string;
  rateUnit: string;
  minimumQuantity?: string;
  maximumQuantity?: string;
  availability: string;
  capabilities: readonly string[];
};

export interface SocialProviderCatalogContract {
  listServices(): Promise<readonly SocialProviderServiceIdentity[]>;
}

export function providerMappingMayActivate(input: { verification_state: string; region_match: string; input_match: string }) {
  return input.verification_state === 'verified' && ['exact', 'compatible'].includes(input.region_match) && ['exact', 'compatible'].includes(input.input_match);
}
