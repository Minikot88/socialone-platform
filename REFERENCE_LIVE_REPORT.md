# SocialOne Reference Parity and Live API — Execution Report

## สถานะก่อนและหลัง

| รายการ | ก่อน | รอบนี้ |
|---|---|---|
| Task Register | 22/28 DONE (78.6%) | 26/32 DONE (81.3%) |
| Backend | 25/25 | 28/28 |
| Chrome | E2E และ 16 เมนูหลัก | E2E, Smoke และ 20 เมนูหลัก × 7 viewport |
| SQLite | Schema 4 | Schema 5, quick_check OK และ foreign_key_check ว่าง |
| Local Acceptance | HOLD | HOLD |
| Production Readiness | NOT READY | NOT READY |
| Redesign | HOLD | HOLD |

เพิ่ม Task ID สี่รายการสำหรับขอบเขตใหม่ คือ UI-03, API-04, FIN-02 และ SEC-03. ทั้งสี่ผ่านเกณฑ์ Local ที่ระบุใน [Task Register](TASK_REGISTER.md). API-03 สำหรับการยืนยันกับผู้ให้บริการจริงยัง NOT_VERIFIED

## Reference UI และเมนู

SocialOne มี 20 เมนูหลัก แบ่งเป็นลูกค้า 12 และแอดมิน 8. เพิ่มประวัติเติมเงิน คืนเครดิต ขอเติมยอด และ API Documentation. Dashboard มี Sidebar, Top Bar สีขาว, ป้าย TEST WALLET, การ์ดขาว 3 × 2 บน Desktop, ประกาศ, Platform Grid และฟอร์มพร้อม Preview. Chrome เปิดครบ 20 เมนู × 7 viewport และบันทึกภาพ 26 ไฟล์. แก้ Top Bar ที่ล้นบนจอ 768px จากรอบทดสอบแรก

เทียบสภาพหลัง Login ของ 24Social ยังเป็น NOT_VERIFIED. เครื่องมือ Browser ที่อนุญาตสำหรับแชตนี้เข้าถึงได้เพียงแหล่งสาธารณะ. URL แบบเลือกแพลตฟอร์มและหน้า /api เปิดผ่านเครื่องมือเว็บไม่ได้. ตรวจจาก [รายการบริการสาธารณะ](https://24social.in.th/services) ว่ามีการค้นหา หมวดหมู่ และคอลัมน์ราคา/ช่วงจำนวน แต่ไม่ใช้หน่วยราคาหน้านั้นเป็นสมมติฐานของ API. ยังยืนยัน Sandbox หรือ Test Endpoint อย่างเป็นทางการไม่ได้. [ภาพอ้างอิงที่ยังต้องใช้](REFERENCE_PAGE_INVENTORY.md) · [ภาพ SocialOne Dashboard](data/reference-ui-screenshots/customer-dashboard-1440x900.png)

## MOCK และ LIVE READ-ONLY

| หัวข้อ | MOCK / fixture | LIVE READ-ONLY |
|---|---|---|
| การเชื่อมต่อ | Services, Balance, TLS, timeout และ redaction ผ่านชุดทดสอบ | NOT_VERIFIED คำสั่งตรวจพบว่าไม่มีคีย์และ opt-in |
| Catalog | Sync ตรวจรายการใหม่ เปลี่ยน หาย และซ้ำ ผ่าน. Snapshot ไม่ครบไม่สรุปว่ารายการหาย | ฐานข้อมูลใช้งานจริงมี Draft 0 รายการ หมวดหมู่ 0 และอนุมัติเผยแพร่ 0 |
| Provider Balance | ทดสอบทศนิยม สกุลเงิน เวลาตรวจ และเก็บค่าที่อ่านสำเร็จเมื่อรอบถัดไปผิดพลาด | ไม่มี snapshot จริง |
| ราคา/เครดิต | Fixed price, percentage markup, fixed markup และราคาขั้นต่ำ. ปรับ TEST WALLET ได้พร้อมเหตุผลและเลขอ้างอิงกันซ้ำ. ตรวจ ledger และค่าใช้จ่ายย้อนหลัง | ค่าใช้จ่ายจริงจากรอบนี้ 0 |
| คำสั่งซื้อ | TEST MODE ผ่าน Mock Order, Refill, Cancel, Refund และ history | CONTROLLED LIVE TEST: DISABLED. วงเงิน 0. ไม่มี live order หรือ Provider Order ID |

รายการ Draft พร้อมข้อมูล rate/currency/type/ช่วงปริมาณเฉพาะฟิลด์ที่ Provider ส่งและระบบตรวจได้. Owner ต้องบันทึกหลักฐานก่อนเปิดเป็นรายการจำลอง. หาก Provider เปลี่ยนข้อมูลหรือรายการหายจาก snapshot ที่สมบูรณ์ จะกลับไปรอตรวจและหยุดแสดงใน Catalog. ราคาคำสั่งซื้อเดิมเก็บตามเวลาที่เกิดรายการ

## ทดสอบและการคุ้มครองข้อมูล

Backend 28/28 PASS, Chrome Reference UI, Full E2E และ Smoke PASS. RBAC, guard ของ Live Order, no-call กับ write action, duplicate adjustment, ตัดยอดเมื่อเครดิตไม่พอ, Draft review, session และ data isolation มีหลักฐานใน [Test Report](TEST_REPORT.md). SQLite ที่เปิดใช้งานจริงมี Schema 5 และยอดเงิน คำสั่งซื้อ ต้นทุนเดิม และ ledger ตรงกับสำเนาก่อนแก้ `backups/20261209T063451624424Z`

## ไฟล์ที่สร้างและแก้

- สร้าง `provider_sync.py`, `tests/test_reference_live.py`, `tests/browser_reference.py`, `REFERENCE_LIVE_REPORT.md`
- แก้ `server.py`, `socialone.py`, `access.py`, `provider_payload.py`, `tests/test_socialone.py`, `web/app.js`, `web/portal.js`, `web/style.css`
- อัปเดต README, PROJECT_STATUS, TASK_REGISTER, FEATURE_PARITY_MATRIX, API_INTEGRATION, TEST_REPORT, UI_COMPARISON_REPORT และ BROWSER_TEST_REPORT
- หลักฐานอยู่ใน `data/reference-live-backend-final.log`, `data/reference-browser-*.log` และ `data/reference-ui-screenshots/`. ภาพแอดมิน Provider ใช้ **fixture** ใน SQLite แยกและไม่ได้มาจากบัญชีจริง

## ขั้นถัดไป

1. ใช้ภาพที่ปิดข้อมูลส่วนตัวของ Dashboard หลัง Login, ฟอร์มสั่งซื้อ และ Catalog จากบอสเพื่อปิด REF-02/UI-02 และตรวจรายละเอียดด้านภาพ
2. เมื่อพร้อม ให้บอสป้อนคีย์ที่ Terminal และเปิด opt-in เพื่อยืนยันเฉพาะ services/balance. ไม่ต้องส่งคีย์ในแชต. [วิธีตั้งค่า](API_INTEGRATION.md)
3. ตรวจรับ Local หลังทบทวน Reference, Security และงานค้างตาม Task Register. ช่องทาง LINE/Discord ของ SocialOne ยังไม่มีข้อมูลปลายทาง ช่องทาง Support Ticket Local ใช้งานได้

เปิด [SocialOne Local](http://127.0.0.1:8000/) หรือใช้ [start-local.bat](start-local.bat) และเลือก Demo ลูกค้าหรือ Demo Admin
