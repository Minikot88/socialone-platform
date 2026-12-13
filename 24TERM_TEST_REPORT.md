# Complete 24TERM Test Report

ตรวจบน Windows 9 ธ.ค. 2569 ด้วย Python 3.12.10, SQLite และ Chrome. กรณีทดสอบของแอปใช้ฐานชั่วคราวและ Provider fixture แยกกัน.

| กลุ่ม | ก่อนรอบนี้ | ผลรอบนี้ |
|---|---|---|
| Backend Regression | 33/33 | 42/42 ผ่าน |
| Contract | v1/v2 read | v1/v2/Legacy 12 กรณี รวม fixtures สำหรับสองกรณีส่งซื้อ |
| Error codes | envelope fixtures | 16/16 ตามเอกสาร, future code, malformed envelope, v2 error body และ late refund |
| Customer Test Wallet | จำลองและคืนเครดิต | คูปอง, โปรโมชัน, floor, debit/refund ครั้งเดียว, quote ซ้ำและ historical price |
| Game Orders | mock, status, held | preflight v1, ID/UID isolation, duplicate reference, polling, refund evidence, receipt และ notification |
| Admin | catalog, pricing, status | review permissions, API v2, category, image rights, audit, summaries และ scheduled/incremental sync |
| Chrome เกม | 5 เมนู × 7 ขนาด | ผ่าน 35 จุดตรวจ พร้อมคูปอง, ตัวกรองหมวดหมู่, ใบสรุป, Ticket, คืนเครดิต และแจ้งเตือน |
| Chrome ระบบเดิม | E2E | ผ่าน Customer/Admin flow, 16 หน้าที่ 7 ขนาด, 24Social read-only fixture และ 20 หน้าที่ 7 ขนาด |
| Security / consistency | loopback + fixture | TLS hostname/cert, fixed host/redirect refusal, auth headers, duplicate form action, secret echo, CSRF/RBAC, wallet isolation, SQLite integrity |
| Live Read-Only v1/v2 | NOT_VERIFIED | NOT_VERIFIED; Local runtime ยังไม่มี API Key. Public GET v1 ที่ไม่มีคีย์ได้ HTTP 403 |
| Legacy Live Preview | NOT_VERIFIED | HTTP 403 ที่ GET /products. Detail ใช้ fixture |
| Controlled Live Purchase | DISABLED | DISABLED, 0 requests, ค่าใช้จ่าย 0 THB |

พื้นที่ Local มีรายการจริง **0 เกม / 0 แพ็กเกจ** และ **0 provider ledger entries**. Fixture ตรวจ full import 2 เกม 2 แพ็กเกจ, incremental รายเกมโดยคงอีกรายการ, และ reset สิทธิ์รูปเมื่อ provider URL เปลี่ยน. Chrome แยก fixture v1 1 เกม / 1 แพ็กเกจและแพ็กเกจ Mock ที่สร้างเอง 1 รายการ. การแสดงภาพจริงรอหลักฐานสิทธิ์และข้อมูล Live.

ตรวจ Local app [Health](http://127.0.0.1:8000/api/health) ได้ 200 และ loopback PID 2068 ตอนส่งมอบ. SQLite schema 7, quick_check ok, foreign keys 0 issues. จำนวน users/orders/ledger/game_orders เท่ากับสำเนาก่อนย้าย [SQLite backup](backups/20261209T073744606807Z/panel.sqlite3).

## หลักฐาน

- [Backend ก่อน](data/24term-complete-baseline.log) · [Backend หลัง](data/24term-complete-backend.log) · [Chrome เกม](data/24term-complete-browser.log)
- [Chrome Regression](data/24term-complete-regression.log) · [24Social read-only fixture](data/24term-complete-24social-fixture.log) · [ภาพ Local](data/24term-browser/game-catalog.png)
- [API Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md) · [Task Register](TASK_REGISTER.md)

## ผลตรวจรับ

Local Mock และ Contract ผ่านชุดทดสอบข้างต้น. Local Acceptance **HOLD** สำหรับตรวจรับจาก Owner และ Live Read-Only/ภาพที่ยืนยันสิทธิ์. Production Readiness **NOT READY**. งานเปิดใช้งานจริงรอ Provider ยืนยันตัวคุมต้นทุนและกรณีซื้อจริงที่ Owner อนุมัติเป็นรายรายการ.

## ไฟล์ที่แก้ไขใน SocialOne

- Backend: term24.py, game_topup.py, access.py, server.py, socialone.py, .env.example
- Frontend: web/games.js, web/portal.js, web/style.css
- Tests: tests/test_term24_complete.py, tests/test_socialone.py, tests/browser_game.py
- เอกสาร: SOCIALONE_24TERM_INTEGRATION.md, 24TERM_API_REFERENCE.md, 24TERM_API_COVERAGE_MATRIX.md, 24TERM_ERROR_CODES.md, 24TERM_ORDER_LIFECYCLE.md, 24TERM_TEST_REPORT.md, 24TERM_API_INTEGRATION.md, 24TERM_EXECUTION_REPORT.md, API_INTEGRATION.md, ARCHITECTURE.md, DATABASE_SCHEMA.md, PROJECT_STATUS.md, TASK_REGISTER.md, TEST_REPORT.md, README.md, CHANGELOG.md

## รายการรอตรวจเพิ่ม

- การเปิด Provider และการตั้งขีดจำกัดใช้ environment ฝั่ง Backend; Admin แสดงค่าที่มีผลและเลือกเส้นทางอ่านผ่านฟอร์ม. UI แก้ค่า environment และเพดานส่งจริงยังไม่มี.
- Live payload เพิ่มเติม, ค่าใช้จ่ายจริง, การใช้งาน Legacy พร้อม JSON จริง และการเผยแพร่ภาพรอ Provider access และสิทธิ์ที่ตรวจได้. การตั้งคีย์ใน [.env.example](.env.example) หมายถึงการนำชื่อตัวแปรไปตั้งใน process; แอปไม่โหลดไฟล์ตัวอย่างโดยตรง.
- Security evidence เป็น local automated checks และการค้นหารูปแบบคีย์ 24term ใน source/docs/config ตัวอย่าง. ไม่พบไฟล์ที่ตรงรูปแบบคีย์จริง. ยังไม่มีผล Security Review สำหรับ Production.
