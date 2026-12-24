export type GameProviderIdentity = {
  providerCode: string;
  externalGameId: string;
  externalPackageId?: string;
  internalProductId: string;
  internalVariantId?: string;
  capabilities: readonly ('quote' | 'validate-player' | 'top-up-status')[];
};

export interface GameProviderCatalogContract {
  listGames(): Promise<readonly GameProviderIdentity[]>;
}

export function canActivateMapping(input: { verification_state: string; region_match: string; input_match: string }) {
  const compatible = (value: string) => value === 'exact' || value === 'compatible';
  return input.verification_state === 'verified' && compatible(input.region_match) && compatible(input.input_match);
}
