export type UnknownRecord = Record<string, unknown>

function record(value: unknown): UnknownRecord | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as UnknownRecord : undefined
}

export function referralCodeFrom(value: unknown): string | undefined {
  const root = record(value)
  const nested = record(root?.referral)
  const codeRecord = record(root?.code)
  const code = codeRecord?.code ?? root?.code ?? root?.referralCode ?? root?.referral_code ?? nested?.code
  return typeof code === 'string' && code.trim() ? code.trim() : undefined
}

export function checkInAllowed(value: unknown): boolean {
  const root = record(value)
  if (root?.available === false || record(root?.today)) return false
  const allowed = root?.canCheckIn ?? root?.can_check_in
  return typeof allowed === 'boolean' ? allowed : root?.available === true
}

export function legalText(value: unknown): string {
  if (typeof value === 'string') return value
  const root = record(value)
  for (const key of ['text', 'body', 'content']) {
    if (typeof root?.[key] === 'string') return root[key] as string
  }
  return ''
}

export function legalSections(value: unknown): Array<{ title?: string; text: string }> {
  const root = record(value)
  const sections = root?.sections
  if (!Array.isArray(sections)) {
    const text = legalText(value)
    return text ? [{ text }] : []
  }
  return sections.flatMap((item) => {
    const section = record(item)
    const text = legalText(section)
    if (!text) return []
    return [{ ...(typeof section?.title === 'string' ? { title: section.title } : {}), text }]
  })
}
