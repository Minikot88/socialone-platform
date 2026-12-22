import { describe, expect, it } from 'vitest'
import { editorialDetailRoute, isEditorialCollectionDetail, publicSnapshotPath } from '../app/services/public-snapshot-path'

describe('editorial snapshot paths', () => {
  it('loads published collections for their detail pages', () => {
    for (const section of ['events', 'skins', 'promotions']) {
      expect(publicSnapshotPath(section + '/published-slug')).toBe(section)
      expect(isEditorialCollectionDetail(section + '/published-slug')).toBe(true)
    }
  })
  it('preserves other API paths and collection roots', () => {
    for (const path of ['news/article', 'games/1', 'events', 'events/a/b', '']) {
      expect(publicSnapshotPath(path)).toBe(path)
      expect(isEditorialCollectionDetail(path)).toBe(false)
    }
  })
  it('keeps source references distinct from localized slugs', () => {
    expect(editorialDetailRoute('skins', 'source')).toEqual({ path: '/skins/source', query: { source_ref: '1' } })
    expect(editorialDetailRoute('skins', 'source', 'localized')).toEqual({ path: '/skins/localized' })
  })
})
