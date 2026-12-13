export interface SocialOffer {
  id: string
  service_id: string
  name: string
  category: string
  platform: string
  description: string
  price: number
  rate_unit: number
  minimum: number
  maximum: number
  available: boolean
  source: '24social'
}

export const statusNames = ['Draft', 'Approved', 'Published', 'Disabled', 'Restricted'] as const
export type CatalogState = typeof statusNames[number]
export const socialPlatforms = ['Facebook', 'Instagram', 'YouTube', 'TikTok', 'X', 'Twitch', 'Shopee',
  'Kick', 'LINE', 'Roblox', 'Zepeto', 'Joylada', 'Cookie Run', 'Web', 'Other'] as const
