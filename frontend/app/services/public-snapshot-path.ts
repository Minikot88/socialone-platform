/** Editorial detail pages reuse the published collection contract. */
export function publicSnapshotPath(path: string) {
  const match = /^(events|skins|promotions)\/[^/]+$/.exec(path)
  return match?.[1] ?? path
}

export function isEditorialCollectionDetail(path: string) {
  return publicSnapshotPath(path) !== path
}

export function editorialDetailRoute(section: string, reference: string, slug?: string) {
  const path = `/${section}/${encodeURIComponent(slug || reference)}`
  return slug ? { path } : { path, query: { source_ref: '1' } }
}
