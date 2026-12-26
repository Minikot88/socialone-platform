import pages from '../../../business-pages.json'

type BusinessPath = keyof typeof pages
const pageKeys: Record<BusinessPath, string> = {
  about: 'about', contact: 'contact', 'policies/terms': 'terms', 'policies/privacy': 'privacy',
  'policies/cookies': 'cookies', 'policies/refunds': 'refunds', 'policies/warranty': 'warranty',
  'policies/payments': 'payments', 'policies/game-code-delivery': 'gameCodeDelivery',
}

export function businessMeta(path: string) {
  if (!Object.hasOwn(pages, path)) return undefined
  return pages[path as BusinessPath]
}

export function businessCopyKey(path: string) {
  return Object.hasOwn(pageKeys, path) ? `businessPages.page.${pageKeys[path as BusinessPath]}` : undefined
}
