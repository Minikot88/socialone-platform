import fallbackCover from '../../../assets/editorial/sample-controller-comfort.webp'
import type { PreviewLiveGame } from './market-data'

const artwork = import.meta.glob('../../../assets/preview-atlas/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

export function getPreviewArtwork(slug: string) {
  return artwork[`../../../assets/preview-atlas/${slug}.jpg`] || fallbackCover
}

const scenes = [
  { slug: 'crystal-board', hue: 274, ids: [45, 72, 60, 67, 66] },
  { slug: 'industrial-outpost', hue: 9, ids: [43, 50, 32, 27, 23, 25, 24, 17] },
  { slug: 'esports-arena', hue: 223, ids: [30, 15, 69, 42, 20, 26, 19] },
  { slug: 'desert-watchtower', hue: 34, ids: [29, 14, 22, 56, 49, 64] },
  { slug: 'jade-valley', hue: 161, ids: [71, 51, 21, 41, 28, 13, 35, 33, 31, 18] },
  { slug: 'ancient-forge', hue: 17, ids: [74, 70, 62, 63, 59, 54, 38] },
  { slug: 'orbital-port', hue: 208, ids: [68, 53, 47, 65] },
  { slug: 'neon-arcade', hue: 291, ids: [73, 58, 52, 39, 34] },
  { slug: 'forest-arena', hue: 178, ids: [61, 55, 48, 36, 16] },
  { slug: 'starting-grid', hue: 341, ids: [40] },
  { slug: 'night-stadium', hue: 195, ids: [57, 46] },
  { slug: 'moonlit-manor', hue: 252, ids: [44] },
] as const

const scenesById = new Map<number, (typeof scenes)[number]>()
for (const scene of scenes) {
  for (const id of scene.ids) scenesById.set(id, scene)
}

export function getPreviewGameVisual(game: Pick<PreviewLiveGame, 'id' | 'name'>) {
  const seed = [...`${game.id}:${game.name}`].reduce((value, letter) => (value * 31 + letter.codePointAt(0)!) >>> 0, 7)
  const id = Number(game.id)
  const scene = scenesById.get(id) || scenes[seed % scenes.length]!
  const position = (scene.ids as readonly number[]).indexOf(id)
  const hueOffset = position < 0 ? (seed % 37) - 18 : (position * 8) - ((scene.ids.length - 1) * 4)
  const hue = (scene.hue + hueOffset + 360) % 360
  const cover = getPreviewArtwork(scene.slug)
  return {
    icon: cover,
    cover,
    accent: `hsl(${hue} 88% 75%)`,
    tone: `hsl(${hue} 43% 19%)`,
    label: game.name,
    vibe: scene.slug,
  }
}
