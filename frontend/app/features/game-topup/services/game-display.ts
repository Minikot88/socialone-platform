export function selectFeaturedGames<T extends { name: string }>(preferred: readonly T[], catalog: readonly T[], limit = 7) {
  const seen = new Set<string>()
  return [...preferred, ...catalog].filter(game => {
    const name = game.name.normalize('NFKC').trim().toLowerCase()
    if (seen.has(name)) return false
    seen.add(name)
    return true
  }).slice(0, limit)
}
