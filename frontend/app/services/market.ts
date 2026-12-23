import { displayLocale } from '../adapters/http/api'
export const isValidShopSku = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(value)

export interface Product {
  is_sample?: boolean
  image_credit?: string | null
  localized_slug?: string
  image_alt?: string
  image?: string | null
  id: number
  sku: string
  name: string
  game: string
  category: 'redeem' | 'license' | 'gift'
  platform: string
  description: string
  region: string
  warranty: string
  price: number
  stock: number
  featured: boolean
}
export interface Catalog {
  products: Product[]
  recommended: Product[]
}
export interface Article {
  is_sample?: boolean
  is_featured?: boolean
  image_credit?: string | null
  assets?: PublicAsset[]
  game_id?: number | null
  character_name?: string | null
  skin_name?: string | null
  release_date?: string | null
  sale_end_date?: string | null
  availability?: string
  localized_slug?: string
  image_alt?: string
  image?: string | null
  slug: string
  title: string
  summary: string
  body: string
  category: string
  game: string
  region: string
  source_url: string | null
  verified: boolean
  starts_at: string | null
  ends_at: string | null
  publish_at: string
}
export interface Purchase {
  id: number
  product_name: string
  total: number
  created: string
  state: 'delivered' | 'refunded'
  warranty: string
  refund_requested: boolean
}
export interface Notice {
  reference: string
  event_id: number
  title: string
  kind: string
  published_at: string
  read_at: string | null
}
export interface PublicAsset { role: string; url: string; alt: string; owner_name?: string }
export const productCategories = { redeem: 'shop.categoriesRedeem', license: 'shop.categoriesLicense', gift: 'shop.categoriesGift' }
export const thaiDate = (date: string) => new Date(date).toLocaleString(displayLocale(), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' })

