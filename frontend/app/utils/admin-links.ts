export const adminLinkGroups = [
  {
    label: "ภาพรวม",
    links: [
      ["dashboard", "ภาพรวม"],
    ],
  },
  {
    label: "คำสั่งซื้อและบัญชี",
    links: [
      ["orders", "คำสั่งซื้อ"],
      ["users", "สมาชิก"],
      ["roles", "บทบาท"],
      ["permissions", "สิทธิ์"],
    ],
  },
  {
    label: "แค็ตตาล็อก",
    links: [
      ["catalog", "Catalog"],
      ["games", "เกม"],
      ["packages", "แพ็กเกจ"],
      ["social", "Social"],
      ["service-approval", "อนุมัติบริการ"],
      ["memberships", "Digital"],
      ["mobile", "มือถือ"],
      ["prepaid", "บัตรเติมเงิน"],
    ],
  },
  {
    label: "ผู้ให้บริการ",
    links: [
      ["providers", "Provider"],
      ["provider-products", "Provider data"],
      ["provider-sync", "Sync history"],
      ["provider-mappings", "Mappings"],
      ["provider-balances", "Balances"],
    ],
  },
  {
    label: "ตลาดและราคา",
    links: [
      ["pricing", "Pricing"],
      ["classifieds", "ไอดีเกม"],
      ["listing-reports", "รายงานประกาศ"],
      ["gear", "Gear"],
      ["partners", "Partners"],
      ["affiliate-report", "Affiliate report"],
      ["product-feed", "Feed"],
    ],
  },
  {
    label: "เนื้อหาและสิทธิพิเศษ",
    links: [
      ["promotions", "กิจกรรม/โปร"],
      ["loyalty", "VIP/Points"],
      ["cms-activities", "CMS"],
      ["media", "Media"],
      ["seo", "ภาษา/SEO"],
    ],
  },
  {
    label: "การเงินและรายงาน",
    links: [
      ["financial-overview", "การเงิน"],
      ["wallets", "Wallet"],
      ["payments", "Payments"],
      ["ledger", "Ledger"],
      ["refunds", "Refunds"],
      ["reconciliation", "Reconciliation"],
      ["reports", "Reports"],
    ],
  },
  {
    label: "ช่วยเหลือและการสื่อสาร",
    links: [
      ["support", "Support"],
      ["reviews", "Reviews"],
      ["review-reports", "Review reports"],
      ["notifications", "Notifications"],
      ["notification-templates", "Templates"],
    ],
  },
  {
    label: "ระบบและความปลอดภัย",
    links: [
      ["audit", "Audit"],
      ["health", "Health"],
      ["settings", "Settings"],
      ["feature-flags", "Flags"],
    ],
  },
] as const;

export const adminLinks = adminLinkGroups.flatMap<readonly [string, string]>(group => group.links);
