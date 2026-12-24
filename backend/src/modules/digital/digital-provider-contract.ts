export type DigitalProviderCatalogContract = {
  providerCode: string;
  providerAccountId: string;
  externalProductId: string;
  externalVariantId: string;
  capabilities: readonly string[];
  costRate: string;
  currencyCode: string;
  rateUnit: string;
  regionCodes: readonly string[];
  inputKeys: readonly string[];
  deliveryMethod: string;
  availability: string;
};

export function canActivateDigitalMapping(input: { verification_state: string; region_match: string; input_match: string }) {
  return input.verification_state === 'verified' && ['exact', 'compatible'].includes(input.region_match) && ['exact', 'compatible'].includes(input.input_match);
}
