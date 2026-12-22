import pages from '../../../business-pages.json'

type BusinessPath = keyof typeof pages
export function businessMeta(path: string) {
  if (!Object.hasOwn(pages, path)) return undefined
  return pages[path as BusinessPath]
}
