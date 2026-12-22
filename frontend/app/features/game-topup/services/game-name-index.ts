import { computed, type Ref } from 'vue'

type NamedGame = { name: string }
const key = (name: string) => name.trim().toLocaleLowerCase()

// Disambiguate equal display names against the complete list, even during search.
export function useDuplicateGameNames(games: Readonly<Ref<readonly NamedGame[] | undefined>>) {
  const duplicates = computed(() => {
    const seen = new Set<string>()
    const repeated = new Set<string>()
    for (const game of games.value ?? []) {
      const name = key(game.name)
      if (seen.has(name)) repeated.add(name)
      seen.add(name)
    }
    return repeated
  })
  return (name: string) => duplicates.value.has(key(name))
}
