import { inject, shallowRef, type InjectionKey, type ShallowRef } from 'vue'
import type { Article, Catalog } from './services/market'
import type { SocialOffer } from './features/social-services/services/social-catalog'
import type { StorefrontSearchPage } from './features/catalog/services/storefront-search'
import type { AffiliateOfferSearchItem, AffiliateMarket } from './features/affiliate/services/affiliate-search'
export interface PublicAffiliateOffer extends AffiliateOfferSearchItem {
 is_sample?: boolean
 provider_name?: string | null; source_name?: string | null; source_url?: string | null; destination_url?: string | null
 image_url?: string | null
}
export interface PublicData {
 locale: string; page: string; fixtures: boolean
 catalog: { games: { id: number; name: string; source: string; category: string | null; price: number | null; image?: string | null; image_alt?: string; image_credit?: string | null; popular?: boolean | number; localized_slug?: string }[]; services: SocialOffer[]
  term_sync?: {at: string | null; games: number; packages: number}
  social_sync?: {at: string | null; services: number; categories: number}
 }
 shop: Catalog; articles: Article[]; faq: { id?: number | string; question: string; answer: string; guide?: string; translation?: { locale: string; title: string; body: string } }[]
 detail?: Record<string, unknown> | null; translation?: { locale?: string; title: string; description: string; body?: string; seo_title: string; seo_description: string } | null
 heading?: string | null; summary?: string | null
 guide?: { slug?: string; title: string; summary: string; steps: string[]; related: string } | null
 guides?: { slug: string; title: string; summary: string }[]
 redirect?: { target_path: string; status: number } | null
 canonical_path?: string
 storefront_search?: { q: string; page: number; result: StorefrontSearchPage | null }
 published_item?: PublicStudioItem
 published_items?: PublicStudioItem[]
 affiliate_market?: AffiliateMarket
 affiliate_offers?: PublicAffiliateOffer[]
 locales: { code: string; html_lang: string; published: boolean }[]
}
export interface PublicStudioItem {
 slug: string; kind: string; data_source?: 'MANUAL'|'SIMULATED'|'VERIFIED_IMPORT';
 title: string; summary: string; body: string; image_url: string|null; image_alt: string;
 source_url: string; source_owner: string; region: string; starts_at: string|null;
 ends_at: string|null; publish_at: string
}
export const PublicKey: InjectionKey<ShallowRef<PublicData | undefined>> = Symbol('public-snapshot')
export const usePublicData = () => inject(PublicKey, shallowRef<PublicData>())
