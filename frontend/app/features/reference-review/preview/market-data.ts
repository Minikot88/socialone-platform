import type { PublicAsset } from '../../../services/market'

export const marketSections = [
  { id: 'games', label: 'เติมเกม', pages: [{ id: 'catalog', label: 'เลือกเกม' }, { id: 'details', label: 'รายละเอียด' }, { id: 'uid-guide', label: 'คู่มือ UID' }, { id: 'review', label: 'ตรวจสอบรายการ' }, { id: 'checkout', label: 'สรุปรายการ' }, { id: 'processing', label: 'กำลังดำเนินการ' }, { id: 'success', label: 'สำเร็จ' }, { id: 'failed', label: 'ไม่สำเร็จ' }] },
  { id: 'social', label: 'โซเชียล', pages: [{ id: 'hub', label: 'ศูนย์บริการ' }, { id: 'catalog', label: 'บริการ' }, { id: 'details', label: 'รายละเอียด' }, { id: 'order', label: 'สร้างรายการ' }, { id: 'history', label: 'ประวัติ' }] },
  { id: 'accounts', label: 'ไอดีเกม', pages: [{ id: 'listings', label: 'รายการ' }, { id: 'details', label: 'รายละเอียด' }, { id: 'favorites', label: 'รายการโปรด' }, { id: 'contact', label: 'ติดต่อผู้ขาย' }, { id: 'report', label: 'รายงานประกาศ' }] },
  { id: 'gear', label: 'อุปกรณ์', pages: [{ id: 'catalog', label: 'สินค้า' }, { id: 'details', label: 'รายละเอียด' }, { id: 'compare', label: 'เปรียบเทียบ' }, { id: 'offers', label: 'ข้อเสนอร้านค้า' }, { id: 'wishlist', label: 'สิ่งที่อยากได้' }] },
  { id: 'memberships', label: 'สมาชิก', pages: [{ id: 'catalog', label: 'แพ็กเกจ' }, { id: 'details', label: 'รายละเอียด' }, { id: 'compare', label: 'เปรียบเทียบ' }] },
  { id: 'mobile', label: 'เติมเงินมือถือ', pages: [{ id: 'catalog', label: 'บริการ' }, { id: 'checkout', label: 'สรุปรายการ' }, { id: 'status', label: 'สถานะ' }] },
  { id: 'prepaid', label: 'บัตรเติมเงิน', pages: [{ id: 'catalog', label: 'บัตรและมูลค่า' }, { id: 'checkout', label: 'สรุปรายการ' }, { id: 'status', label: 'การส่งมอบ' }] },
] as const satisfies readonly { id: string; label: string; pages: readonly { id: string; label: string }[] }[]

export type PreviewLiveGame = {
  id: string | number
  name: string
  price: number | null
  synced_packages?: number | null
  source?: string | null
  image?: string | null
  image_alt?: string | null
  image_credit?: string | null
  image_preview?: boolean
  assets?: readonly PublicAsset[]
}

export type PreviewCatalogState = 'loading' | 'ready' | 'error'

export type PreviewMarketItem = {
  id: string
  title: string
  category: string
  description: string
  price: number
  badge: string
  icon: string
}

// Clearly illustrative interface samples; these are never sent to a live catalog or checkout.
export const previewMarketItems: Record<Exclude<(typeof marketSections)[number]['id'], 'games'>, readonly PreviewMarketItem[]> = {
  social: [
    { id: 'social-sample-1', title: 'วางแผนคอนเทนต์ประจำสัปดาห์', category: 'คอนเทนต์', description: 'ชุดไอเดียโพสต์ 7 วันและตัวอย่างปฏิทินเผยแพร่', price: 199, badge: 'ตัวอย่าง', icon: '✦' },
    { id: 'social-sample-2', title: 'ตรวจความพร้อมของช่องทาง', category: 'ช่องทาง', description: 'ตรวจข้อมูลโปรไฟล์และความสม่ำเสมอของหน้าเพจ', price: 349, badge: 'ตัวอย่าง', icon: '◎' },
    { id: 'social-sample-3', title: 'รายงานสถิติแคมเปญ', category: 'เครื่องมือ', description: 'สรุปแนวโน้มการเข้าถึงจากข้อมูลที่เจ้าของช่องทางมีสิทธิ์ใช้', price: 499, badge: 'ตัวอย่าง', icon: '▤' },
  ],
  accounts: [
    { id: 'account-sample-1', title: 'ไอดี RPG · เซิร์ฟเวอร์เอเชีย', category: 'RPG', description: 'เลเวล 48 · ตัวละคร 12 ตัว · ชุดสะสม 9 ชุด', price: 950, badge: 'ประกาศตัวอย่าง', icon: '◈' },
    { id: 'account-sample-2', title: 'ไอดี MOBA · แรงก์ Diamond', category: 'MOBA', description: 'เลเวล 61 · ฮีโร่ 42 ตัว · สกินสะสม 18 ชุด', price: 1450, badge: 'ประกาศตัวอย่าง', icon: '◇' },
    { id: 'account-sample-3', title: 'ไอดี Adventure · พร้อมเล่นร่วมทีม', category: 'Adventure', description: 'เลเวล 32 · แผนที่ปลดล็อก 6 โซน · ชุดสะสม 5 ชุด', price: 650, badge: 'ประกาศตัวอย่าง', icon: '△' },
  ],
  gear: [
    { id: 'gear-sample-1', title: 'คีย์บอร์ดแมคคานิคอล 75%', category: 'คีย์บอร์ด', description: 'สวิตช์ Linear · ถอดเปลี่ยนสวิตช์ได้ · USB-C', price: 2290, badge: 'ตัวอย่าง', icon: '⌨' },
    { id: 'gear-sample-2', title: 'เมาส์เกมมิ่งไร้สาย 59 กรัม', category: 'เมาส์', description: 'เซ็นเซอร์ 26,000 DPI · โหมดไร้สาย 2.4 GHz', price: 1790, badge: 'ตัวอย่าง', icon: '⌁' },
    { id: 'gear-sample-3', title: 'หูฟังเกมมิ่งพร้อมไมค์ถอดได้', category: 'เสียง', description: 'ไดรเวอร์ 50 มม. · รองรับ PC และคอนโซลผ่าน 3.5 มม.', price: 1490, badge: 'ตัวอย่าง', icon: '◖' },
  ],
  memberships: [
    { id: 'member-sample-1', title: 'สมาชิกคลังเกม · Starter', category: 'รายเดือน', description: 'เล่นบน PC · โปรไฟล์ 1 บัญชี · ต่ออายุทุกเดือน', price: 129, badge: 'ตัวอย่าง', icon: '✧' },
    { id: 'member-sample-2', title: 'สมาชิกคลังเกม · Plus', category: 'รายเดือน', description: 'รองรับ PC และมือถือ · บันทึกเกมบนคลาวด์', price: 249, badge: 'ตัวอย่าง', icon: '✦' },
    { id: 'member-sample-3', title: 'สมาชิกคลังเกม · Family', category: 'รายปี', description: 'โปรไฟล์สูงสุด 4 บัญชี · จัดการสมาชิกจากอุปกรณ์หลัก', price: 1790, badge: 'ตัวอย่าง', icon: '✺' },
  ],
  mobile: [
    { id: 'mobile-100', title: 'เติมเงินมือถือ 100 บาท', category: 'เติมเงิน', description: 'รายการจำลองสำหรับทดสอบ Frontend', price: 100, badge: 'ตัวอย่าง', icon: '▣' },
  ],
  prepaid: [
    { id: 'prepaid-300', title: 'บัตรเติมเงิน 300 บาท', category: 'บัตรดิจิทัล', description: 'รหัสจำลองไม่สามารถนำไปใช้จริง', price: 300, badge: 'ตัวอย่าง', icon: '▤' },
  ],
}

