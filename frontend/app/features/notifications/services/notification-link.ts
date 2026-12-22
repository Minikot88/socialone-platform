import type { Notice } from '../../../services/market'
export function contentNotificationLink(item: Pick<Notice, 'kind' | 'reference'>) {
  const kinds = ['GAME_UPDATE','GAME_EVENT','NEW_SKIN','GAME_REMINDER','GAME_END_REMINDER','PROMOTION']
  return kinds.includes(item.kind) && /^[a-z0-9][a-z0-9-]{1,79}$/.test(item.reference) ? '/news/' + item.reference : undefined
}
