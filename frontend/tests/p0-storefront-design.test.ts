import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const storefront = source('../src/pages/Storefront.vue')
const gameTopup = source('../src/pages/Games.vue')
const games = source('../src/pages/Games.vue')
const publicCatalog = source('../src/pages/PublicCatalog.vue')
const mediaCover = source('../src/components/MediaCover.vue')
const styles = source('../src/styles.css')

describe('P0 storefront design contracts', () => {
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

  it('stacks the homepage hero on small screens and uses a compact two-column grid on desktop', () => {
    expect(storefront).toMatch(/<section[^>]*class="electric-hero"[^>]*>\s*<picture class="hero-visual">[\s\S]*?<\/picture>\s*<div class="hero-copy">/)
    const heroRules = [...storefront.matchAll(/(?:\.electric-hero(?:\s+\.hero-copy)?|\.hero-visual)\s*\{([^}]*)\}/g)].map(([, declarations]) => declarations)
    expect(heroRules.length).toBeGreaterThanOrEqual(3)
    for (const declarations of heroRules) {
      expect(declarations).not.toMatch(/(?:position:\s*(?:absolute|fixed)|\b(?:inset(?:-[\w-]+)?|grid-area|grid-row(?:-[\w-]+)?):)/)
    }
    expect(storefront).toMatch(/\.electric-hero\s*\{[^}]*display:\s*block;/s)
    expect(storefront).toMatch(/\.hero-visual\s*\{[^}]*display:\s*block;[^}]*aspect-ratio:\s*16\s*\/\s*9;[^}]*max-block-size:\s*26rem;/s)
    const stackedVisual = storefront.match(/\[data-hero-layout="responsive"\]\s*>\s*\.hero-visual\s*\{([^}]*)\}/)?.[1]
    expect(stackedVisual).toContain('aspect-ratio: 16 / 6;')
    expect(stackedVisual).not.toContain('max-block-size:')
    const desktop = storefront.split('@media (min-width: 64rem)')[1]?.split('@media (max-width: 47.99rem)')[0]
    expect(desktop).toMatch(/\[data-hero-layout="responsive"\]\s*\{\s*display: grid;\s*grid-template-columns: minmax\(0, 5fr\) minmax\(0, 7fr\);/)
    expect(desktop).toMatch(/\.hero-visual\s*\{[^}]*aspect-ratio: auto;[^}]*min-block-size: clamp\(13\.5rem, 20vw, 16rem\);/s)
    expect(desktop).toMatch(/\.hero-copy\s*\{[^}]*order: -1;/s)
    expect(storefront).toMatch(/@media \(max-width: 47\.99rem\)\s*\{\s*\[data-hero-layout="responsive"\] > \.hero-visual\s*\{\s*aspect-ratio: 16 \/ 9;/)
    expect(storefront).toMatch(/\.electric-hero\s+\.hero-copy\s*\{[^}]*background:\s*#142c50;/s)
    expect(storefront).toMatch(/\.hero-artwork\s*\{[^}]*object-position:\s*center;/s)
    expect(storefront).toContain("$t('storefront.heroOffersEyebrow')")
    expect(storefront).toContain("$t('storefront.heroNewsEyebrow')")
    expect(storefront).not.toContain('OFFERS FOR YOUR NEXT LEVEL')
    expect(storefront).not.toContain('STAY IN THE GAME')
  })

  it('uses portrait featured covers and paired editorial previews while preserving compact missing artwork', () => {
    expect(storefront).toMatch(/\.featured-game-card\s+:deep\(\.storefront-game-cover:not\(\.media-cover--compact\) > \.media-cover-frame\)\s*\{[^}]*aspect-ratio:\s*3\s*\/\s*4;/s)
    expect(storefront).toMatch(/\.featured-game-card\s+:deep\(\.storefront-game-cover \.media-cover-frame > \.media-cover-image\.asset-contain\)\s*\{[^}]*object-fit:\s*cover;/s)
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
    expect(mediaCover).toContain('realContent.imagePending')
    expect(mediaCover).toContain('realContent.imageUnavailable')
    expect(mediaCover).not.toContain('title.slice')
    expect(mediaCover).not.toContain('<i aria-hidden="true"></i>')
    expect(styles).not.toMatch(/\.cover-placeholder[^{}]*\{[^}]*gradient/i)
    expect(styles).not.toContain('.cover-placeholder:before')
  })
})
