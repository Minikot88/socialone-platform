import { previewMarketItems } from './market-data'

export const socialPlatforms = [
  { id: 'facebook', name: 'Facebook' }, { id: 'instagram', name: 'Instagram' },
  { id: 'tiktok', name: 'TikTok' }, { id: 'youtube', name: 'YouTube' },
  { id: 'x', name: 'X' }, { id: 'line', name: 'LINE' },
  { id: 'twitch', name: 'Twitch' }, { id: 'shopee', name: 'Shopee' },
  { id: 'kick', name: 'Kick' },
] as const

export type SocialPlatform = (typeof socialPlatforms)[number]['id']
export const socialStatuses = ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded', 'partial'] as const
export type SocialStatus = (typeof socialStatuses)[number]

const plans = [
  ['facebook', 0], ['instagram', 1], ['youtube', 2], ['tiktok', 0], ['x', 2], ['line', 1],
  ['twitch', 2], ['shopee', 0], ['kick', 1], ['instagram', 2], ['facebook', 1], ['youtube', 0],
] as const

export const previewSocialServices = plans.map(([platform, kind], index) => ({
  id: index < 3 ? `social-sample-${index + 1}` : `social-preview-${index + 1}`,
  code: `SOC-${String(index + 1).padStart(2, '0')}`,
  platform,
  kind,
  price: previewMarketItems.social[kind]!.price,
  art: ['planner', 'studio', 'analytics'][kind]!,
  base: previewMarketItems.social[kind]!,
}))

export type SocialService = (typeof previewSocialServices)[number]
export type SocialOrder = {
  id: string
  serviceId: string
  date: string
  quantity: number
  amount: number
  status: SocialStatus
  refundAmount: number
}

export const socialQuantityLimit = 20
export const socialBatchLimit = 8

export function isSocialQuantity(input: unknown): input is number {
  return typeof input === 'number' && Number.isInteger(input) && input > 0 && input <= socialQuantityLimit
}

export function sampleSocialHistory(): SocialOrder[] {
  return socialStatuses.map((status, index) => {
    const service = previewSocialServices[index]!
    return {
      id: `SO-PREVIEW-${1007 - index}`, serviceId: service.id, date: `2026-12-${String(15 - index).padStart(2, '0')}T04:00:00Z`,
      quantity: 1, amount: service.price, status,
      refundAmount: status === 'refunded' ? service.price : status === 'partial' ? Math.floor(service.price / 2) : 0,
    }
  })
}
