export type V49ScreenRole = 'user' | 'admin'

export type V49Screen = {
  id: number
  title: string
  titleEn: string
  role: V49ScreenRole
  section: string
  page: string
  path: string
}

const titles = [
  ['หน้าแรก', 'Homepage'], ['ผลการค้นหา', 'Global Search'], ['กิจกรรม', 'Activities'],
  ['รายละเอียดกิจกรรม', 'Activity Detail'], ['รีวิวลูกค้า', 'Customer Reviews'],
  ['แค็ตตาล็อกเกมทั้งหมด', 'Game Catalog'], ['รายละเอียดเกมและเลือกแพ็กเกจ', 'Game Detail'],
  ['คู่มือค้นหา UID', 'UID Guide'], ['ตรวจสอบรายการเติมเกม', 'Top-up Review'],
  ['สถานะกำลังดำเนินการ', 'Top-up Processing'], ['สถานะเติมเกมสำเร็จ', 'Top-up Success'],
  ['สถานะเติมเกมไม่สำเร็จ', 'Top-up Failed'], ['ศูนย์บริการโซเชียลมีเดีย', 'Social Hub'],
  ['แค็ตตาล็อกบริการ', 'Social Catalog'], ['รายละเอียดบริการ', 'Service Detail'],
  ['แบบฟอร์มคำขอบริการ', 'Service Request'], ['ประวัติรายการบริการโซเชียล', 'Service History'],
  ['ตลาดประกาศไอดีเกม', 'Account Marketplace'], ['รายละเอียดประกาศ', 'Listing Detail'],
  ['ติดต่อผู้ลงประกาศ', 'Contact Seller'], ['รายงานประกาศ', 'Report Listing'],
  ['แค็ตตาล็อกอุปกรณ์เกมมิ่ง', 'Gear Catalog'], ['รายละเอียดสินค้า', 'Product Detail'],
  ['เปรียบเทียบสินค้า', 'Product Comparison'], ['เปรียบเทียบข้อเสนอจากร้านค้า', 'Store Offers'],
  ['เลือกแพลตฟอร์มและแพ็กเกจ', 'Membership Catalog'], ['รายละเอียดแพ็กเกจสมาชิก', 'Membership Detail'],
  ['เปรียบเทียบแพ็กเกจ', 'Plan Comparison'], ['เข้าสู่ระบบ', 'Login'], ['สมัครสมาชิก', 'Register'],
  ['กู้คืนรหัสผ่าน', 'Forgot Password'], ['ตั้งรหัสผ่านใหม่', 'Reset Password'],
  ['ยืนยันบัญชี', 'Account Verification'], ['ยืนยันตัวตนสองขั้นตอน', 'Two-Factor Authentication'],
  ['เซสชันหมดอายุ', 'Session Expired'], ['ภาพรวมบัญชีลูกค้า', 'Customer Dashboard'],
  ['บัญชีของฉัน', 'My Account'], ['รายการโปรด', 'Favorites'], ['รายการที่ดูล่าสุด', 'Recently Viewed'],
  ['การแจ้งเตือน', 'Notifications'], ['คะแนนสะสมและสิทธิพิเศษ', 'Loyalty & Rewards'],
  ['คูปองของฉัน', 'My Coupons'], ['แนะนำเพื่อน', 'Referral'], ['เช็กอินรายวัน', 'Daily Check-in'],
  ['กระเป๋าเงิน', 'Wallet'], ['เติมเครดิต', 'Deposit'], ['ชำระเงิน', 'Payment'],
  ['ตะกร้าสินค้า', 'Shopping Cart'], ['ตรวจสอบคำสั่งซื้อ', 'Checkout'], ['ประวัติคำสั่งซื้อ', 'Order History'],
  ['รายละเอียดและติดตามคำสั่งซื้อ', 'Order Tracking'], ['ประวัติธุรกรรม', 'Transaction History'],
  ['ประวัติการคืนเครดิต', 'Refund History'], ['ข่าวสารเกม', 'Gaming News'],
  ['รายละเอียดข่าวและบทความ', 'Article Detail'], ['สกินและไอเทมใหม่', 'Skins & Items'],
  ['รายละเอียดสกิน', 'Skin Detail'], ['กิจกรรม', 'Events'], ['รายละเอียดกิจกรรม', 'Event Detail'],
  ['ปฏิทินกิจกรรม', 'Event Calendar'], ['ศูนย์ช่วยเหลือ', 'Help Center'], ['คำถามที่พบบ่อย', 'FAQ'],
  ['คำร้องของฉัน', 'My Tickets'], ['สร้างคำร้อง', 'Create Ticket'],
  ['รายละเอียดคำร้องและการสนทนา', 'Ticket Conversation'], ['เกี่ยวกับ SocialOne', 'About Us'],
  ['ติดต่อเรา', 'Contact Us'], ['ข้อกำหนดการใช้งาน', 'Terms of Service'],
  ['นโยบายความเป็นส่วนตัว', 'Privacy Policy'], ['นโยบายคืนเงิน', 'Refund Policy'],
  ['การเปิดเผยข้อมูล Affiliate', 'Affiliate Disclosure'], ['Admin Dashboard', 'Admin Overview'],
  ['จัดการคำสั่งซื้อ', 'Order Management'], ['จัดการรายละเอียดคำสั่งซื้อ', 'Order Detail Management'],
  ['จัดการลูกค้า', 'Customer Management'], ['จัดการบทบาทและสิทธิ์', 'RBAC Management'],
  ['จัดการ Provider API', 'Provider Management'], ['ประวัติการ Sync', 'Sync History'],
  ['จัดการเกม', 'Game Management'], ['จัดการแพ็กเกจเกม', 'Package Management'],
  ['จัดการแค็ตตาล็อก Social', 'Social Catalog Management'],
  ['ตรวจสอบและเผยแพร่บริการ', 'Service Approval'], ['จัดการประกาศไอดีเกม', 'Classified Management'],
  ['จัดการสินค้าอุปกรณ์เกมมิ่ง', 'Gear Management'], ['จัดการสมาชิกดิจิทัล', 'Membership Management'],
  ['จัดการพันธมิตรและร้านค้า', 'Partner Management'], ['จัดการ Product Feed และลิงก์', 'Product Feed Management'],
  ['ตั้งราคาขายและ Markup', 'Pricing Management'], ['ภาพรวมการเงินและ Wallet', 'Financial Dashboard'],
  ['จัดการบัญชี Ledger', 'Ledger Management'], ['จัดการคืนเครดิต', 'Refund Management'],
  ['จัดการกิจกรรมและคูปอง', 'Activity & Coupon Management'],
  ['จัดการสมาชิก VIP และคะแนนสะสม', 'VIP & Loyalty'], ['จัดการเนื้อหา CMS', 'CMS Management'],
  ['คลังภาพและสื่อ', 'Media Library'], ['จัดการภาษาและ SEO', 'Language & SEO'],
  ['จัดการการแจ้งเตือน', 'Notification Management'], ['จัดการคำร้องลูกค้า', 'Support Management'],
  ['รายงานและ Business Analytics', 'Reports & Analytics'], ['ประวัติ Audit Log', 'Audit Logs'],
  ['สถานะระบบ', 'System Health'], ['การตั้งค่าระบบ', 'System Settings'], ['ไม่มีข้อมูล', 'Empty State'],
  ['เกิดข้อผิดพลาด', 'Error State'], ['ไม่มีอินเทอร์เน็ต', 'Offline'], ['ไม่มีสิทธิ์เข้าถึง', 'Access Denied'],
  ['เติมเงินมือถือ', 'Mobile Recharge'], ['บัตรเติมเงิน', 'Prepaid Cards'],
  ['จัดการเติมเงินมือถือ', 'Mobile Recharge Management'], ['จัดการบัตรเติมเงิน', 'Prepaid Card Management'],
] as const

const targets = [
  'home/overview', 'home/search', 'stories/activities', 'stories/activity-detail', 'stories/reviews',
  'games/catalog', 'games/details', 'games/uid-guide', 'games/review', 'games/processing', 'games/success', 'games/failed',
  'social/hub', 'social/catalog', 'social/details', 'social/order', 'social/history',
  'accounts/listings', 'accounts/details', 'accounts/contact', 'accounts/report',
  'gear/catalog', 'gear/details', 'gear/compare', 'gear/offers',
  'memberships/catalog', 'memberships/details', 'memberships/compare',
  'customer/entry', 'customer/register', 'customer/recovery', 'customer/reset', 'customer/verification',
  'customer/two-factor', 'customer/expired', 'customer/dashboard', 'customer/profile', 'customer/favorites',
  'customer/recent', 'customer/notifications', 'customer/loyalty', 'customer/coupons', 'customer/referral',
  'customer/checkin', 'customer/wallet', 'customer/deposit', 'customer/payment', 'customer/cart',
  'customer/checkout', 'customer/orders', 'customer/tracking', 'customer/transactions', 'customer/refunds',
  'stories/news', 'stories/article', 'stories/skins', 'stories/skin-detail', 'stories/activities',
  'stories/activity-detail', 'stories/calendar', 'help/overview', 'help/faq', 'customer/support',
  'customer/support-create', 'customer/support-detail', 'help/about', 'help/contact', 'help/terms',
  'help/privacy', 'help/refunds', 'help/affiliate',
  'admin/overview', 'admin/orders', 'admin/order-detail', 'admin/customers', 'admin/roles', 'admin/providers',
  'admin/sync', 'admin/games', 'admin/packages', 'admin/social-catalog', 'admin/service-approval',
  'admin/accounts', 'admin/gear', 'admin/memberships', 'admin/partners', 'admin/feeds', 'admin/pricing',
  'admin/finance', 'admin/ledger', 'admin/refunds', 'admin/activities', 'admin/vip', 'admin/cms',
  'admin/media', 'admin/seo', 'admin/notifications', 'admin/support', 'admin/analytics', 'admin/audit',
  'admin/health', 'admin/settings',
  'system/empty', 'system/error', 'system/offline', 'system/denied',
  'mobile/catalog', 'prepaid/catalog', 'admin/mobile', 'admin/prepaid',
] as const

function roleFor(id: number): V49ScreenRole {
  return (id >= 72 && id <= 102) || id >= 109 ? 'admin' : 'user'
}

export const v49Screens: readonly V49Screen[] = titles.map(([title, titleEn], index) => {
  const id = index + 1
  const [section, page] = targets[index]!.split('/')
  return { id, title, titleEn, role: roleFor(id), section: section!, page: page!, path: `/preview/v49/${id}` }
})

const screensById = new Map(v49Screens.map(screen => [screen.id, screen]))

export function v49Screen(id: number): V49Screen | undefined {
  return Number.isInteger(id) ? screensById.get(id) : undefined
}
