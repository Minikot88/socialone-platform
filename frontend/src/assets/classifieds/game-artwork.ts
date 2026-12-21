import ancientForge from '../preview-atlas/ancient-forge.jpg'
import desertWatchtower from '../preview-atlas/desert-watchtower.jpg'
import esportsArena from '../preview-atlas/esports-arena.jpg'
import forestArena from '../preview-atlas/forest-arena.jpg'
import industrialOutpost from '../preview-atlas/industrial-outpost.jpg'
import jadeValley from '../preview-atlas/jade-valley.jpg'
import moonlitManor from '../preview-atlas/moonlit-manor.jpg'
import neonArcade from '../preview-atlas/neon-arcade.jpg'

interface ClassifiedsIllustration {
  readonly cover: string
  readonly gallery: readonly string[]
}

// These original scenes illustrate the sample categories and carry no title identity.
// Publisher assets have a separate rights and title-mapping requirement.
const illustrations = new Map<string, ClassifiedsIllustration>([
  ['free-fire', { cover: industrialOutpost, gallery: [industrialOutpost, desertWatchtower] }],
  ['genshin-impact', { cover: jadeValley, gallery: [jadeValley, moonlitManor] }],
  ['mobile-legends', { cover: ancientForge, gallery: [ancientForge, forestArena] }],
  ['pubg-mobile', { cover: desertWatchtower, gallery: [desertWatchtower, industrialOutpost] }],
  ['rov', { cover: forestArena, gallery: [forestArena, ancientForge] }],
  ['valorant', { cover: esportsArena, gallery: [esportsArena, neonArcade] }],
])

export function classifiedsIllustration(gameId: string): ClassifiedsIllustration | undefined {
  return illustrations.get(gameId)
}
