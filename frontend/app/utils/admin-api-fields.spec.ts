import { describe, expect, it } from 'vitest'
import { adminApiFieldKey } from './admin-api-fields'

describe('admin API field mappings', () => {
  it('maps the promotion expiry column to the API end timestamp', () => {
    expect(adminApiFieldKey('promotions', 'expires_at')).toBe('ends_at')
  })

  it('maps the notification template key column to the API template_key field', () => {
    expect(adminApiFieldKey('notification-templates', 'key')).toBe('template_key')
  })

  it('leaves fields unchanged when a screen has no explicit alias', () => {
    expect(adminApiFieldKey('orders', 'status')).toBe('status')
  })
})
