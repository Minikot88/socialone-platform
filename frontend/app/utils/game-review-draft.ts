import type { InjectionKey, Ref } from 'vue'

type GameReviewDraft = {
  gameId: string
  variantId: string
  values: Record<string, string | number | boolean>
}

export const gameReviewDraftKey: InjectionKey<Ref<GameReviewDraft | null>> = Symbol('gameReviewDraft')
