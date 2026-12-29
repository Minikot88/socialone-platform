export type MembershipPrice = { currency_code: string; retail_minor: string }

export type MembershipPlan = {
  id: string
  name: string
  fromCatalogPricesVariantId?: MembershipPrice[]
  fromDigitalMembershipDetailsVariantId?: {
    duration_days: number
    relatedMembershipBrandId?: { name: string }
  } | null
}

export type MembershipProduct = {
  id: string
  name: string
  description?: string | null
  fromCatalogProductVariantsProductId?: MembershipPlan[]
}
