const blockerLabels: Record<string, { th: string; en: string }> = {
  MARKET_DISABLED: {
    th: 'ตลาดของสินค้ายังไม่เปิดใช้งาน',
    en: 'The product’s market is disabled.',
  },
  ACTIVE_CATEGORY_REQUIRED: {
    th: 'ต้องมีหมวดหมู่ที่เปิดใช้งาน',
    en: 'An active category is required.',
  },
  COMPLIANCE_APPROVAL_REQUIRED: {
    th: 'ต้องผ่านการตรวจสอบบริการ',
    en: 'The service must pass compliance review.',
  },
  EFFECTIVE_RETAIL_PRICE_REQUIRED: {
    th: 'ทุกแพ็กเกจที่เปิดใช้งานต้องมีราคาขายปลีกที่มีผลในสกุลเงินของตลาด',
    en: 'Each active variant needs a current retail price in the market currency.',
  },
  APPROVED_PRICE_POLICY_REQUIRED: {
    th: 'ต้องได้รับอนุมัตินโยบายราคาจากเจ้าของก่อนเผยแพร่',
    en: 'The owner must approve the pricing policy before publication.',
  },
  PRICE_POLICY_MATCH_REQUIRED: {
    th: 'ราคาของทุกแพ็กเกจที่เปิดใช้งานต้องตรงกับกฎราคาที่มีผล',
    en: 'Every active variant price must match its applicable pricing rule.',
  },
  DISTRIBUTION_RIGHTS_REQUIRED: {
    th: 'ต้องมีหลักฐานสิทธิ์จำหน่ายที่อนุมัติสำหรับสินค้าและตลาดนี้',
    en: 'Approved proof of distribution rights is required for this product and market.',
  },
  VERIFIED_AVAILABLE_VARIANT_REQUIRED: {
    th: 'ตรวจสอบแหล่งสินค้าและวิธีส่งมอบของทุกแพ็กเกจที่เปิดใช้งาน ต้องมีอย่างน้อยหนึ่งแพ็กเกจพร้อมขาย',
    en: 'Check sources and delivery for all active variants. At least one must be available.',
  },
}

export function blockerLabel(code: string, locale = 'th') {
  const language = locale === 'en' ? 'en' : 'th'
  const label = blockerLabels[code]?.[language]
  if (label) return label
  if (/^[A-Z0-9_]{1,80}$/.test(code)) {
    return language === 'en' ? `Additional requirement (${code})` : `เงื่อนไขเพิ่มเติม (${code})`
  }
  return language === 'en' ? 'Additional system requirement' : 'เงื่อนไขเพิ่มเติมที่ระบบระบุ'
}

export function draftReadiness(row: Record<string, unknown>, locale = 'th') {
  const value = row.readiness as { product_id?: unknown; eligible?: unknown; blockers?: unknown } | null
  if (row.status !== 'draft' || !value || typeof row.id !== 'string' || value.product_id !== row.id ||
      !Array.isArray(value.blockers) || !value.blockers.every(code => typeof code === 'string') ||
      value.eligible !== (value.blockers.length === 0)) return null
  return value.blockers.map(code => blockerLabel(code, locale))
}
