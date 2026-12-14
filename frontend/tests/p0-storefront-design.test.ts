import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const storefront = source('../src/pages/Storefront.vue')
const gameTopup = source('../src/pages/Games.vue')
const games = source('../src/pages/Games.vue')
const publicCatalog = source('../src/pages/PublicCatalog.vue')
const mediaCover = source('../src/components/MediaCover.vue')
const gameDetail = source('../src/pages/GameDetail.vue')
const topupStyles = source('../src/pages/topup-selector.css')
const styles = source('../src/styles.css')
const thaiStorefront = JSON.parse(source('../src/locales/th/storefront.json')) as Record<string, string>

describe('P0 storefront design contracts', () => {
  it('promotes the enabled game-accounts market from the homepage hero', () => {
    expect(storefront).toMatch(/v-if="websiteSettings\.markets\.accounts" class="hero-secondary" to="\/game-accounts">\{\{ t\('common\.marketGameAccounts'\) \}\}/)
    expect(storefront).not.toMatch(/class="hero-secondary" to="\/shop"/)
    expect(thaiStorefront['001']).toBe('สำรวจตลาดไอดีเกม')
  })

  it('loads the cover only through the high-priority image, without a second CSS request', () => {
    expect(storefront).toMatch(/<img[^>]*class="hero-artwork"[^>]*fetchpriority="high"/)
    expect(storefront).not.toMatch(/url\([^)]*socialone-hero-controller\.jpg/)
  })

  it('keeps homepage sections in the approved order and uses separate popular and catalog grids', () => {
    const sectionOrder = [
      'class="electric-hero"', '<HomepageMarketCards', 'class="discovery-section featured-games-section"',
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
    expect(storefront).toContain('featured-topup-cta')
    expect(storefront).toContain('storefront-game-cover')
    expect(storefront).toContain('variant="game"')
    expect(mediaCover).toMatch(/\.media-cover--game > \.media-cover-frame \{[^}]*aspect-ratio: 1;/)
    expect(storefront).toContain('socialone-hero-controller.jpg')
    expect(storefront).not.toContain('service-banner-pair')
    expect(storefront).toContain('width="1672" height="941" alt="" fetchpriority="high"')
  })

  it('uses the approved image-led overlay hero at desktop and mobile sizes', () => {
    expect(storefront).toMatch(/<section[^>]*class="electric-hero"[^>]*>\s*<picture class="hero-visual">[\s\S]*?<\/picture>\s*<div class="hero-copy">/)
    expect(storefront).toMatch(/\.electric-hero\s*\{[^}]*position:\s*relative;[^}]*display:\s*grid;/s)
    expect(storefront).toMatch(/\.hero-visual\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;/s)
    const heroCopy = storefront.match(/\.electric-hero\s+\.hero-copy\s*\{([^}]*)\}/s)?.[1]
    expect(heroCopy).toMatch(/grid-area:\s*1\s*\/\s*1;/)
    expect(heroCopy).toMatch(/z-index:\s*1;/)
    expect(heroCopy).toMatch(/background:\s*linear-gradient\(90deg,/)
    const desktop = storefront.split('@media (min-width: 64rem)')[1]?.split('@media (max-width: 47.99rem)')[0]
    expect(desktop).toMatch(/\[data-hero-layout="responsive"\]\s*\{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);/)
    expect(desktop).toMatch(/\.hero-visual\s*\{[^}]*grid-area:\s*1 \/ 1 \/ 2 \/ -1;/s)
    expect(desktop).toMatch(/\.hero-copy\s*\{[^}]*grid-area:\s*1 \/ 1 \/ 2 \/ -1;/s)
    const mobile = storefront.split('@media (max-width: 47.99rem)')[1]?.split('@media (max-width: 35.99rem)')[0]
    expect(mobile).toMatch(/\[data-hero-layout="responsive"\]\s*\{[^}]*min-block-size:\s*clamp\(17rem, 70vw, 19rem\);/s)
    expect(mobile).toMatch(/\.hero-copy\s*\{[^}]*align-content:\s*end;[^}]*background:\s*linear-gradient\(0deg,/s)
    expect(storefront).toMatch(/\.hero-artwork\s*\{[^}]*object-position:\s*center;/s)
    expect(storefront).toContain("$t('storefront.heroOffersEyebrow')")
    expect(storefront).toContain("$t('storefront.heroNewsEyebrow')")
    expect(storefront).not.toContain('OFFERS FOR YOUR NEXT LEVEL')
    expect(storefront).not.toContain('STAY IN THE GAME')
  })

  it('keeps the secondary desktop navigation inside the shared navy header treatment', () => {
    const header = source('../src/components/SharedHeader.vue')
    expect(header).toMatch(/\.header-service-nav\s*\{[^}]*background:\s*#122947;[^}]*border-block-end:\s*1px solid/s)
    expect(header).toMatch(/\.header-service-nav\s+a\s*\{[^}]*color:\s*#eef6ff;/s)
    expect(header).toContain('.header-service-nav a:is(:hover, [aria-current]) { color: #67dcff;')
    expect(header).toContain(':deep(.store-nav) { display: none; }')
  })

  it('uses portrait featured artwork while preserving compact missing and failed artwork', () => {
    expect(storefront).toMatch(/\.featured-game-card\s+:deep\(\.storefront-game-cover:not\(\.media-cover--compact\) > \.media-cover-frame\)\s*\{[^}]*aspect-ratio:\s*3\s*\/\s*4;/s)
    expect(storefront).toMatch(/\.featured-game-card\s+:deep\(\.storefront-game-cover\.media-cover--game:not\(\.media-cover--compact\) > \.media-cover-frame\)\s*\{[^}]*aspect-ratio:\s*3\s*\/\s*4\s*!important;/s)
    expect(storefront).toMatch(/\.featured-game-card\s+:deep\(\.storefront-game-cover \.media-cover-frame > \.media-cover-image\.asset-contain\)\s*\{[^}]*object-fit:\s*cover;/s)
    expect(gameDetail).toMatch(/\.detail-cover\.media-cover--compact\s*\{[^}]*flex:\s*0 1 7\.5rem;[^}]*inline-size:\s*min\(100%,\s*7\.5rem\);/s)
    expect(topupStyles).toMatch(/\.topup-game-card \.topup-game-cover\.media-cover--compact\s*\{[^}]*inline-size:\s*2\.75rem;/s)
    expect(publicCatalog).toMatch(/\.topup-game-icon:has\(\.media-cover--compact\)\s*\{[^}]*inline-size:\s*2\.75rem;[^}]*margin-inline:\s*auto;/s)
    expect(storefront).toMatch(/v-if="skins\.length" class="tile-grid home-editorial-grid"/)
    expect(storefront).toMatch(/v-if="news\.length" class="tile-grid home-editorial-grid"/)
    expect(storefront).toMatch(/\.home-editorial-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);/s)
    expect(storefront).toMatch(/\.home-editorial-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s)
  })

  it('uses shared square covers, honest status-only fallbacks, provider keyed offers, and approved starting prices', () => {
    expect(gameTopup).toContain("import MediaCover from '../components/MediaCover.vue'")
    expect(gameTopup).toContain(':src="game.image"')
    expect(gameTopup).toContain(':alt="game.image_alt"')
    expect(gameTopup).not.toContain('<div class="topup-game-cover" aria-hidden="true"><Gamepad2')
    expect(games).toContain(':key="game.id"')
    expect(games).toContain('isDuplicateGame(game.name)')
    expect(games).toContain('Math.min(...game.packages.map(item => item.retail))')
    expect(games).toContain('variant="game"')
    expect(publicCatalog).toContain(':key="item.id"')
    expect(publicCatalog).toContain('isDuplicateGame(item.name)')
    expect(publicCatalog).toContain("'topup-game-card': domain === 'games'")
    expect(publicCatalog).toContain('variant="game"')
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
