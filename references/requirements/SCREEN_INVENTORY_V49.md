# 03 — Screen inventory (110 canonical screens)

Generated directly from Version 49 screens.js. Route is the mockup hash route (/#ID); fields and next represent the original declarative definitions, not the whole interactive view. Use actual renderer and workflow documents as well. Admin covers #72–102 and #109–110; the inline catalog management views are additional admin contexts, not new screen IDs.

## หน้าร้านหลัก / Storefront (#1–5)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [1](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#1) | หน้าแรก | Homepage | home | See renderer |
| [2](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#2) | ผลการค้นหา | Global Search | search | See renderer |
| [3](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#3) | กิจกรรม | Activities | catalog | เติมเกม · บริการโซเชียล · ตลาดไอดีเกม · อุปกรณ์เกมมิ่ง · สมาชิกดิจิทัล → #4 |
| [4](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#4) | รายละเอียดกิจกรรม | Activity Detail | detail | หัวข้อกิจกรรม · รายละเอียด · ระยะเวลา → #3 |
| [5](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#5) | รีวิวลูกค้า | Customer Reviews | reviews | See renderer |

## เติมเกม / Game Top-up (#6–12)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [6](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#6) | แค็ตตาล็อกเกมทั้งหมด | Game Catalog | games | See renderer |
| [7](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#7) | รายละเอียดเกมและเลือกแพ็กเกจ | Game Detail | game | See renderer |
| [8](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#8) | คู่มือค้นหา UID | UID Guide | article | เปิดเกมและเข้าสู่โปรไฟล์ · คัดลอก UID · ตรวจสอบ UID ก่อนยืนยัน → #7 |
| [9](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#9) | ตรวจสอบรายการเติมเกม | Top-up Review | review | ชื่อเกม · UID · แพ็กเกจ · ยอดชำระ (ทดสอบ) → #10 |
| [10](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#10) | สถานะกำลังดำเนินการ | Top-up Processing | status | กำลังตรวจสอบรายการ · รายการของคุณอยู่ในคิวประมวลผล → #51 |
| [11](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#11) | สถานะเติมเกมสำเร็จ | Top-up Success | status | เติมเกมสำเร็จ · ตัวอย่างสถานะการดำเนินการสำเร็จ → #50 |
| [12](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#12) | สถานะเติมเกมไม่สำเร็จ | Top-up Failed | status | ไม่สามารถดำเนินการรายการ · ตรวจสอบข้อมูลหรือติดต่อเจ้าหน้าที่ → #64 |

## บริการโซเชียล / Social Media (#13–17)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [13](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#13) | ศูนย์บริการโซเชียลมีเดีย | Social Hub | catalog | YouTube · TikTok · Facebook · Instagram · Discord → #14 |
| [14](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#14) | แค็ตตาล็อกบริการ | Social Catalog | services | See renderer |
| [15](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#15) | รายละเอียดบริการ | Service Detail | detail | บริการโปรโมตคอนเทนต์ · รายละเอียดบริการ · ระยะเวลาดำเนินการ · ข้อกำหนด → #16 |
| [16](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#16) | แบบฟอร์มคำขอบริการ | Service Request | form | แพลตฟอร์ม · บริการที่เลือก · URL คอนเทนต์ · รายละเอียดคำขอ → #17 |
| [17](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#17) | ประวัติรายการบริการโซเชียล | Service History | table | เลขรายการ · แพลตฟอร์ม · บริการ · สถานะ → #51 |

## ตลาดไอดีเกม / Classifieds (#18–21)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [18](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#18) | ตลาดประกาศไอดีเกม | Account Marketplace | catalog | RoV · Free Fire · PUBG Mobile · Genshin Impact · Honkai: Star Rail · Magic Chess → #19 |
| [19](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#19) | รายละเอียดประกาศ | Listing Detail | detail | ประกาศไอดีเกมตัวอย่าง · รายละเอียดบัญชี · ราคาเสนอขาย · ข้อควรทราบ → #20 |
| [20](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#20) | ติดต่อผู้ลงประกาศ | Contact Seller | form | ชื่อผู้ลงประกาศ · ช่องทางติดต่อ · ข้อความถึงผู้ลงประกาศ → #21 |
| [21](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#21) | รายงานประกาศ | Report Listing | form | เหตุผลในการรายงาน · รายละเอียดเพิ่มเติม · หลักฐานอ้างอิง → #18 |

## อุปกรณ์เกมมิ่ง / Gaming Gear (#22–25)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [22](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#22) | แค็ตตาล็อกอุปกรณ์เกมมิ่ง | Gear Catalog | catalog | คีย์บอร์ด Mechanical · เมาส์ไร้สาย · หูฟัง Gaming · จอ Gaming · Game Controller · Mouse Pad → #23 |
| [23](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#23) | รายละเอียดสินค้า | Product Detail | detail | คีย์บอร์ด Mechanical · ข้อมูลสเปก · รายละเอียดสินค้า · ข้อเสนอจากพันธมิตร → #25 |
| [24](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#24) | เปรียบเทียบสินค้า | Product Comparison | compare | ราคา · ประเภท · การเชื่อมต่อ · การรับประกัน → #25 |
| [25](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#25) | เปรียบเทียบข้อเสนอจากร้านค้า | Store Offers | table | ร้านค้า · สินค้า · ราคา · ข้อเสนอ → #23 |

## สมาชิกดิจิทัล / Digital Membership (#26–28)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [26](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#26) | เลือกแพลตฟอร์มและแพ็กเกจ | Membership Catalog | catalog | Streaming · AI · Productivity · Creative Tools · Music · Cloud Storage → #27 |
| [27](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#27) | รายละเอียดแพ็กเกจสมาชิก | Membership Detail | detail | แพ็กเกจสมาชิกตัวอย่าง · คุณสมบัติ · ระยะเวลา · ราคาและเงื่อนไข → #28 |
| [28](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#28) | เปรียบเทียบแพ็กเกจ | Plan Comparison | compare | ราคาเดือน · จำนวนผู้ใช้ · ฟีเจอร์ · การต่ออายุ → #27 |

## เข้าสู่ระบบ / Authentication (#29–35)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [29](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#29) | เข้าสู่ระบบ | Login | auth | อีเมล · รหัสผ่าน → #36 |
| [30](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#30) | สมัครสมาชิก | Register | auth | ชื่อผู้ใช้ · อีเมล · รหัสผ่าน · ยืนยันรหัสผ่าน → #33 |
| [31](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#31) | กู้คืนรหัสผ่าน | Forgot Password | auth | อีเมล → #32 |
| [32](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#32) | ตั้งรหัสผ่านใหม่ | Reset Password | auth | รหัสผ่านใหม่ · ยืนยันรหัสผ่าน → #29 |
| [33](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#33) | ยืนยันบัญชี | Account Verification | auth | อีเมล · รหัสยืนยัน → #29 |
| [34](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#34) | ยืนยันตัวตนสองขั้นตอน | Two-Factor Authentication | auth | รหัส 6 หลัก → #36 |
| [35](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#35) | เซสชันหมดอายุ | Session Expired | status | เซสชันหมดอายุ · กรุณาเข้าสู่ระบบใหม่ → #29 |

## บัญชีลูกค้า / Customer Portal (#36–44)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [36](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#36) | ภาพรวมบัญชีลูกค้า | Customer Dashboard | dashboard | See renderer |
| [37](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#37) | บัญชีของฉัน | My Account | account | See renderer |
| [38](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#38) | รายการโปรด | Favorites | favorites | See renderer |
| [39](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#39) | รายการที่ดูล่าสุด | Recently Viewed | games | See renderer |
| [40](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#40) | การแจ้งเตือน | Notifications | notifications | See renderer |
| [41](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#41) | คะแนนสะสมและสิทธิพิเศษ | Loyalty & Rewards | loyalty | See renderer |
| [42](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#42) | คูปองของฉัน | My Coupons | catalog | WELCOME · GAME DAY · MEMBER → #4 |
| [43](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#43) | แนะนำเพื่อน | Referral | referral | See renderer |
| [44](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#44) | เช็กอินรายวัน | Daily Check-in | checkin | See renderer |

## การเงินและคำสั่งซื้อ / Wallet & Commerce (#45–53)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [45](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#45) | กระเป๋าเงิน | Wallet | wallet | See renderer |
| [46](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#46) | เติมเครดิต | Deposit | form | จำนวนเครดิต · วิธีชำระเงิน (ทดสอบ) · หมายเหตุ → #47 |
| [47](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#47) | ชำระเงิน | Payment | payment | See renderer |
| [48](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#48) | ตะกร้าสินค้า | Shopping Cart | cart | See renderer |
| [49](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#49) | ตรวจสอบคำสั่งซื้อ | Checkout | checkout | See renderer |
| [50](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#50) | ประวัติคำสั่งซื้อ | Order History | table | เลขคำสั่งซื้อ · รายการ · ยอดรวม · สถานะ → #51 |
| [51](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#51) | รายละเอียดและติดตามคำสั่งซื้อ | Order Tracking | tracking | See renderer |
| [52](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#52) | ประวัติธุรกรรม | Transaction History | table | รหัสธุรกรรม · ประเภท · ยอดเครดิต · วันที่ · สถานะ → #45 |
| [53](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#53) | ประวัติการคืนเครดิต | Refund History | table | รหัสคืนเครดิต · คำสั่งซื้อ · จำนวนเครดิต · สถานะ → #51 |

## ข่าวสารและช่วยเหลือ / Content & Support (#54–71)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [54](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#54) | ข่าวสารเกม | Gaming News | catalog | ข่าวอัปเดตแพตช์ · แนะนำเกมใหม่ · กิจกรรมประจำเดือน → #55 |
| [55](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#55) | รายละเอียดข่าวและบทความ | Article Detail | article | ภาพรวมการอัปเดต · รายละเอียดข่าว · ข่าวที่เกี่ยวข้อง → #54 |
| [56](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#56) | สกินและไอเทมใหม่ | Skins & Items | catalog | สกินตัวอย่าง A · สกินตัวอย่าง B · ไอเทมกิจกรรม → #57 |
| [57](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#57) | รายละเอียดสกิน | Skin Detail | detail | สกินตัวอย่าง · รายละเอียดรูปลักษณ์ · ระยะเวลากิจกรรม → #56 |
| [58](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#58) | กิจกรรม | Events | catalog | กิจกรรมชุมชน · กิจกรรมประจำสัปดาห์ · กิจกรรมพิเศษ → #59 |
| [59](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#59) | รายละเอียดกิจกรรม | Event Detail | detail | กิจกรรมตัวอย่าง · วันจัดกิจกรรม · กติกา · วิธีเข้าร่วม → #60 |
| [60](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#60) | ปฏิทินกิจกรรม | Event Calendar | calendar | See renderer |
| [61](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#61) | ศูนย์ช่วยเหลือ | Help Center | help | See renderer |
| [62](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#62) | คำถามที่พบบ่อย | FAQ | faq | See renderer |
| [63](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#63) | คำร้องของฉัน | My Tickets | table | เลขคำร้อง · หัวข้อ · อัปเดตล่าสุด · สถานะ → #65 |
| [64](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#64) | สร้างคำร้อง | Create Ticket | form | หมวดคำร้อง · หัวข้อ · รายละเอียดปัญหา · ไฟล์แนบ → #65 |
| [65](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#65) | รายละเอียดคำร้องและการสนทนา | Ticket Conversation | chat | See renderer |
| [66](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#66) | เกี่ยวกับ SocialOne | About Us | article | เกี่ยวกับเรา · 5 ตลาดหลัก · แนวทางการให้บริการ → #67 |
| [67](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#67) | ติดต่อเรา | Contact Us | form | ชื่อ · อีเมล · หัวข้อ · ข้อความ → #61 |
| [68](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#68) | ข้อกำหนดการใช้งาน | Terms of Service | article | การใช้งานบัญชี · ขอบเขตบริการ · ความรับผิดชอบ → #61 |
| [69](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#69) | นโยบายความเป็นส่วนตัว | Privacy Policy | article | ข้อมูลที่เก็บรวบรวม · วัตถุประสงค์ · สิทธิของผู้ใช้ → #37 |
| [70](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#70) | นโยบายคืนเงิน | Refund Policy | article | เงื่อนไขการคืนเครดิต · วิธีส่งคำร้อง · ระยะเวลาดำเนินการ → #64 |
| [71](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#71) | การเปิดเผยข้อมูล Affiliate | Affiliate Disclosure | article | ความสัมพันธ์กับพันธมิตร · การส่งต่อเว็บไซต์ · ข้อควรทราบ → #22 |

## ระบบผู้ดูแล / Admin Center (#72–102)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [72](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#72) | Admin Dashboard | Admin Overview | adminDashboard | See renderer |
| [73](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#73) | จัดการคำสั่งซื้อ | Order Management | admin | เลขคำสั่งซื้อ · ลูกค้า · ยอดรวม · สถานะ → #74 |
| [74](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#74) | จัดการรายละเอียดคำสั่งซื้อ | Order Detail Management | adminDetail | เลขคำสั่งซื้อ · ลูกค้า · สถานะ · หมายเหตุผู้ดูแล |
| [75](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#75) | จัดการลูกค้า | Customer Management | admin | ชื่อผู้ใช้ · อีเมล · ระดับสมาชิก · สถานะ |
| [76](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#76) | จัดการบทบาทและสิทธิ์ | RBAC Management | admin | บทบาท · สิทธิ์ · จำนวนผู้ใช้ · สถานะ |
| [77](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#77) | จัดการ Provider API | Provider Management | providers | See renderer |
| [78](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#78) | ประวัติการ Sync | Sync History | admin | รหัสงาน · Provider · จำนวนรายการ · ผลลัพธ์ |
| [79](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#79) | จัดการเกม | Game Management | admin | ชื่อเกม · Provider · แพ็กเกจ · สถานะ |
| [80](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#80) | จัดการแพ็กเกจเกม | Package Management | admin | แพ็กเกจ · เกม · ราคาทุน · ราคาขาย · สถานะ |
| [81](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#81) | จัดการแค็ตตาล็อก Social | Social Catalog Management | admin | บริการ · แพลตฟอร์ม · หน่วย · สถานะ |
| [82](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#82) | ตรวจสอบและเผยแพร่บริการ | Service Approval | admin | ชื่อบริการ · Provider · ผลตรวจ · สถานะ |
| [83](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#83) | จัดการประกาศไอดีเกม | Classified Management | admin | ประกาศ · เกม · ผู้ลงประกาศ · สถานะ |
| [84](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#84) | จัดการสินค้าอุปกรณ์เกมมิ่ง | Gear Management | admin | ชื่อสินค้า · หมวดหมู่ · พันธมิตร · สถานะ |
| [85](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#85) | จัดการสมาชิกดิจิทัล | Membership Management | admin | แพ็กเกจ · แพลตฟอร์ม · ระยะเวลา · สถานะ |
| [86](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#86) | จัดการพันธมิตรและร้านค้า | Partner Management | admin | ร้านค้า · ประเภท · ช่องทาง · สถานะ |
| [87](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#87) | จัดการ Product Feed และลิงก์ | Product Feed Management | admin | ชื่อ Feed · แหล่งข้อมูล · ลิงก์ · สถานะ |
| [88](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#88) | ตั้งราคาขายและ Markup | Pricing Management | adminDetail | Provider · หมวดสินค้า · Markup (%) · ราคาขั้นต่ำ |
| [89](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#89) | ภาพรวมการเงินและ Wallet | Financial Dashboard | finance | See renderer |
| [90](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#90) | จัดการบัญชี Ledger | Ledger Management | admin | รหัสรายการ · บัญชี · Debits · Credits · สถานะ |
| [91](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#91) | จัดการคืนเครดิต | Refund Management | admin | เลขคืนเครดิต · ลูกค้า · จำนวนเครดิต · สถานะ |
| [92](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#92) | จัดการกิจกรรมและคูปอง | Activity & Coupon Management | admin | ชื่อกิจกรรม · ตลาด · คูปอง · วันหมดอายุ · สถานะ |
| [93](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#93) | จัดการสมาชิก VIP และคะแนนสะสม | VIP & Loyalty | admin | ระดับสมาชิก · คะแนนขั้นต่ำ · สิทธิพิเศษ · สถานะ |
| [94](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#94) | จัดการเนื้อหา CMS | CMS Management | admin | หัวข้อเนื้อหา · ประเภท · วันเผยแพร่ · สถานะ |
| [95](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#95) | คลังภาพและสื่อ | Media Library | catalog | ภาพแบนเนอร์ · ภาพเกม · ภาพโปรโมชั่น · ภาพข่าว → #94 |
| [96](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#96) | จัดการภาษาและ SEO | Language & SEO | adminDetail | ภาษาเริ่มต้น · Meta title · Meta description · URL slug |
| [97](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#97) | จัดการการแจ้งเตือน | Notification Management | admin | หัวข้อ · ช่องทาง · กลุ่มผู้รับ · สถานะ |
| [98](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#98) | จัดการคำร้องลูกค้า | Support Management | admin | เลขคำร้อง · หัวข้อ · ผู้รับผิดชอบ · สถานะ → #65 |
| [99](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#99) | รายงานและ Business Analytics | Reports & Analytics | finance | See renderer |
| [100](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#100) | ประวัติ Audit Log | Audit Logs | admin | เวลา · ผู้ใช้งาน · การกระทำ · รายละเอียด |
| [101](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#101) | สถานะระบบ | System Health | health | See renderer |
| [102](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#102) | การตั้งค่าระบบ | System Settings | adminDetail | ชื่อระบบ · ภาษา · ธีม · โหมดการชำระเงิน |

## สถานะระบบ / System States (#103–106)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [103](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#103) | ไม่มีข้อมูล | Empty State | status | ยังไม่มีข้อมูล · รายการจะปรากฏที่นี่เมื่อมีข้อมูล → #1 |
| [104](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#104) | เกิดข้อผิดพลาด | Error State | status | เกิดข้อผิดพลาด · โปรดลองอีกครั้งภายหลัง → #1 |
| [105](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#105) | ไม่มีอินเทอร์เน็ต | Offline | status | ไม่มีการเชื่อมต่อ · ตรวจสอบอินเทอร์เน็ตของคุณ → #1 |
| [106](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#106) | ไม่มีสิทธิ์เข้าถึง | Access Denied | status | ไม่มีสิทธิ์เข้าถึง · กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์ → #29 |

## เติมเงินมือถือ / Mobile Recharge (#107–107)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [107](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#107) | เติมเงินมือถือ | Mobile Recharge | utility | See renderer |

## บัตรเติมเงิน / Prepaid Cards (#108–108)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [108](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#108) | บัตรเติมเงิน | Prepaid Cards | utility | See renderer |

## จัดการบริการเติมเงิน / Recharge Administration (#109–110)

| ID / route | ชื่อหน้า | English | Type | Fields / original next |
|---|---|---|---|---|
| [109](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#109) | จัดการเติมเงินมือถือ | Mobile Recharge Management | admin | See renderer |
| [110](https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#110) | จัดการบัตรเติมเงิน | Prepaid Card Management | admin | See renderer |
