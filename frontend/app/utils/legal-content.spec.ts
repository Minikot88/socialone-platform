import { describe, expect, it } from 'vitest'
import { buildLegalPublishPatch, isLegalDraftPublishable, type LegalDraftEdit } from './legal-content'

const draftFixture: LegalDraftEdit = {
  locale: 'th-TH',
  version: '2026-01',
  title: 'ข้อกำหนดฉบับร่าง',
  body: 'เนื้อหาฉบับร่าง',
  effectiveAt: '',
}

describe('admin legal publication', () => {
  it('keeps a draft ineligible until an effective date is supplied', () => {
    expect(isLegalDraftPublishable(draftFixture)).toBe(false)
    expect(isLegalDraftPublishable({ ...draftFixture, effectiveAt: '2026-12-30T09:30' })).toBe(true)
  })

  it('builds an explicitly published payload with a normalized effective time', () => {
    const patch = buildLegalPublishPatch({ ...draftFixture, effectiveAt: '2026-12-30T09:30' })

    expect(patch).toEqual({
      locale: 'th-TH',
      version: '2026-01',
      title: 'ข้อกำหนดฉบับร่าง',
      body: 'เนื้อหาฉบับร่าง',
      effective_at: new Date('2026-12-30T09:30').toISOString(),
      status: 'published',
    })
  })
})
