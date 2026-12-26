# Task Register

**27/33 งานในขอบเขต DONE (81.8%)** นับงาน BLOCKED และ NOT_VERIFIED ในตัวหาร และแยก Redesign ที่ OUT_OF_SCOPE ออก

| ID | Requirement | Dependency | Status | Evidence | Blocker | Next Action |
|---|---|---|---|---|---|---|
| ENV-01 | กู้ช่องทาง PowerShell และค้นหา Python | — | DONE | PowerShell ผ่าน System approval, Python 3.12.10 | — | เสร็จ |
| ENV-02 | เปิด server และ health ผ่าน loopback:8000 | ENV-01 | DONE | HTTP 200 และ listener 127.0.0.1:8000 | — | เสร็จ |
| REF-01 | สำรวจเว็บสาธารณะและบันทึก inventory | ENV-01 | DONE | REFERENCE_PAGE_INVENTORY.md: 5 หน้า | — | เสร็จ |
| REF-02 | สำรวจเมนูและหน้าหลัง Login ทั้งหมด | REF-01 | BLOCKED | REFERENCE_PAGE_INVENTORY.md มีรายการภาพ 11 กลุ่ม | เครื่องมือปัจจุบันเข้าถึง session ด้านข้างไม่ได้ | รับภาพที่ปิดข้อมูลส่วนตัวและตรวจ inventory |
| AUD-01 | ตรวจ source, stack, schema และ baseline | ENV-01 | DONE | 12 tests baseline ผ่าน, 5 ตารางเดิม, ต้นฉบับไม่มี .git | — | เสร็จ |
| AUD-02 | สำรอง source และ database | AUD-01 | DONE | backups/baseline, quick_check ok สองสำเนา | — | เสร็จ |
| CORE-01 | สร้างโปรเจกต์ Local และรักษา stack เดิม | AUD-02 | DONE | server.py, socialone.py, web/ | — | เสร็จ |
| UI-01 | Sidebar, top bar, 6 metrics, ตัวกรองและตัวอย่าง | CORE-01 | DONE | web/app.js, web/portal.js, web/style.css | — | เสร็จ |
| UI-02 | เปรียบเทียบ layout และทุกเมนูกับหน้า Login แล้ว | REF-02 | NOT_VERIFIED | UI_COMPARISON_REPORT.md | ยังไม่มีภาพหน้าหลัง Login | ใช้ STRICT_COMPARISON_MATRIX.md ตรวจ layout, navigation และ form รายหน้า |
| CUS-01 | บัญชี โปรไฟล์ รหัสผ่าน และแยกข้อมูล | CORE-01 | DONE | test_panel.py, test_socialone.py, web/portal.js | — | เสร็จ |
| CUS-02 | Catalog ค้นหา สั่งซื้อหลายลิงก์และติดตาม | DB-01 | DONE | test_batch_is_atomic_idempotent_and_isolated | — | เสร็จ |
| CUS-03 | ยกเลิก เติมซ้ำ คืนเครดิต และ timeline | FIN-01 | DONE | test_finance_and_refill_lifecycle, order details | — | เสร็จ |
| CUS-04 | สมาชิก คูปอง Check-in Referral FAQ และ Ticket | DB-01 | DONE | portal routes และ tests; Referral มีโค้ด Local | — | เสร็จ |
| ADM-01 | จัดการลูกค้า บริการ สถานะคำสั่งซื้อ และคำร้อง | DB-01 | DONE | Admin UI และ tests; ตรวจสิทธิ์ตามบทบาทจาก Backend | — | เสร็จ |
| ADM-02 | กำหนด permission, provider mapping, markup และตั้งค่าระบบ | ADM-01 | DONE | Backend 25 tests; Browser Owner และ staff; ก่อนหน้านี้มี markup, draft mapping และ backup | — | เสร็จ |
| DB-01 | Migration, ตารางธุรกรรมและข้อจำกัด | AUD-02 | DONE | SQLite quick_check และ foreign_key_check ผ่านบนสำเนา | — | เสร็จ |
| DB-02 | แบบจำลองข้อมูลเสริมครบทุก entity ใน V3 | DB-01 | DONE | SQLite schema 4, FK ของบทบาท, registry และ views ที่อ่านจากข้อมูลเดิม; migration tests | — | เสร็จ |
| API-01 | Mock orders และ read-only adapter กับ opt-in, TLS และ Draft | DB-01 | DONE | Backend mock tests ผ่าน; endpoint คงที่ | — | เสร็จ |
| API-02 | ชุดจำลอง status แบบแยก adapter และ fault scenarios | API-01 | DONE | Local mock state/retry; timeout/error fixtures; duplicate and draft update tests | — | เสร็จ |
| API-03 | ทดสอบกับ 24Social จริงเฉพาะ services/balance | API-01 | NOT_VERIFIED | fixtures ตรวจ schema, currency, precision, timeout, TLS และ Draft | ยังไม่มีคีย์และ opt-in จากบอส | ตั้ง environment เฉพาะเมื่อจะทดสอบจริง |
| FIN-01 | Demo Wallet, เติมเครดิต, ledger และป้องกันคืนซ้ำ | DB-01 | DONE | test_finance_and_refill_lifecycle และ concurrency regression | — | เสร็จ |
| SEC-01 | ตรวจมาตรการความปลอดภัยและ regression บน Local | CORE-01 | DONE | Session, CSRF, RBAC, input, isolation และ transaction checks | — | เสร็จในขอบเขตทดสอบ |
| SEC-02 | ปิดช่องว่าง security/assurance ทั้งหมด | SEC-01 | PARTIAL | ตรวจ RBAC, revocation, owner-only backup/roles และโหมดปิด Demo | ยังไม่มี broader assurance และผลตรวจรับจากบอส | ตรวจขอบเขตสิทธิ์/บัญชีจริงในรอบ Local UAT |
| TST-01 | Backend และ migration automated tests | CORE-01 | DONE | data/backend-tests.log | — | เสร็จ |
| TST-02 | Browser smoke และ responsive 7 viewport | UI-01 | DONE | data/browser-tests-final.log: 7 viewports และ customer/admin journeys | — | เสร็จ |
| TST-03 | Browser coverage ทุกหน้าทุกสถานะ และ visual comparison | UI-02 | PARTIAL | รองรับ Chrome Local 20 เมนู × 7 viewport และ Strict Order flow พร้อมภาพ; รอตรวจเทียบหลัง Login | ยังเทียบกับเว็บ Reference หลัง Login ไม่ได้และทุก UI state ยังไม่ยืนยัน | ตรวจภาพอ้างอิงและเพิ่ม coverage ตามข้อแตกต่าง |
| DOC-01 | เอกสารงาน สเปก การเริ่มระบบ และผลทดสอบ | CORE-01 | DONE | เอกสาร Markdown และ Task Register | — | เสร็จพร้อมปรับตามผลทดสอบ |
| UAT-01 | ตรวจรับ SocialOne Local ตาม V3 | TST-03 | TODO | พร้อมให้ทดสอบที่ 127.0.0.1:8000 | ยังรอผลเทียบและการตรวจรับจากบอส | ยืนยันผลและบันทึกคำตัดสิน UAT |
| UAT-02 | Redesign | UAT-01 | OUT_OF_SCOPE | V3 §20 HOLD | รอบนี้อยู่ในขอบเขตเดิม | รอคำสั่งหลังตรวจรับ |
| UI-03 | โครง Dashboard ตามข้อความ Reference, Platform Grid, เมนูประวัติ/API และภาพ Local | UI-01 | DONE | 20 เมนู × 7 viewport; Strict Order Platform 10; Preview/Modal/Pagination | — | เทียบกับภาพ Reference ผ่าน UI-02 |
| API-04 | Sync แบบ manual, Draft review และยอด Provider แยกจาก Wallet | API-01 | DONE | Fixture ครอบคลุม snapshot ใหม่/เปลี่ยน/หาย, review และ balance | — | ตรวจจริงผ่าน API-03 |
| FIN-02 | ปรับ TEST WALLET จาก Admin, fixed markup และราคาขายขั้นต่ำ | FIN-01 | DONE | Backend idempotency, insufficient balance และ historical price | — | เสร็จในขอบเขต Local |
| SEC-03 | ล็อก Live Order, ป้องกันคำสั่งนอก TEST MODE และวงเงินจริง 0 | SEC-01 | DONE | Endpoint ปฏิเสธและ audit, tests ยืนยันไม่มี network write | — | คง DISABLED จนกว่าจะมีหลักฐานและอนุมัติตาม requirement |
| UI-04 | Styling Electric Blue และ Cyber accent ตามโจทย์ธีมใหม่ | UI-03 | DONE | THEME_STYLE.md; 20 เมนู × 7 ขนาด; ภาพก่อน–หลัง 6 คู่; คอนทราสต์ที่วัดผ่าน | — | เปรียบเทียบ Reference เมื่อได้ภาพและตรวจ Dark รายละเอียดในรอบถัดไป |

## เกณฑ์ตรวจรับของ 9 รายการที่รับต่อในรอบนี้

| ID | เกณฑ์ |
|---|---|
| REF-02 | มีหลักฐานชื่อเมนู หน้า และการกระทำที่มองเห็นได้หลัง Login จาก session ที่อนุญาตหรือภาพของบอส |
| UI-02 | มีการเทียบ layout, navigation, form, modal และ responsive กับหลักฐานจริง |
| ADM-02 | Owner สร้าง แก้ มอบหมาย ถอน และลบบทบาทตามเงื่อนไข เจ้าหน้าที่เข้าถึงเฉพาะข้อมูลและ endpoint ตามสิทธิ์ มี audit |
| DB-02 | entity V3 ตรวจสอบได้จาก schema จริง และ migration ซ้ำรักษา IDs ยอดเงิน รายการเก่า และ FK |
| API-02 | เส้นทางจำลองครอบคลุมสถานะเดี่ยว/หลายรายการ เติมซ้ำ ยกเลิก คืนเงิน และ fault/retry ไม่เกิดหักซ้ำ |
| API-03 | ใช้คีย์และ opt-in ที่บอสอนุญาตเพื่อยืนยัน services/balance และ Draft จริง |
| SEC-02 | ทบทวนผลทดสอบทั้งเชิงลบและการใช้จริงใน Local UAT พร้อมบันทึกขอบเขตบัญชีที่ใช้ตรวจ |
| TST-03 | E2E Local และ responsive ผ่านพร้อม coverage สถานะที่กำหนด และมี visual comparison กับหลักฐานอ้างอิง |
| UAT-01 | บอสตรวจและบันทึกผลรับงานตาม V3 |
