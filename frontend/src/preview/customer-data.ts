export type CustomerPreviewPage = { id: string; label: string }

export const customerSections: readonly { id: string; label: string; pages: readonly CustomerPreviewPage[] }[] = [
  {
    id: 'customer',
    label: 'บัญชีลูกค้า',
    pages: [
      { id: 'entry', label: 'เข้าสู่ระบบ' },
      { id: 'register', label: 'สมัครสมาชิก' },
      { id: 'recovery', label: 'กู้คืนบัญชี' },
      { id: 'verification', label: 'ทดลองหน้าการยืนยันบัญชี' },
      { id: 'dashboard', label: 'ภาพรวม' },
      { id: 'profile', label: 'โปรไฟล์' },
      { id: 'security', label: 'ความปลอดภัย' },
      { id: 'preferences', label: 'การตั้งค่า' },
      { id: 'wallet', label: 'กระเป๋า TEST' },
      { id: 'deposit', label: 'เติมเครดิต TEST' },
      { id: 'cart', label: 'ตะกร้า' },
      { id: 'checkout', label: 'ชำระเงิน' },
      { id: 'orders', label: 'คำสั่งซื้อ' },
      { id: 'tracking', label: 'ติดตามรายการ' },
      { id: 'history', label: 'ประวัติและคืนเงิน' },
      { id: 'favorites', label: 'รายการโปรด' },
      { id: 'recent', label: 'ดูล่าสุด' },
      { id: 'membership', label: 'สมาชิก VIP' },
      { id: 'loyalty', label: 'แต้มสะสม' },
      { id: 'coupons', label: 'คูปอง' },
      { id: 'referral', label: 'แนะนำเพื่อน' },
      { id: 'notifications', label: 'การแจ้งเตือน' },
      { id: 'support', label: 'ศูนย์ช่วยเหลือ' },
      { id: 'privacy', label: 'ข้อมูลและความเป็นส่วนตัว' },
    ],
  },
] as const

type PreviewNotification = { id: string; title: string; category: string; detail: string; read: boolean }
export type PreviewTicket = { id: string; topic: 'payment' | 'order' | 'refund' | 'security'; detail: string }

export const customerSample = {
  displayName: 'ผู้เล่นตัวอย่าง',
  email: 'sample@example.test',
  balance: 250,
  currency: '฿',
  cartPrice: 120,
  orders: [
    { id: 'SO-DEMO-2048', item: 'แพ็กเกจเกม · ตัวอย่าง', status: 'กำลังดำเนินการ', date: '2026-12-15T05:00:00Z', amount: 120 },
    { id: 'SO-DEMO-1982', item: 'บัตรดิจิทัล · ตัวอย่าง', status: 'สำเร็จ', date: '2026-12-12T05:00:00Z', amount: 80 },
  ],
  favorites: [
    { id: 'magic-chess', title: 'Magic Chess: Go Go', description: 'เติมเกม', to: '/preview/games/details?game=45' },
    { id: 'blood-strike', title: 'Blood Strike', description: 'เติมเกม', to: '/preview/games/details?game=43' },
    { id: 'keyboard', title: 'คีย์บอร์ดเกมมิ่ง', description: 'อุปกรณ์เกมมิ่ง', to: '/preview/gear/catalog' },
  ],
  recent: [
    { id: 'valorant', title: 'VALORANT', description: 'วันนี้', to: '/preview/games/details?game=30' },
    { id: 'free-fire', title: 'Free Fire', description: 'เมื่อวาน', to: '/preview/games/details?game=29' },
  ],
  notifications: [
    { id: 'order', title: 'คำสั่งซื้อ SO-DEMO-2048 กำลังดำเนินการ', category: 'คำสั่งซื้อ · วันนี้', detail: 'ตรวจความคืบหน้าล่าสุดของแพ็กเกจในหน้าติดตามรายการ', read: false },
    { id: 'coupon', title: 'คูปองต้อนรับ WELCOME-DEMO พร้อมใช้', category: 'สิทธิประโยชน์ · วันนี้', detail: 'ส่วนลดตัวอย่าง ฿20 สำหรับรายการที่มียอดตั้งแต่ ฿200', read: false },
    { id: 'security', title: 'ตั้งค่าการแจ้งเตือนความปลอดภัยได้แล้ว', category: 'บัญชี · เมื่อวาน', detail: 'ตรวจการแจ้งเตือนเข้าใช้งานใหม่ในเมนูความปลอดภัย', read: true },
  ] satisfies readonly PreviewNotification[],
  tickets: [
    { id: 'SUP-DEMO-52', topic: 'payment', detail: 'ขอตรวจสอบยอดเครดิตของรายการ SO-DEMO-2048' },
  ] satisfies readonly PreviewTicket[],
} as const
