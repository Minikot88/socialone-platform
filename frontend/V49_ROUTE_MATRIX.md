# SocialOne V49 — Canonical Route Matrix

Generated from the verified Version 49 screen inventory and the frontend registry. The canonical review route is `/preview/v49/:screenId`; the workflow target is the reusable renderer key used by the existing preview application.

- Total: 110 canonical routes
- User: 77 routes (1–71, 103–108)
- Admin: 33 routes (72–102, 109–110)
- UI Review index: `/preview/v49`
- Frontend-only: all mutable behavior uses the V49 mock repositories; no provider or production transaction is invoked.

| ID | Role | Canonical route | Workflow target | Type | Inventory fields/content |
|---:|---|---|---|---|---|
| 1 | user | [หน้าแรก](/preview/v49/1) | `home/overview` | home | Renderer-specific |
| 2 | user | [ผลการค้นหา](/preview/v49/2) | `home/search` | search | Renderer-specific |
| 3 | user | [กิจกรรม](/preview/v49/3) | `stories/activities` | catalog | เติมเกม · บริการโซเชียล · ตลาดไอดีเกม · อุปกรณ์เกมมิ่ง · สมาชิกดิจิทัล |
| 4 | user | [รายละเอียดกิจกรรม](/preview/v49/4) | `stories/activity-detail` | detail | หัวข้อกิจกรรม · รายละเอียด · ระยะเวลา |
| 5 | user | [รีวิวลูกค้า](/preview/v49/5) | `stories/reviews` | reviews | Renderer-specific |
| 6 | user | [แค็ตตาล็อกเกมทั้งหมด](/preview/v49/6) | `games/catalog` | games | Renderer-specific |
| 7 | user | [รายละเอียดเกมและเลือกแพ็กเกจ](/preview/v49/7) | `games/details` | game | Renderer-specific |
| 8 | user | [คู่มือค้นหา UID](/preview/v49/8) | `games/uid-guide` | article | เปิดเกมและเข้าสู่โปรไฟล์ · คัดลอก UID · ตรวจสอบ UID ก่อนยืนยัน |
| 9 | user | [ตรวจสอบรายการเติมเกม](/preview/v49/9) | `games/review` | review | ชื่อเกม · UID · แพ็กเกจ · ยอดชำระ (ทดสอบ) |
| 10 | user | [สถานะกำลังดำเนินการ](/preview/v49/10) | `games/processing` | status | กำลังตรวจสอบรายการ · รายการของคุณอยู่ในคิวประมวลผล |
| 11 | user | [สถานะเติมเกมสำเร็จ](/preview/v49/11) | `games/success` | status | เติมเกมสำเร็จ · ตัวอย่างสถานะการดำเนินการสำเร็จ |
| 12 | user | [สถานะเติมเกมไม่สำเร็จ](/preview/v49/12) | `games/failed` | status | ไม่สามารถดำเนินการรายการ · ตรวจสอบข้อมูลหรือติดต่อเจ้าหน้าที่ |
| 13 | user | [ศูนย์บริการโซเชียลมีเดีย](/preview/v49/13) | `social/hub` | catalog | YouTube · TikTok · Facebook · Instagram · Discord |
| 14 | user | [แค็ตตาล็อกบริการ](/preview/v49/14) | `social/catalog` | services | Renderer-specific |
| 15 | user | [รายละเอียดบริการ](/preview/v49/15) | `social/details` | detail | บริการโปรโมตคอนเทนต์ · รายละเอียดบริการ · ระยะเวลาดำเนินการ · ข้อกำหนด |
| 16 | user | [แบบฟอร์มคำขอบริการ](/preview/v49/16) | `social/order` | form | แพลตฟอร์ม · บริการที่เลือก · URL คอนเทนต์ · รายละเอียดคำขอ |
| 17 | user | [ประวัติรายการบริการโซเชียล](/preview/v49/17) | `social/history` | table | เลขรายการ · แพลตฟอร์ม · บริการ · สถานะ |
| 18 | user | [ตลาดประกาศไอดีเกม](/preview/v49/18) | `accounts/listings` | catalog | RoV · Free Fire · PUBG Mobile · Genshin Impact · Honkai: Star Rail · Magic Chess |
| 19 | user | [รายละเอียดประกาศ](/preview/v49/19) | `accounts/details` | detail | ประกาศไอดีเกมตัวอย่าง · รายละเอียดบัญชี · ราคาเสนอขาย · ข้อควรทราบ |
| 20 | user | [ติดต่อผู้ลงประกาศ](/preview/v49/20) | `accounts/contact` | form | ชื่อผู้ลงประกาศ · ช่องทางติดต่อ · ข้อความถึงผู้ลงประกาศ |
| 21 | user | [รายงานประกาศ](/preview/v49/21) | `accounts/report` | form | เหตุผลในการรายงาน · รายละเอียดเพิ่มเติม · หลักฐานอ้างอิง |
| 22 | user | [แค็ตตาล็อกอุปกรณ์เกมมิ่ง](/preview/v49/22) | `gear/catalog` | catalog | คีย์บอร์ด Mechanical · เมาส์ไร้สาย · หูฟัง Gaming · จอ Gaming · Game Controller · Mouse Pad |
| 23 | user | [รายละเอียดสินค้า](/preview/v49/23) | `gear/details` | detail | คีย์บอร์ด Mechanical · ข้อมูลสเปก · รายละเอียดสินค้า · ข้อเสนอจากพันธมิตร |
| 24 | user | [เปรียบเทียบสินค้า](/preview/v49/24) | `gear/compare` | compare | ราคา · ประเภท · การเชื่อมต่อ · การรับประกัน |
| 25 | user | [เปรียบเทียบข้อเสนอจากร้านค้า](/preview/v49/25) | `gear/offers` | table | ร้านค้า · สินค้า · ราคา · ข้อเสนอ |
| 26 | user | [เลือกแพลตฟอร์มและแพ็กเกจ](/preview/v49/26) | `memberships/catalog` | catalog | Streaming · AI · Productivity · Creative Tools · Music · Cloud Storage |
| 27 | user | [รายละเอียดแพ็กเกจสมาชิก](/preview/v49/27) | `memberships/details` | detail | แพ็กเกจสมาชิกตัวอย่าง · คุณสมบัติ · ระยะเวลา · ราคาและเงื่อนไข |
| 28 | user | [เปรียบเทียบแพ็กเกจ](/preview/v49/28) | `memberships/compare` | compare | ราคาเดือน · จำนวนผู้ใช้ · ฟีเจอร์ · การต่ออายุ |
| 29 | user | [เข้าสู่ระบบ](/preview/v49/29) | `customer/entry` | auth | อีเมล · รหัสผ่าน |
| 30 | user | [สมัครสมาชิก](/preview/v49/30) | `customer/register` | auth | ชื่อผู้ใช้ · อีเมล · รหัสผ่าน · ยืนยันรหัสผ่าน |
| 31 | user | [กู้คืนรหัสผ่าน](/preview/v49/31) | `customer/recovery` | auth | อีเมล |
| 32 | user | [ตั้งรหัสผ่านใหม่](/preview/v49/32) | `customer/reset` | auth | รหัสผ่านใหม่ · ยืนยันรหัสผ่าน |
| 33 | user | [ยืนยันบัญชี](/preview/v49/33) | `customer/verification` | auth | อีเมล · รหัสยืนยัน |
| 34 | user | [ยืนยันตัวตนสองขั้นตอน](/preview/v49/34) | `customer/two-factor` | auth | รหัส 6 หลัก |
| 35 | user | [เซสชันหมดอายุ](/preview/v49/35) | `customer/expired` | status | เซสชันหมดอายุ · กรุณาเข้าสู่ระบบใหม่ |
| 36 | user | [ภาพรวมบัญชีลูกค้า](/preview/v49/36) | `customer/dashboard` | dashboard | Renderer-specific |
| 37 | user | [บัญชีของฉัน](/preview/v49/37) | `customer/profile` | account | Renderer-specific |
| 38 | user | [รายการโปรด](/preview/v49/38) | `customer/favorites` | favorites | Renderer-specific |
| 39 | user | [รายการที่ดูล่าสุด](/preview/v49/39) | `customer/recent` | games | Renderer-specific |
| 40 | user | [การแจ้งเตือน](/preview/v49/40) | `customer/notifications` | notifications | Renderer-specific |
| 41 | user | [คะแนนสะสมและสิทธิพิเศษ](/preview/v49/41) | `customer/loyalty` | loyalty | Renderer-specific |
| 42 | user | [คูปองของฉัน](/preview/v49/42) | `customer/coupons` | catalog | WELCOME · GAME DAY · MEMBER |
| 43 | user | [แนะนำเพื่อน](/preview/v49/43) | `customer/referral` | referral | Renderer-specific |
| 44 | user | [เช็กอินรายวัน](/preview/v49/44) | `customer/checkin` | checkin | Renderer-specific |
| 45 | user | [กระเป๋าเงิน](/preview/v49/45) | `customer/wallet` | wallet | Renderer-specific |
| 46 | user | [เติมเครดิต](/preview/v49/46) | `customer/deposit` | form | จำนวนเครดิต · วิธีชำระเงิน (ทดสอบ) · หมายเหตุ |
| 47 | user | [ชำระเงิน](/preview/v49/47) | `customer/payment` | payment | Renderer-specific |
| 48 | user | [ตะกร้าสินค้า](/preview/v49/48) | `customer/cart` | cart | Renderer-specific |
| 49 | user | [ตรวจสอบคำสั่งซื้อ](/preview/v49/49) | `customer/checkout` | checkout | Renderer-specific |
| 50 | user | [ประวัติคำสั่งซื้อ](/preview/v49/50) | `customer/orders` | table | เลขคำสั่งซื้อ · รายการ · ยอดรวม · สถานะ |
| 51 | user | [รายละเอียดและติดตามคำสั่งซื้อ](/preview/v49/51) | `customer/tracking` | tracking | Renderer-specific |
| 52 | user | [ประวัติธุรกรรม](/preview/v49/52) | `customer/transactions` | table | รหัสธุรกรรม · ประเภท · ยอดเครดิต · วันที่ · สถานะ |
| 53 | user | [ประวัติการคืนเครดิต](/preview/v49/53) | `customer/refunds` | table | รหัสคืนเครดิต · คำสั่งซื้อ · จำนวนเครดิต · สถานะ |
| 54 | user | [ข่าวสารเกม](/preview/v49/54) | `stories/news` | catalog | ข่าวอัปเดตแพตช์ · แนะนำเกมใหม่ · กิจกรรมประจำเดือน |
| 55 | user | [รายละเอียดข่าวและบทความ](/preview/v49/55) | `stories/article` | article | ภาพรวมการอัปเดต · รายละเอียดข่าว · ข่าวที่เกี่ยวข้อง |
| 56 | user | [สกินและไอเทมใหม่](/preview/v49/56) | `stories/skins` | catalog | สกินตัวอย่าง A · สกินตัวอย่าง B · ไอเทมกิจกรรม |
| 57 | user | [รายละเอียดสกิน](/preview/v49/57) | `stories/skin-detail` | detail | สกินตัวอย่าง · รายละเอียดรูปลักษณ์ · ระยะเวลากิจกรรม |
| 58 | user | [กิจกรรม](/preview/v49/58) | `stories/activities` | catalog | กิจกรรมชุมชน · กิจกรรมประจำสัปดาห์ · กิจกรรมพิเศษ |
| 59 | user | [รายละเอียดกิจกรรม](/preview/v49/59) | `stories/activity-detail` | detail | กิจกรรมตัวอย่าง · วันจัดกิจกรรม · กติกา · วิธีเข้าร่วม |
| 60 | user | [ปฏิทินกิจกรรม](/preview/v49/60) | `stories/calendar` | calendar | Renderer-specific |
| 61 | user | [ศูนย์ช่วยเหลือ](/preview/v49/61) | `help/overview` | help | Renderer-specific |
| 62 | user | [คำถามที่พบบ่อย](/preview/v49/62) | `help/faq` | faq | Renderer-specific |
| 63 | user | [คำร้องของฉัน](/preview/v49/63) | `customer/support` | table | เลขคำร้อง · หัวข้อ · อัปเดตล่าสุด · สถานะ |
| 64 | user | [สร้างคำร้อง](/preview/v49/64) | `customer/support-create` | form | หมวดคำร้อง · หัวข้อ · รายละเอียดปัญหา · ไฟล์แนบ |
| 65 | user | [รายละเอียดคำร้องและการสนทนา](/preview/v49/65) | `customer/support-detail` | chat | Renderer-specific |
| 66 | user | [เกี่ยวกับ SocialOne](/preview/v49/66) | `help/about` | article | เกี่ยวกับเรา · 5 ตลาดหลัก · แนวทางการให้บริการ |
| 67 | user | [ติดต่อเรา](/preview/v49/67) | `help/contact` | form | ชื่อ · อีเมล · หัวข้อ · ข้อความ |
| 68 | user | [ข้อกำหนดการใช้งาน](/preview/v49/68) | `help/terms` | article | การใช้งานบัญชี · ขอบเขตบริการ · ความรับผิดชอบ |
| 69 | user | [นโยบายความเป็นส่วนตัว](/preview/v49/69) | `help/privacy` | article | ข้อมูลที่เก็บรวบรวม · วัตถุประสงค์ · สิทธิของผู้ใช้ |
| 70 | user | [นโยบายคืนเงิน](/preview/v49/70) | `help/refunds` | article | เงื่อนไขการคืนเครดิต · วิธีส่งคำร้อง · ระยะเวลาดำเนินการ |
| 71 | user | [การเปิดเผยข้อมูล Affiliate](/preview/v49/71) | `help/affiliate` | article | ความสัมพันธ์กับพันธมิตร · การส่งต่อเว็บไซต์ · ข้อควรทราบ |
| 72 | admin | [Admin Dashboard](/preview/v49/72) | `admin/overview` | adminDashboard | Renderer-specific |
| 73 | admin | [จัดการคำสั่งซื้อ](/preview/v49/73) | `admin/orders` | admin | เลขคำสั่งซื้อ · ลูกค้า · ยอดรวม · สถานะ |
| 74 | admin | [จัดการรายละเอียดคำสั่งซื้อ](/preview/v49/74) | `admin/order-detail` | adminDetail | เลขคำสั่งซื้อ · ลูกค้า · สถานะ · หมายเหตุผู้ดูแล |
| 75 | admin | [จัดการลูกค้า](/preview/v49/75) | `admin/customers` | admin | ชื่อผู้ใช้ · อีเมล · ระดับสมาชิก · สถานะ |
| 76 | admin | [จัดการบทบาทและสิทธิ์](/preview/v49/76) | `admin/roles` | admin | บทบาท · สิทธิ์ · จำนวนผู้ใช้ · สถานะ |
| 77 | admin | [จัดการ Provider API](/preview/v49/77) | `admin/providers` | providers | Renderer-specific |
| 78 | admin | [ประวัติการ Sync](/preview/v49/78) | `admin/sync` | admin | รหัสงาน · Provider · จำนวนรายการ · ผลลัพธ์ |
| 79 | admin | [จัดการเกม](/preview/v49/79) | `admin/games` | admin | ชื่อเกม · Provider · แพ็กเกจ · สถานะ |
| 80 | admin | [จัดการแพ็กเกจเกม](/preview/v49/80) | `admin/packages` | admin | แพ็กเกจ · เกม · ราคาทุน · ราคาขาย · สถานะ |
| 81 | admin | [จัดการแค็ตตาล็อก Social](/preview/v49/81) | `admin/social-catalog` | admin | บริการ · แพลตฟอร์ม · หน่วย · สถานะ |
| 82 | admin | [ตรวจสอบและเผยแพร่บริการ](/preview/v49/82) | `admin/service-approval` | admin | ชื่อบริการ · Provider · ผลตรวจ · สถานะ |
| 83 | admin | [จัดการประกาศไอดีเกม](/preview/v49/83) | `admin/accounts` | admin | ประกาศ · เกม · ผู้ลงประกาศ · สถานะ |
| 84 | admin | [จัดการสินค้าอุปกรณ์เกมมิ่ง](/preview/v49/84) | `admin/gear` | admin | ชื่อสินค้า · หมวดหมู่ · พันธมิตร · สถานะ |
| 85 | admin | [จัดการสมาชิกดิจิทัล](/preview/v49/85) | `admin/memberships` | admin | แพ็กเกจ · แพลตฟอร์ม · ระยะเวลา · สถานะ |
| 86 | admin | [จัดการพันธมิตรและร้านค้า](/preview/v49/86) | `admin/partners` | admin | ร้านค้า · ประเภท · ช่องทาง · สถานะ |
| 87 | admin | [จัดการ Product Feed และลิงก์](/preview/v49/87) | `admin/feeds` | admin | ชื่อ Feed · แหล่งข้อมูล · ลิงก์ · สถานะ |
| 88 | admin | [ตั้งราคาขายและ Markup](/preview/v49/88) | `admin/pricing` | adminDetail | Provider · หมวดสินค้า · Markup (%) · ราคาขั้นต่ำ |
| 89 | admin | [ภาพรวมการเงินและ Wallet](/preview/v49/89) | `admin/finance` | finance | Renderer-specific |
| 90 | admin | [จัดการบัญชี Ledger](/preview/v49/90) | `admin/ledger` | admin | รหัสรายการ · บัญชี · Debits · Credits · สถานะ |
| 91 | admin | [จัดการคืนเครดิต](/preview/v49/91) | `admin/refunds` | admin | เลขคืนเครดิต · ลูกค้า · จำนวนเครดิต · สถานะ |
| 92 | admin | [จัดการกิจกรรมและคูปอง](/preview/v49/92) | `admin/activities` | admin | ชื่อกิจกรรม · ตลาด · คูปอง · วันหมดอายุ · สถานะ |
| 93 | admin | [จัดการสมาชิก VIP และคะแนนสะสม](/preview/v49/93) | `admin/vip` | admin | ระดับสมาชิก · คะแนนขั้นต่ำ · สิทธิพิเศษ · สถานะ |
| 94 | admin | [จัดการเนื้อหา CMS](/preview/v49/94) | `admin/cms` | admin | หัวข้อเนื้อหา · ประเภท · วันเผยแพร่ · สถานะ |
| 95 | admin | [คลังภาพและสื่อ](/preview/v49/95) | `admin/media` | catalog | ภาพแบนเนอร์ · ภาพเกม · ภาพโปรโมชั่น · ภาพข่าว |
| 96 | admin | [จัดการภาษาและ SEO](/preview/v49/96) | `admin/seo` | adminDetail | ภาษาเริ่มต้น · Meta title · Meta description · URL slug |
| 97 | admin | [จัดการการแจ้งเตือน](/preview/v49/97) | `admin/notifications` | admin | หัวข้อ · ช่องทาง · กลุ่มผู้รับ · สถานะ |
| 98 | admin | [จัดการคำร้องลูกค้า](/preview/v49/98) | `admin/support` | admin | เลขคำร้อง · หัวข้อ · ผู้รับผิดชอบ · สถานะ |
| 99 | admin | [รายงานและ Business Analytics](/preview/v49/99) | `admin/analytics` | finance | Renderer-specific |
| 100 | admin | [ประวัติ Audit Log](/preview/v49/100) | `admin/audit` | admin | เวลา · ผู้ใช้งาน · การกระทำ · รายละเอียด |
| 101 | admin | [สถานะระบบ](/preview/v49/101) | `admin/health` | health | Renderer-specific |
| 102 | admin | [การตั้งค่าระบบ](/preview/v49/102) | `admin/settings` | adminDetail | ชื่อระบบ · ภาษา · ธีม · โหมดการชำระเงิน |
| 103 | user | [ไม่มีข้อมูล](/preview/v49/103) | `system/empty` | status | ยังไม่มีข้อมูล · รายการจะปรากฏที่นี่เมื่อมีข้อมูล |
| 104 | user | [เกิดข้อผิดพลาด](/preview/v49/104) | `system/error` | status | เกิดข้อผิดพลาด · โปรดลองอีกครั้งภายหลัง |
| 105 | user | [ไม่มีอินเทอร์เน็ต](/preview/v49/105) | `system/offline` | status | ไม่มีการเชื่อมต่อ · ตรวจสอบอินเทอร์เน็ตของคุณ |
| 106 | user | [ไม่มีสิทธิ์เข้าถึง](/preview/v49/106) | `system/denied` | status | ไม่มีสิทธิ์เข้าถึง · กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์ |
| 107 | user | [เติมเงินมือถือ](/preview/v49/107) | `mobile/catalog` | utility | Renderer-specific |
| 108 | user | [บัตรเติมเงิน](/preview/v49/108) | `prepaid/catalog` | utility | Renderer-specific |
| 109 | admin | [จัดการเติมเงินมือถือ](/preview/v49/109) | `admin/mobile` | admin | Renderer-specific |
| 110 | admin | [จัดการบัตรเติมเงิน](/preview/v49/110) | `admin/prepaid` | admin | Renderer-specific |

## Inline administration contexts

The twelve inline administration variants remain contexts inside the existing catalog/workflow views rather than additional canonical IDs. They reuse the same mock catalog state and do not increase the canonical count beyond 110.

## Maintenance

Run `pnpm --dir frontend v49:matrix` after changing either the handoff inventory or `src/v49/screen-registry.ts`. Generation fails unless both sources still contain exactly 110 entries.
