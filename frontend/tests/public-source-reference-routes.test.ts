import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it } from 'vitest'
import { publicDetailRoute } from '../app/features/catalog/services/storefront-search'

const empty = { template: '<div />' }

it('separates raw source references from localized game, product, and editorial aliases', async () => {
  const rawRoutes = [
    publicDetailRoute('games', 42),
    publicDetailRoute('shop', 'SKU_CODE-42'),
    publicDetailRoute('news', 'news source/42'),
  ]
  const aliasRoutes = [
    publicDetailRoute('games', 42, '42'),
    publicDetailRoute('shop', 'SKU_CODE-42', 'SKU_CODE-42'),
    publicDetailRoute('news', 'news source/42', 'episode-四十二'),
  ]
  expect(rawRoutes).toEqual([
    { path: '/games/42', query: { source_ref: '1' } },
    { path: '/shop/SKU_CODE-42', query: { source_ref: '1' } },
    { path: '/news/news%20source%2F42', query: { source_ref: '1' } },
  ])
  expect(aliasRoutes).toEqual([
    { path: '/games/42' },
    { path: '/shop/SKU_CODE-42' },
    { path: '/news/episode-%E5%9B%9B%E5%8D%81%E4%BA%8C' },
  ])

  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/games/:ref', component: empty },
    { path: '/:locale/shop/:ref', component: empty },
    { path: '/:locale/news/:ref', component: empty },
  ] })
  const rawGame = router.resolve({ ...rawRoutes[0]!, path: '/en' + rawRoutes[0]!.path })
  const aliasGame = router.resolve({ ...aliasRoutes[0]!, path: '/en' + aliasRoutes[0]!.path })
  expect(rawGame.fullPath).toBe('/en/games/42?source_ref=1')
  expect(aliasGame.fullPath).toBe('/en/games/42')
  expect(rawGame.query.source_ref).toBe('1')
  expect(aliasGame.query.source_ref).toBeUndefined()
  await router.push({ ...rawRoutes[2]!, path: '/en' + rawRoutes[2]!.path })
  expect(router.currentRoute.value.params.ref).toBe('news source/42')
  expect(router.currentRoute.value.query.source_ref).toBe('1')
})
