import type { Article } from '../../../services/market'

export type Availability = 'upcoming' | 'available' | 'ended' | 'unverified'

const bangkokDayFormatter = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
})

function bangkokDay(value: Date) {
  const parts = bangkokDayFormatter.formatToParts(value)
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)!.value).join('-')
}

type PublishedAvailability = Pick<Article, 'verified' | 'is_sample' | 'availability'>

function snapshotAvailability(availability: string | undefined): Availability {
  if (availability === 'available' || availability === 'upcoming' || availability === 'ended') return availability
  return 'unverified'
}

export function promotionStatus({ verified, is_sample, availability }: PublishedAvailability): Availability {
  // Use the public snapshot's server-calculated window in both SSR and Vue.
  return verified || is_sample === true ? snapshotAvailability(availability) : 'unverified'
}

export function contentStatus(article: PublishedAvailability & Pick<Article, 'starts_at' | 'ends_at' | 'release_date' | 'sale_end_date'>, now = new Date()): Availability {
  if (article.is_sample === true) return snapshotAvailability(article.availability)
  if (!article.verified) return 'unverified'
  const today = bangkokDay(now)
  if ((article.ends_at && new Date(article.ends_at) <= now) || (!article.ends_at && article.sale_end_date && article.sale_end_date < today)) return 'ended'
  if ((article.starts_at && new Date(article.starts_at) > now) || (!article.starts_at && article.release_date && article.release_date > today)) return 'upcoming'
  return article.starts_at || article.release_date ? 'available' : 'unverified'
}

export function intersectsMonth(article: Pick<Article, 'starts_at' | 'ends_at' | 'release_date' | 'sale_end_date'>, month: string) {
  const start = article.starts_at ? bangkokDay(new Date(article.starts_at)) : article.release_date
  const end = article.ends_at ? bangkokDay(new Date(article.ends_at)) : article.sale_end_date || start
  return Boolean(start && end && start.slice(0, 7) <= month && end.slice(0, 7) >= month)
}
