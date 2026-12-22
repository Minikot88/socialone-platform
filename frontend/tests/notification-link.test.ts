import { expect, it } from 'vitest'
import { contentNotificationLink } from '../app/features/notifications/services/notification-link'
it('links only validated editorial references to local content', () => {
  expect(contentNotificationLink({kind:'GAME_END_REMINDER',reference:'official-event'})).toBe('/news/official-event')
  expect(contentNotificationLink({kind:'GAME_UPDATE',reference:'https://other.test/'})).toBeUndefined()
  expect(contentNotificationLink({kind:'WALLET',reference:'official-event'})).toBeUndefined()
})
