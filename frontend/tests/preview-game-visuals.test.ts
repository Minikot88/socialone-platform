import { describe, expect, it } from 'vitest'
import { getPreviewGameVisual } from '../app/features/reference-review/preview/preview-game-visuals'

describe('game preview artwork', () => {
  it('gives every mapped public catalog entry a distinct scene and palette pairing', () => {
    const catalogIds = Array.from({ length: 62 }, (_, index) => 13 + index).filter(id => id !== 37)
    const visuals = catalogIds.map(id => getPreviewGameVisual({ id, name: 'Catalog title' }))

    expect(new Set(visuals.map(visual => visual.cover)).size).toBe(12)
    expect(new Set(visuals.map(visual => `${visual.cover}|${visual.accent}`)).size).toBe(catalogIds.length)
  })
})
