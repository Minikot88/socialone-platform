<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, ChevronDown, ChevronLeft, CircleHelp, Heart, LockKeyhole, MessageSquare, QrCode, ShieldCheck, UserRound, Wallet } from 'lucide-vue-next'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import GameTypographyCover from '../../game-topup/components/GameTypographyCover.vue'
import { localeCode } from '../../../i18n'
import { usePreviewCopy } from './preview-i18n'
import type { PreviewLiveGame } from './market-data'
import { previewGameActions, previewGameStyle, previewRelatedGames, type PreviewGameOutcome, type PreviewGamePublicDetail } from './preview-game-data'
import { localizedPreviewGameCopy } from './preview-game-copy'

const PACKAGE_LIMIT = 8
const props = withDefaults(defineProps<{
  game: PreviewLiveGame
  detail: PreviewGamePublicDetail | null
  packagesState: 'idle' | 'loading' | 'ready' | 'error'
  packageId: number | null
  uid: string
  payment: string
  games: readonly PreviewLiveGame[]
  stage?: 'details' | 'checkout'
  outcome?: PreviewGameOutcome
  favorite?: boolean
  storefront?: boolean
  showPreviewLink?: boolean
}>(), { favorite: undefined })
const emit = defineEmits<{
  'update:packageId': [id: number]
  'update:uid': [uid: string]
  'update:payment': [payment: string]
  'update:outcome': [outcome: PreviewGameOutcome]
  'update:favorite': [favorite: boolean]
  retry: []
  proceed: []
}>()
const route = useRoute()
const { copy } = usePreviewCopy()
const failedMedia = shallowRef(new Set<string>())
const expandedPackages = shallowRef(false)
watch(() => props.game.id, () => { expandedPackages.value = false })
const uidInput = shallowRef<HTMLInputElement | null>(null)
const locale = computed(() => localeCode(route.params.locale))
const labels = computed(() => previewGameActions(locale.value))
watch(locale, () => uidInput.value?.setCustomValidity(''))
const sourceLanguage = computed(() => locale.value === 'th' ? 'th' : 'en')
const style = computed(() => previewGameStyle(props.game.name))
const localizedGame = computed(() => style.value.localizedGuide === false ? undefined : localizedPreviewGameCopy(props.game.name, locale.value))
const lang = computed(() => localizedGame.value ? locale.value : sourceLanguage.value)
const detail = computed(() => props.detail && String(props.detail.id) === String(props.game.id) ? props.detail : null)
const related = computed(() => previewRelatedGames(props.game, props.games))
const packages = computed(() => detail.value?.packages ?? [])
const selected = computed(() => packages.value.find(item => item.id === props.packageId))
const visiblePackages = computed(() => {
  if (props.storefront || expandedPackages.value || packages.value.length <= PACKAGE_LIMIT) return packages.value
  const firstPackages = packages.value.slice(0, PACKAGE_LIMIT)
  const chosen = selected.value
  return chosen && !firstPackages.some(item => item.id === chosen.id)
    ? [...firstPackages.slice(0, -1), chosen]
    : firstPackages
})
const ready = computed(() => props.packagesState === 'ready' && !!selected.value)
const layoutOnly = computed(() => props.packagesState === 'ready' && detail.value !== null && !packages.value.length)
const availability = computed(() => {
  if (props.packagesState === 'error') return copy('packageLoadError')
  if (props.packagesState !== 'ready') return copy('loading')
  return packages.value.length ? labels.value.available : copy('unavailable')
})
const maskedUid = computed(() => {
  const uid = props.uid.trim()
  if (!uid) return '—'
  return uid.length > 4 ? `••••${uid.slice(-4)}` : '•'.repeat(uid.length)
})
const currency = computed(() => new Intl.NumberFormat(String(route.params.locale || 'th'), {style: 'currency', currency: 'THB'}))
const guide = computed(() => localizedGame.value?.guide ?? style.value.guide[sourceLanguage.value])
const description = computed(() => (props.storefront && detail.value?.description) || localizedGame.value?.description || style.value.description[sourceLanguage.value])
const summaryLabel = computed(() => copy(props.storefront && !props.showPreviewLink ? 'package' : 'orderSummary'))
const previewLink = computed(() => ({ path: '/preview/games/details', query: { game: String(props.game.id) } }))
const flow = computed(() => copy(layoutOnly.value ? 'unavailable' : props.stage === 'checkout' ? 'runPreviewOrder' : 'proceedCheckout'))
const outcomes = computed(() => [
  {id: 'success', label: copy('sampleSuccess')},
  {id: 'pending', label: copy('samplePending')},
  {id: 'failed', label: copy('sampleFailed')},
] as const)

function usable(url?: string | null) {
  return Boolean(url && !failedMedia.value.has(url))
}
function onAssetError(url?: string | null) {
  if (url) failedMedia.value = new Set([...failedMedia.value, url])
}

function updateUid(event: Event) {
  const input = event.target as HTMLInputElement
  input.setCustomValidity('')
  emit('update:uid', input.value)
}
</script>

<template>
  <article class="game-preview" :class="{ 'game-preview--storefront': storefront }" :data-game-id="game.id">
    <header class="game-preview__banner">
      <div class="game-preview__intro">
        <div class="game-preview__banner-nav">
          <LocaleLink :to="storefront ? '/games' : '/preview/games/catalog'" class="game-preview__back"><ChevronLeft aria-hidden="true" /> {{ copy('games') }}</LocaleLink>
          <slot name="banner-actions" />
          <button v-if="favorite !== undefined" type="button" class="game-preview__favorite" :aria-pressed="favorite" :aria-label="copy('favorites')" :title="copy('favorites')" @click="emit('update:favorite', !favorite)">
            <Heart aria-hidden="true" />
          </button>
        </div>
        <div class="game-preview__identity">
          <GameTypographyCover :name="game.name" class="game-preview__mark" />
          <div>
            <div class="game-preview__meta">
              <span class="game-preview__availability" :class="{ 'game-preview__availability--active': packagesState === 'ready' && packages.length > 0 }">{{ availability }}</span>
              <span v-if="detail?.category" class="game-preview__category">{{ detail.category }}</span>
            </div>
            <h1>{{ game.name }}</h1>
            <p :lang="storefront && detail?.description ? undefined : lang">{{ description }}</p>
            <slot name="game-metadata" />
          </div>
        </div>
      </div>
    </header>

    <component :is="storefront ? 'div' : 'form'" class="game-preview__body" @submit.prevent="!storefront && ready && emit('proceed')">
      <div class="game-preview__steps">
        <section class="game-preview__panel">
          <header class="game-preview__section-head">
            <span class="game-preview__step" aria-hidden="true">1</span>
            <h2>{{ copy('playerInfo') }}</h2>
          </header>
          <div v-if="storefront" class="game-preview__uid game-preview__uid--example">
            <span>{{ style.uid === 'UID' ? copy('playerUid') : style.uid }}</span>
            <p>{{ copy('sample') }} <bdi dir="ltr">{{ style.example }}</bdi></p>
          </div>
          <label v-else class="game-preview__uid" for="preview-game-uid">
            <span>{{ style.uid === 'UID' ? copy('playerUid') : style.uid }}</span>
            <input id="preview-game-uid" ref="uidInput" :value="uid" :placeholder="style.example" :disabled="layoutOnly" dir="ltr" autocomplete="off" autocapitalize="off" :spellcheck="false" required maxlength="50" pattern="[!-~]{1,50}" aria-describedby="preview-game-uid-note" @input="updateUid" @invalid="uidInput?.setCustomValidity(copy('uidRule'))" />
          </label>
          <p v-if="!storefront" id="preview-game-uid-note" class="game-preview__hint">{{ copy('uidRule') }}</p>
          <details class="game-preview__help">
            <summary><CircleHelp aria-hidden="true" /> {{ copy('uidHelp') }}</summary>
            <figure class="game-preview__uid-diagram">
              <div class="game-preview__uid-card" aria-hidden="true">
                <span class="game-preview__uid-avatar"><UserRound /></span>
                <span class="game-preview__uid-lines"><i></i><i></i></span>
                <span class="game-preview__uid-example"><span>{{ copy('playerUid') }}</span><bdi>{{ style.example }}</bdi></span>
              </div>
              <figcaption>{{ copy('previewAsset') }}</figcaption>
            </figure>
            <p :lang="lang">{{ guide }}</p>
            <a v-if="style.source" :href="style.source" target="_blank" rel="noopener noreferrer">{{ copy('gameGuideSource') }}</a>
          </details>
        </section>

        <fieldset class="game-preview__panel game-preview__packages">
          <legend class="game-preview__section-head">
            <span class="game-preview__step" aria-hidden="true">2</span>
            {{ copy('choosePackage') }}
          </legend>
          <p v-if="packagesState === 'loading' || packagesState === 'idle'" class="game-preview__state" role="status">{{ copy('loadingPackages') }}</p>
          <div v-else-if="packagesState === 'error'" class="game-preview__state" role="alert">
            <p>{{ copy('packageLoadError') }}</p>
            <button type="button" class="game-preview__retry" @click="emit('retry')">{{ copy('retry') }}</button>
          </div>
          <div v-else-if="layoutOnly" class="game-preview__empty-notice">
            <LockKeyhole aria-hidden="true" />
            <slot name="no-packages"><p class="game-preview__state">{{ copy('noPackages') }}</p></slot>
          </div>
          <template v-else>
            <component :is="storefront ? 'ul' : 'div'" :id="storefront ? 'game-package-list' : 'game-preview-packages'" class="game-preview__package-grid">
              <component :is="storefront ? 'li' : 'label'" v-for="item in visiblePackages" :key="item.id" class="game-preview__package"
                :id="storefront ? `package-${item.id}` : undefined" :tabindex="storefront ? -1 : undefined"
                :class="{ 'game-preview__package--selected': item.id === packageId, 'game-preview__package--text': !usable(item.image) }">
                <button v-if="storefront" type="button" class="game-preview__package-button" :aria-label="`${item.name} · ${currency.format(item.retail / 100)}`" :aria-pressed="item.id === packageId" @click="emit('update:packageId', item.id)" />
                <input v-else type="radio" name="preview-game-package" :checked="item.id === packageId" required @change="emit('update:packageId', item.id)" />
                <img v-if="item.image && usable(item.image)" :src="item.image" :alt="item.image_alt || ''" width="40" height="40" loading="lazy"
                  data-game-art-role="package" @error="onAssetError(item.image)" />
                <strong>{{ item.name }}</strong>
                <span class="game-preview__price">{{ currency.format(item.retail / 100) }}</span>
                <small v-if="item.image_credit && usable(item.image)" class="game-preview__package-attribution">{{ item.image_credit }}</small>
              </component>
            </component>
            <button v-if="!storefront && packages.length > PACKAGE_LIMIT" type="button" class="game-preview__package-toggle" :aria-expanded="expandedPackages" aria-controls="game-preview-packages" @click="expandedPackages = !expandedPackages">
              {{ expandedPackages ? labels.showFewer : copy('viewAll') }} <ChevronDown aria-hidden="true" />
            </button>
          </template>
        </fieldset>

        <fieldset class="game-preview__panel" :disabled="layoutOnly">
          <legend class="game-preview__section-head">
            <span class="game-preview__step" aria-hidden="true">3</span>
            {{ copy('payment') }}
          </legend>
          <div v-if="storefront" class="game-preview__payment-grid game-preview__payment-grid--example">
            <div class="game-preview__payment"><Wallet aria-hidden="true" /><span>{{ copy('testWallet') }}</span></div>
            <div class="game-preview__payment"><QrCode aria-hidden="true" /><span>{{ copy('qrPreview') }}</span></div>
          </div>
          <div v-else class="game-preview__payment-grid">
            <label class="game-preview__payment" :class="{ 'game-preview__payment--selected': payment === 'test-wallet' }">
              <input type="radio" name="preview-game-payment" :checked="payment === 'test-wallet'" @change="emit('update:payment', 'test-wallet')" />
              <Wallet aria-hidden="true" />
              <span>{{ copy('testWallet') }}</span>
            </label>
            <label class="game-preview__payment" :class="{ 'game-preview__payment--selected': payment === 'test-qr' }">
              <input type="radio" name="preview-game-payment" :checked="payment === 'test-qr'" @change="emit('update:payment', 'test-qr')" />
              <QrCode aria-hidden="true" />
              <span>{{ copy('qrPreview') }}</span>
            </label>
          </div>
          <label v-if="stage === 'checkout' && !layoutOnly" class="game-preview__outcome">
            <span>{{ copy('resultPreview') }}</span>
            <select :value="outcome || 'success'" @change="emit('update:outcome', ($event.target as HTMLSelectElement).value as PreviewGameOutcome)">
              <option v-for="item in outcomes" :key="item.id" :value="item.id">{{ item.label }}</option>
            </select>
          </label>
        </fieldset>
      </div>

      <aside class="game-preview__summary" :aria-label="summaryLabel">
        <section class="game-preview__panel game-preview__review">
          <h2>{{ summaryLabel }}</h2>
          <p class="game-preview__review-title">{{ game.name }}</p>
          <dl v-if="!layoutOnly">
            <div v-if="uid"><dt>{{ style.uid === 'UID' ? copy('playerUid') : style.uid }}</dt><dd><bdi dir="ltr">{{ maskedUid }}</bdi></dd></div>
            <div><dt>{{ copy('package') }}</dt><dd>{{ selected?.name || '—' }}</dd></div>
            <div><dt>{{ copy('catalogPrice') }}</dt><dd>{{ selected ? currency.format(selected.retail / 100) : '—' }}</dd></div>
            <div v-if="!storefront"><dt>{{ copy('payment') }}</dt><dd>{{ payment === 'test-qr' ? copy('qrPreview') : copy('testWallet') }}</dd></div>
          </dl>
          <div v-if="!layoutOnly" class="game-preview__total"><span>{{ copy('total') }}</span><strong>{{ selected ? currency.format(selected.retail / 100) : '—' }}</strong></div>
          <LocaleLink v-if="showPreviewLink" :to="previewLink" class="game-preview__cta">{{ copy('preview') }} <ArrowRight aria-hidden="true" /></LocaleLink>
          <button v-else-if="!storefront" type="submit" :disabled="!ready" class="game-preview__cta">{{ flow }} <ArrowRight aria-hidden="true" /></button>
          <p v-if="!storefront || showPreviewLink" class="game-preview__safety"><ShieldCheck aria-hidden="true" /> {{ copy('previewDisclaimer') }}</p>
          <slot name="summary-actions" />
        </section>
        <section v-if="!storefront" class="game-preview__panel game-preview__promotion">
          <div><h2>{{ copy('previewPromotion') }}</h2><p>{{ copy('promotionPreviewNote') }}</p></div>
        </section>
      </aside>

      <div v-if="!storefront || showPreviewLink" class="game-preview__mobile-review">
        <div v-if="!layoutOnly" class="game-preview__mobile-total"><span>{{ copy('total') }}</span><strong>{{ selected ? currency.format(selected.retail / 100) : '—' }}</strong></div>
        <LocaleLink v-if="showPreviewLink" :to="previewLink" class="game-preview__cta">{{ copy('preview') }}</LocaleLink>
        <button v-else type="submit" :disabled="!ready" class="game-preview__cta">{{ flow }}</button>
      </div>
    </component>

    <section class="game-preview__panel game-preview__faq">
      <h2>{{ copy('faq') }}</h2>
      <details class="game-preview__help">
        <summary>{{ copy('uidHelp') }} · {{ game.name }}</summary>
        <p :lang="lang">{{ guide }}</p>
      </details>
      <details class="game-preview__help">
        <summary>{{ copy('paymentFaq') }}</summary>
        <p>{{ storefront && !showPreviewLink ? copy('testWallet') : copy('previewDisclaimer') }}</p>
      </details>
    </section>
    <section v-if="related.length || !storefront" class="game-preview__related">
      <header class="game-preview__related-head">
        <h2 v-if="related.length">{{ copy('relatedGames') }}</h2>
        <LocaleLink v-if="!storefront" :to="{path: '/preview', hash: '#preview-reviews', query: {reviewGame: String(game.id)}}" class="game-preview__review-link">
          <MessageSquare aria-hidden="true" /> {{ labels.reviews }} <span>{{ copy('sample') }}</span>
        </LocaleLink>
      </header>
      <div v-if="related.length" class="game-preview__related-grid">
        <LocaleLink v-for="relatedGame in related" :key="relatedGame.id"
          :to="storefront ? `/games/${relatedGame.id}` : {path: '/preview/games/details', query: {game: String(relatedGame.id)}}" class="game-preview__related-tile" :data-game-id="relatedGame.id">
          <GameTypographyCover :name="relatedGame.name" class="game-preview__related-cover" compact />
          <span>{{ relatedGame.name }}</span>
          <ArrowRight aria-hidden="true" />
        </LocaleLink>
      </div>
    </section>
    <slot />
  </article>
</template>

<style scoped src="./preview-game-detail.css"></style>
