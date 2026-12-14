# Feature Parity Matrix

ขอบเขตปัจจุบันของ [MKT-05](TASK_REGISTER.md) คือประกาศไอดีเกม ค้นหาและกรองตามเกม เปิดรายละเอียด และติดต่อภายนอกเมื่อผู้ลงประกาศยินยอมและผ่านการตรวจ. เกณฑ์สต็อก การชำระ และการส่งรหัสของร้านเดิมเป็นประวัติ. MKT-06 ยังเก็บผลตรวจ Test Wallet local core และช่องทางเดิมที่ใช้กับประวัติรายการ. [ผลตรวจรอบปัจจุบัน](reports/private/socialone-resume-1213/REPORT.md)

| บริเวณ V4 | การนำงานเดิมมาใช้ | สถานะที่ตรวจได้ |
|---|---|---|
| บัญชี ราคา บริการ ลูกค้า/แอดมิน เครดิต | FastAPI และ PostgreSQL ใช้กฎธุรกิจเดิม | Legacy UI บน V4 ตรวจ 16 เมนู × 7 ขนาดผ่านเส้นทางหลัก |
| ภาพรวม แค็ตตาล็อก เติมเกม ประวัติเกม กระเป๋า | หน้า Vue แบบ Electric Blue และ Cyber Accent | 5 หน้าเดิม × 7 ขนาด; Vue game Mock Checkout เดิม |
| Catalog บริการดิจิทัลและ checkout เดี่ยว | หน้า Vue ขอ server quote, ยืนยัน URL/จำนวน/ยอด, Test Wallet และ idempotency reference | Chrome E2E บน PostgreSQL ผ่าน; MOCK only |
| ประวัติบริการและ Admin summary | เพิ่ม Vue `/orders` และ `/admin` | Chrome E2E ผ่าน; Admin API คุมสิทธิ์ฝั่ง server |
| bulk order, refunds/refills, support และ Admin จัดการเต็ม | ยังให้บริการผ่าน compatibility UI | Vue parity PARTIAL |
| เว็บอ้างอิงหลัง Login | ไม่พบ session ที่เครื่องมือเข้าถึงได้ | NOT_VERIFIED |

หลักฐานแยกตามรุ่นใน [V4 Execution Report](V4_EXECUTION_REPORT.md)

| กลุ่ม | สิ่งที่ตรวจจาก 24Social | SocialOne |
|---|---|---|
| Login / สมัคร | ฟอร์มสาธารณะและลิงก์สมัครเข้าถึงได้ | เข้าด้วยอีเมลและใช้บัญชี Local |
| กู้รหัสผ่าน | พบฟอร์มอีเมล | มีเปลี่ยนรหัสผ่านจากบัญชี Local ยังไม่มีกู้ผ่านอีเมล |
| Catalog | Platform, category และช่วงปริมาณ | Platform, category, ค้นหา ID/ชื่อ และตารางราคา |
| Help | พบการกล่าวถึงตั๋วช่วยเหลือ | Ticket Local และตอบจาก Admin |
| Order, bulk, wallet, กิจกรรม, บัญชี | NOT_VERIFIED หลัง Login | ฟอร์มและการทำงานแบบจำลองตาม V3 |
| API Documentation และเครื่องมือเสริม | NOT_VERIFIED | เอกสาร Local และ Read-Only adapter ฝั่ง Admin |
| Admin | OUT_OF_SCOPE สำหรับ 24Social | Admin ที่พัฒนาสำหรับ SocialOne |


## ผลรอบต่อเนื่อง

Admin RBAC, ledger, Local E2E และ Provider fixtures ตรวจได้ตาม [Functional Parity](FUNCTIONAL_PARITY_REPORT.md). ผลเทียบ 24Social หลัง Login ยัง NOT_VERIFIED

## ขอบเขตที่เพิ่มในรอบ Reference UI

Platform Grid, Top Bar/TEST WALLET, เทียบโครง Dashboard ตามข้อความ V3, ประวัติเติมเงิน/คืนเครดิต/ขอเติมยอด และหน้า API Documentation ทดสอบใน SocialOne แล้ว. หน้า 24Social หลัง Login และช่องทางภายนอกของแบรนด์ SocialOne ยังต้องยืนยันข้อมูล
