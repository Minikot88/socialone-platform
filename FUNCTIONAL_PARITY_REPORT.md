# Functional Parity — V3 Continuation

สถานะด้านล่างหมายถึงความครอบคลุมตาม V3 ของ SocialOne บน Local ส่วนความเทียบเท่ากับเว็บจริงต้องใช้หลักฐานอ้างอิงจากหน้าที่เกี่ยวข้อง

| หน้าและขั้นตอน | SocialOne | หลักฐานและขอบเขต |
|---|---|---|
| Login, Register, Logout, Profile, Password | IMPLEMENTED | E2E สมัคร เปลี่ยนชื่อ เปลี่ยนรหัสผ่าน และยืนยันการเพิกถอน session |
| กู้รหัสผ่านผ่านอีเมล | MISSING | พบฟอร์มในเว็บ public การส่งอีเมลกู้รหัสผ่านไม่อยู่ในชุด Local V3 ที่ระบุให้ทดสอบ |
| Customer Dashboard, Catalog, Search, Platform/Category | IMPLEMENTED | Browser smoke และ E2E รวม empty search และคำสั่งซื้อที่เครดิตไม่พอ |
| สั่งจำลองเดี่ยว/หลายลิงก์, Wallet, Ledger, Cancel, Refill, Refund | IMPLEMENTED | Browser smoke รวม bulk/cancel. E2E ตรวจ refill/refund และ reconcile ledger |
| Membership, Coupon, Referral, Check-in, Notifications | IMPLEMENTED | E2E ตรวจส่วนลดและเช็กอิน. Backend ตรวจ Referral. การเทียบเมนูอ้างอิงหลัง Login ยังไม่ยืนยัน |
| FAQ, Ticket และ Support | IMPLEMENTED | Browser ทั้งฝั่งส่งและตอบคำร้อง |
| Admin Dashboard, Accounts, Catalog, Pricing, Finance, System | IMPLEMENTED | Browser และ backend ตาม Test Report ขอบเขตระบบเป็น Local |
| Admin RBAC | IMPLEMENTED | สร้าง/แก้/ลบตามเงื่อนไข มอบหมาย เพิกถอน ซ่อนเมนู ตรวจข้ามบัญชี และ audit |
| Provider Configuration, Validation และ Draft import | IMPLEMENTED | Browser ทดสอบสวิตช์ Backend fixtures ตรวจ TLS/format/currency/precision/duplicates/update/timeout |
| Live API 24Social | NOT_VERIFIED | ต้องการ opt-in และคีย์ที่ตั้งจากเครื่อง |
| เทียบ UI/สถานะ/ฟังก์ชันทุกหน้าหลัง Login | NOT_VERIFIED | ดูรายการภาพที่ต้องใช้ใน [REFERENCE_PAGE_INVENTORY.md](REFERENCE_PAGE_INVENTORY.md) |
| เครื่องมือเสริม 24Social | PARTIAL | SocialOne มีการค้นและจัดการงานจำลองตาม V3 ยังไม่มีหลักฐานหน้าเครื่องมือเสริมต้นแบบ |
| การชำระเงินจริง การส่งจริง Production และ Redesign | OUT_OF_SCOPE | V3 ระบุให้ใช้การจำลองและ Redesign HOLD |

สถานะ Responsive มีหลักฐาน 16 หน้าเมนูหลักใน 7 viewport. การทดสอบทุกปุ่มและทุก UI state ยังครอบคลุมตามรายการทดสอบใน Browser Report
