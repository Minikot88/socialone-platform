/** Match every normalized search term against a game name. */
export function matchesGameQuery(name: string, query: string): boolean {
  const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase()
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return true
  const searchable = normalize(name)
  return terms.every(term => searchable.includes(term))
}
