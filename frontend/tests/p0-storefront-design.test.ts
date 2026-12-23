import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const storefront = source('../app/features/catalog/pages/Storefront.vue')
const previewHome = source('../app/features/reference-review/preview/PreviewContents.vue')
const homeHero = source('../app/components/HomepageHero.vue')
const shell = source('../app/components/layout/StorefrontShell.vue')
const gameTopup = source('../app/features/game-topup/pages/Games.vue')
const games = source('../app/features/game-topup/pages/Games.vue')
const publicCatalog = source('../app/features/catalog/pages/PublicCatalog.vue')
const mediaCover = source('../app/components/MediaCover.vue')
const typographyCover = source('../app/features/game-topup/components/GameTypographyCover.vue')
const catalogGrid = source('../app/features/game-topup/components/GameCatalogGrid.vue')
const gameDetail = source('../app/features/game-topup/pages/GameDetail.vue')
const detailWorkspace = source('../app/features/reference-review/preview/PreviewGameDetail.vue')
const topupStyles = source('../app/assets/css/topup-selector.css')
const styles = source('../app/assets/css/styles.css')
const thaiStorefront = JSON.parse(source('../i18n/locales/th/storefront.json')) as Record<string, string>

describe('P0 storefront design contracts', () => {
  it('keeps one V49 game-topup hero action and the full market selector below it', () => {
    expect(storefront).toContain("{{ t('common.marketTopup') }}")
    expect(storefront).toContain('<HomepageMarketCards />')
    expect(storefront).toMatch(/class="hero-note-row"[\s\S]*?to="\/help"/)
    expect(storefront).not.toMatch(/class="hero-secondary" to="\/shop"/)
    expect(thaiStorefront['001']).toBe('สำรวจตลาดไอดีเกม')
  })

  it('loads the cover only through the high-priority image, without a second CSS request', () => {
    expect(homeHero.match(/<component :is="HeroImage"/g)).toHaveLength(1)
    expect(homeHero).toMatch(/<component :is="HeroImage"[^>]*class="hero-artwork"[^>]*fetchpriority="high"/)
    expect(homeHero).not.toMatch(/url\([^)]*socialone-gaming-hero\.webp/)
    expect(storefront).toMatch(/<HomepageHero[^>]*:image="hero\.image_url"/)
  })

  it('keeps homepage sections in the approved order and uses separate popular and catalog grids', () => {
    const sectionOrder = [
      '<HomepageHero', 'class="homepage-search"', '<HomepageMarketCards', 'class="discovery-section featured-games-section"',
      'class="discovery-section all-games-section"', "{{ block.title || $t('common.promotions') }}", "{{ block.title || $t('common.skins') }}",
      "{{ block.title || $t('common.events') }}", "{{ block.title || $t('storefront.023') }}", "{{ $t('common.faq') }}",
    ]
    let cursor = -1
    for (const marker of sectionOrder) {
      const next = storefront.indexOf(marker, cursor + 1)
      expect(next, `missing or out-of-order section marker: ${marker}`).toBeGreaterThan(cursor)
      cursor = next
    }
    expect(storefront).toContain("g.popular === true")
    expect(storefront).toContain(':key="g.id"')
    expect(storefront).toContain('all-games-disclosure')
    expect(storefront).toContain("to=\"/faq\"")
    expect(storefront).toContain('isDuplicateGame(g.name)')
    expect(storefront).toContain('selectFeaturedGames(preferred, games.value)')
    expect(previewHome).toContain('selectFeaturedGames(preferred, props.games)')
    expect(storefront).toContain('<GameTypographyCover :name="g.name" />')
    expect(previewHome).toContain('<GameTypographyCover :name="game.name" />')
    expect(mediaCover).toMatch(/\.media-cover--game > \.media-cover-frame \{[^}]*aspect-ratio: 1;/)
    expect(storefront).not.toContain('service-banner-pair')
  })

  it('uses the V49 featured game grid at desktop, tablet and mobile breakpoints', () => {
    const row = source('../app/features/game-topup/components/homepage-game-row.css')
    expect(row).toMatch(/\.home-popular-row\s*\{[^}]*grid-template-columns:\s*repeat\(6,/s)
    expect(row).toMatch(/@media\s*\(min-width:\s*40\.001rem\)\s*and\s*\(max-width:\s*60rem\)\s*\{[^}]*repeat\(4,/s)
    expect(row).toMatch(/@media\s*\(max-width:\s*40rem\)\s*\{[^}]*repeat\(2,/s)
  })

  it('renders public home content in SSR while identity checks continue', () => {
    expect(shell).toContain('v-else-if="!session.checked && !error && currentPath === \'/\'"')
    expect(shell).toContain('key="public-home"')
  })

  it('keeps the V49 homepage search linked to the canonical query results route', () => {
    expect(storefront).toContain('class="homepage-search" role="search" method="get"')
    expect(storefront).toContain('type="search" name="q" :maxlength="storefrontSearchQueryLimit"')
    expect(storefront).toContain('const search = computed(() => typeof route.query.q === \'string\'')
  })

  it('uses the V49 home hero asset and sizing while retaining preview-local navigation', () => {
    expect(homeHero).toContain("'../assets/v49/fantasy-hero.webp'")
    expect(homeHero).toContain('socialone-signature-background.webp')
    expect(homeHero).toMatch(/\.homepage-hero\s*\{[^}]*min-block-size:\s*350px;/s)
    expect(homeHero).toMatch(/\.hero-artwork\s*\{[^}]*position:\s*absolute;[^}]*object-fit:\s*cover;/s)
    expect(homeHero).toMatch(/\.homepage-hero::before\s*\{[^}]*linear-gradient\(90deg,\s*#061e41fa/s)
    expect(homeHero).toMatch(/\.homepage-hero-copy\s*\{[^}]*inline-size:\s*min\(64%,\s*52rem\);/s)
    expect(homeHero).toMatch(/@media\s*\(max-width:\s*40rem\)\s*\{[^}]*\.homepage-hero\s*\{\s*min-block-size:\s*245px;/s)
    expect(previewHome).toMatch(/<HomepageHero[\s\S]*?href="#preview-markets"/)
    expect(previewHome).toContain('<HomepageMarketCards id="preview-markets" preview />')
    expect(previewHome).toContain("path: '/preview/games/details'")
    expect(storefront).toContain("$t('storefront.heroOffersEyebrow')")
    expect(storefront).toContain("$t('storefront.heroNewsEyebrow')")
    expect(storefront).not.toContain('OFFERS FOR YOUR NEXT LEVEL')
    expect(storefront).not.toContain('STAY IN THE GAME')
  })

  it('keeps the navy brand bar and restores the light V49 homepage navigation', () => {
    const header = source('../app/components/layout/SharedHeader.vue')
    expect(header).toContain("'store-header--home': currentPath === '/'")
    expect(header).toContain('.store-header--home .header-search { display:none; }')
    expect(header).toContain('.store-header--home .header-service-nav { background: var(--surface-raised);')
    expect(header).toContain('.store-header--home .header-service-nav a { color: var(--ink); }')
    expect(header).toContain("market: 'gear'")
    expect(header).toContain("{ href: '/events', label: 'common.events' }")
    expect(header).toContain("{ href: '/help', label: 'common.help' }")
    expect(header).not.toContain('.store-header--home .header-service-nav a[data-market="gear"]')
    expect(header).toContain(':deep(.store-nav) { display: none; }')
  })

  it('uses the shared hand-drawn 5:3 cover independently of official art availability', () => {
    expect(typographyCover).toMatch(/\.game-typography-cover\s*\{[^}]*aspect-ratio:\s*5\s*\/\s*3;/s)
    expect(typographyCover).not.toMatch(/<img\b/)
    expect(gameDetail).toContain('GameDetailWorkspace')
    expect(detailWorkspace).toContain('GameTypographyCover')
    expect(topupStyles).toContain('topup-game-card')
    expect(publicCatalog).toContain('GameCatalogBrowser')
    expect(catalogGrid).toContain(':name="game.name"')
    expect(storefront).toMatch(/v-if="skins\.length" class="tile-grid home-editorial-grid"/)
    expect(storefront).toMatch(/v-if="news\.length" class="tile-grid home-editorial-grid"/)
    expect(storefront).toMatch(/\.home-editorial-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s)
    expect(storefront).toMatch(/\.home-editorial-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s)
  })

  it('uses the shared name cover with provider keyed offers and approved starting prices', () => {
    expect(gameTopup).toContain('GameTypographyCover')
    expect(gameTopup).not.toContain('<div class="topup-game-cover" aria-hidden="true"><Gamepad2')
    expect(games).toContain(':key="game.id"')
    expect(games).toContain('isDuplicateGame(game.name)')
    expect(games).toContain('Math.min(...game.packages.map(item => item.retail))')
    expect(publicCatalog).toContain(':key="item.id"')
    expect(publicCatalog).toContain('isDuplicateGame(item.name)')
    expect(catalogGrid).toContain(':key="game.id"')
    expect(publicCatalog).toContain('item.price !== null')
    expect(mediaCover).toContain('role="img"')
    expect(mediaCover).not.toContain('aria-live')
    expect(mediaCover).toContain('compactMissing && props.variant === \'game\' && !hasImage.value')
    expect(mediaCover).toContain('realContent.imagePending')
    expect(mediaCover).toContain('realContent.imageUnavailable')
    expect(mediaCover).not.toContain('title.slice')
    expect(mediaCover).not.toContain('<i aria-hidden="true"></i>')
    expect(styles).not.toMatch(/\.cover-placeholder[^{}]*\{[^}]*gradient/i)
    expect(styles).not.toContain('.cover-placeholder:before')
  })
})
