type SocialQuantityVariant = {
  min_quantity?: number;
  max_quantity?: number;
  quantity_step?: number;
};

export function socialQuantityBounds(
  variant: SocialQuantityVariant | undefined,
  serviceMax?: number,
) {
  return {
    min: variant?.min_quantity ?? 1,
    max: variant?.max_quantity ?? serviceMax,
    step: variant?.quantity_step ?? 1,
  };
}
