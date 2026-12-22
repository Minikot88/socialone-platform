import { v49Screens } from './screen-registry'

const destinations: Readonly<Record<string, number>> = {
  '/': 1, '/preview': 1, '/preview/home/overview': 1, '/preview/home/search': 2,
  '/preview/stories/events': 3, '/preview/stories/promotions': 3, '/preview/stories/activities': 58,
  '/preview/help/support': 61, '/preview/help/faq': 62, '/preview/help/terms': 68, '/preview/help/privacy': 69,
  '/preview/customer/profile': 37, '/preview/customer/cart': 48, '/preview/customer/wallet': 45,
  '/preview/admin/overview': 72,
}

export function canonicalDestination(path: string): string {
  const known = destinations[path]
  if (known) return `/preview/v49/${known}`
  const [, , section, page] = path.split('/')
  const screen = v49Screens.find(item => item.section === section && item.page === page)
    ?? v49Screens.find(item => item.section === section)
  return screen ? screen.path : '/preview/v49/1'
}
