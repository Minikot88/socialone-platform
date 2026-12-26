# Task Register

**19/28 งานในขอบเขต DONE (67.9%)** นับงาน BLOCKED และ NOT_VERIFIED ในตัวหาร และแยก Redesign ที่ OUT_OF_SCOPE ออก

| ID | Requirement | Dependency | Status | Evidence | Blocker | Next Action |
|---|---|---|---|---|---|---|
| ENV-01 | กู้ช่องทาง PowerShell และค้นหา Python | — | DONE | PowerShell ผ่าน System approval, Python 3.12.10 | — | เสร็จ |
| ENV-02 | เปิด server และ health ผ่าน loopback:8000 | ENV-01 | DONE | HTTP 200 และ listener 127.0.0.1:8000 | — | เสร็จ |
| REF-01 | สำรวจเว็บสาธารณะและบันทึก inventory | ENV-01 | DONE | REFERENCE_PAGE_INVENTORY.md: 5 หน้า | — | เสร็จ |
| REF-02 | สำรวจเมนูและหน้าหลัง Login ทั้งหมด | REF-01 | BLOCKED | Browser ด้านข้างไม่มีเครื่องมือในแชตนี้ | ไม่มีตัวควบคุม session ที่บอสเปิด | ตรวจด้วย Browser ที่รองรับ session เดิม |
| AUD-01 | ตรวจ source, stack, schema และ baseline | ENV-01 | DONE | 12 tests baseline ผ่าน, 5 ตารางเดิม, ต้นฉบับไม่มี .git | — | เสร็จ |
| AUD-02 | สำรอง source และ database | AUD-01 | DONE | backups/baseline, quick_check ok สองสำเนา | — | เสร็จ |
| CORE-01 | สร้างโปรเจกต์ Local และรักษา stack เดิม | AUD-02 | DONE | server.py, socialone.py, web/ | — | เสร็จ |
| UI-01 | Sidebar, top bar, 6 metrics, ตัวกรองและตัวอย่าง | CORE-01 | DONE | web/app.js, web/portal.js, web/style.css | — | เสร็จ |
| UI-02 | เปรียบเทียบ layout และทุกเมนูกับหน้า Login แล้ว | REF-02 | NOT_VERIFIED | UI_COMPARISON_REPORT.md | ไม่เห็นหน้าหลัง Login | ตรวจรายหน้ากับบัญชีเดิม |
| CUS-01 | บัญชี โปรไฟล์ รหัสผ่าน และแยกข้อมูล | CORE-01 | DONE | test_panel.py, test_socialone.py, web/portal.js | — | เสร็จ |
| CUS-02 | Catalog ค้นหา สั่งซื้อหลายลิงก์และติดตาม | DB-01 | DONE | test_batch_is_atomic_idempotent_and_isolated | — | เสร็จ |
| CUS-03 | ยกเลิก เติมซ้ำ คืนเครดิต และ timeline | FIN-01 | DONE | test_finance_and_refill_lifecycle, order details | — | เสร็จ |
| CUS-04 | สมาชิก คูปอง Check-in Referral FAQ และ Ticket | DB-01 | DONE | portal routes และ tests; Referral มีโค้ด Local | — | เสร็จ |
| ADM-01 | จัดการลูกค้า บริการ สถานะคำสั่งซื้อ และคำร้อง | DB-01 | DONE | Admin UI และ tests; ใช้บทบาทคงที่ | — | เสร็จ |
| ADM-02 | กำหนด permission, provider mapping, markup และตั้งค่าระบบ | ADM-01 | PARTIAL | Fixed price, Markup, Draft mapping, คูปอง, audit, backup จากหน้า Admin/CLI, สวิตช์ Provider และ provider log | บทบาทยังเป็นแบบคงที่ และยังขาด system settings บางส่วน | เพิ่มการจัดการสิทธิ์และตั้งค่าระบบตาม V3 |
| DB-01 | Migration, ตารางธุรกรรมและข้อจำกัด | AUD-02 | DONE | SQLite quick_check และ foreign_key_check ผ่านบนสำเนา | — | เสร็จ |
| DB-02 | แบบจำลองข้อมูลเสริมครบทุก entity ใน V3 | DB-01 | PARTIAL | DATABASE_SCHEMA.md | บาง entity ยังใช้คอลัมน์เดิมหรือยังขาดตาราง เช่น roles, settings และ order items | เก็บความเข้ากันได้กับ schema เดิม |
| API-01 | Mock orders และ read-only adapter กับ opt-in, TLS และ Draft | DB-01 | DONE | Backend mock tests ผ่าน; endpoint คงที่ | — | เสร็จ |
| API-02 | ชุดจำลอง status แบบแยก adapter และ fault scenarios ครบ | API-01 | PARTIAL | status หลายรายการและ refill ผ่านเส้นทาง Local; provider timeout tested | ยังขาด Mock Provider contract ครบทุก action และ fault scenarios | เพิ่ม contract tests และ simulator |
| API-03 | ทดสอบกับ 24Social จริงเฉพาะ services/balance | API-01 | NOT_VERIFIED | ทดสอบ response จำลองแล้ว | ยังไม่มีคีย์ที่ผู้ใช้กำหนดใน environment ของเซิร์ฟเวอร์ | เปิด opt-in และทดสอบเมื่อมีคีย์จากบอส |
| FIN-01 | Demo Wallet, เติมเครดิต, ledger และป้องกันคืนซ้ำ | DB-01 | DONE | test_finance_and_refill_lifecycle และ concurrency regression | — | เสร็จ |
| SEC-01 | ตรวจมาตรการความปลอดภัยและ regression บน Local | CORE-01 | DONE | Session, CSRF, RBAC, input, isolation และ transaction checks | — | เสร็จในขอบเขตทดสอบ |
| SEC-02 | ปิดช่องว่าง security/assurance ทั้งหมด | SEC-01 | PARTIAL | SECURITY.md | ยังมีบัญชี demo และทดสอบความปลอดภัยไม่ครบทุกกรณี | ขยาย negative cases และตรวจรับ Local |
| TST-01 | Backend และ migration automated tests | CORE-01 | DONE | data/backend-tests.log | — | เสร็จ |
| TST-02 | Browser smoke และ responsive 7 viewport | UI-01 | DONE | data/browser-tests-final.log: 7 viewports และ customer/admin journeys | — | เสร็จ |
| TST-03 | Browser coverage ทุกหน้าทุกสถานะ และ visual comparison | UI-02 | PARTIAL | BROWSER_TEST_REPORT.md | หน้าอ้างอิงหลัง Login ไม่พร้อมและ smoke ไม่ครอบคลุม V3 ทั้งหมด | ขยาย E2E และตรวจเทียบทุกหน้า |
| DOC-01 | เอกสารงาน สเปก การเริ่มระบบ และผลทดสอบ | CORE-01 | DONE | เอกสาร Markdown และ Task Register | — | เสร็จพร้อมปรับตามผลทดสอบ |
| UAT-01 | ตรวจรับ SocialOne Local ตาม V3 | TST-03 | TODO | PROJECT_STATUS.md | ยังมี gaps และต้องให้บอสตรวจรับ | ตรวจรายการค้างแล้วนัดตรวจรับ |
| UAT-02 | Redesign | UAT-01 | OUT_OF_SCOPE | V3 §20 HOLD | รอบนี้อยู่ในขอบเขตเดิม | รอคำสั่งหลังตรวจรับ |
