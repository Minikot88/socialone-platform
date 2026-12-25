const apiFieldAliases: Record<string, Record<string, string>> = {
  promotions: { expires_at: 'ends_at' },
  'notification-templates': { key: 'template_key' },
}

export function adminApiFieldKey(screen: string, uiKey: string): string {
  return apiFieldAliases[screen]?.[uiKey] ?? uiKey
}
