export type LegalDraftEdit = {
  locale: string
  version: string
  title: string
  body: string
  effectiveAt: string
}

export function isLegalDraftPublishable(value?: Pick<LegalDraftEdit, 'effectiveAt'>): boolean {
  return Boolean(value?.effectiveAt)
}

export function buildLegalPublishPatch(value: LegalDraftEdit) {
  return {
    locale: value.locale,
    version: value.version,
    title: value.title,
    body: value.body,
    effective_at: new Date(value.effectiveAt).toISOString(),
    status: 'published' as const,
  }
}
